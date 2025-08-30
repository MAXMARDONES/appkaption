import { createClient } from '@supabase/supabase-js'

// Get environment variables with fallbacks for development
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types
export interface User {
  id: string
  email: string
  stripe_customer_id?: string
  subscription_status: 'active' | 'inactive' | 'expired' | 'cancelled'
  hours_purchased: number
  hours_used: number
  created_at: string
  updated_at: string
}

export interface UserAddon {
  id: string
  user_id: string
  addon_type: 'extra_hours' | 'premium_languages' | 'custom_branding' | 'api_access' | 'priority_support'
  quantity: number
  expires_at?: string
  metadata: Record<string, any>
  created_at: string
}

export interface TranslationSession {
  id: string
  user_id: string
  name: string
  description?: string
  source_language: string
  target_language: string
  status: 'draft' | 'scheduled' | 'active' | 'completed' | 'cancelled'
  scheduled_at?: string
  started_at?: string
  ended_at?: string
  duration_minutes: number
  qr_code?: string
  join_code?: string
  settings: Record<string, any>
  max_participants: number
  created_at: string
  updated_at: string
}

export interface SessionParticipant {
  id: string
  session_id: string
  device_id: string
  target_language: string
  joined_at: string
  left_at?: string
  user_agent?: string
  ip_address?: string
}

export interface TranslationInstance {
  id: string
  session_id: string
  source_language: string
  target_language: string
  status: 'waiting' | 'active' | 'completed' | 'error'
  participant_count: number
  azure_session_id?: string
  started_at?: string
  ended_at?: string
  created_at: string
}

export interface UsageLog {
  id: string
  user_id: string
  session_id?: string
  hours_consumed: number
  characters_processed: number
  api_calls: number
  metadata: Record<string, any>
  created_at: string
}

export interface SessionTemplate {
  id: string
  user_id: string
  name: string
  description?: string
  settings: Record<string, any>
  is_default: boolean
  created_at: string
  updated_at: string
}

// Auth helpers
export const signUp = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })
  
  if (error) throw error
  
  // Note: User profile creation is now handled by database triggers
  // The handle_new_user() trigger will automatically create the profile
  
  // If it's the test user, add extra configuration
  if (data.user && email === 'testuser@kaption.live') {
    // Wait a bit for the trigger to complete
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Update test user with more hours
    const { error: updateError } = await supabase
      .from('users')
      .update({
        subscription_status: 'active',
        hours_purchased: 2,
        is_demo_user: false,
        demo_expires_at: null
      })
      .eq('id', data.user.id)
    
    if (updateError) {
      console.warn('Could not update test user profile:', updateError.message)
    }
    
    // Add test user addons
    const { error: addonError } = await supabase
      .from('user_addons')
      .insert({
        user_id: data.user.id,
        addon_type: 'extra_hours',
        quantity: 2,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        metadata: { description: 'Test user bonus hours' }
      })
    
    if (addonError) {
      console.warn('Could not add test user addons:', addonError.message)
    }
  }
  
  return data
}

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  
  if (error) throw error
  return data
}

export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

// Session management
export const createSession = async (session: Partial<TranslationSession>) => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  
  // Generate join code and master token
  const { data: joinCodeData, error: joinCodeError } = await supabase
    .rpc('generate_join_code')
  
  if (joinCodeError) throw joinCodeError
  
  const { data: masterTokenData, error: masterTokenError } = await supabase
    .rpc('generate_master_token')
  
  if (masterTokenError) throw masterTokenError
  
  const { data, error } = await supabase
    .from('translation_sessions')
    .insert({
      ...session,
      user_id: user.id,
      join_code: joinCodeData,
      master_token: masterTokenData,
      is_master_session: true,
    })
    .select()
    .single()
  
  if (error) throw error
  return data
}

export const getUserSessions = async () => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  
  const { data, error } = await supabase
    .from('translation_sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
  
  if (error) throw error
  return data
}

// Removed duplicate getSessionByJoinCode - using the one in QR section

export const joinSession = async (sessionId: string, deviceId: string, targetLanguage: string) => {
  const { data, error } = await supabase
    .from('session_participants')
    .upsert({
      session_id: sessionId,
      device_id: deviceId,
      target_language: targetLanguage,
      joined_at: new Date().toISOString(),
    })
    .select()
    .single()
  
  if (error) throw error
  
  // Get or create translation instance
  const { data: instanceData, error: instanceError } = await supabase
    .rpc('get_or_create_translation_instance', {
      p_session_id: sessionId,
      p_source_language: 'en', // Will be dynamic based on session
      p_target_language: targetLanguage,
    })
  
  if (instanceError) throw instanceError
  
  return { participant: data, instanceId: instanceData }
}

// Usage tracking
export const trackUsage = async (sessionId: string, hours: number, characters: number = 0) => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  
  // Log usage
  const { error: logError } = await supabase
    .from('usage_logs')
    .insert({
      user_id: user.id,
      session_id: sessionId,
      hours_consumed: hours,
      characters_processed: characters,
      api_calls: 1,
    })
  
  if (logError) throw logError
  
  // Update user hours
  const { error: updateError } = await supabase
    .rpc('increment_hours_used', {
      user_uuid: user.id,
      hours: hours,
    })
  
  if (updateError) throw updateError
}

export const getUserUsageStats = async () => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('hours_purchased, hours_used')
    .eq('id', user.id)
    .single()
  
  if (userError) throw userError
  
  const { data: logsData, error: logsError } = await supabase
    .from('usage_logs')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)
  
  if (logsError) throw logsError
  
  return {
    hoursRemaining: userData.hours_purchased - userData.hours_used,
    hoursPurchased: userData.hours_purchased,
    hoursUsed: userData.hours_used,
    recentLogs: logsData,
  }
}

// Realtime subscriptions
export const subscribeToSession = (sessionId: string, callback: (payload: any) => void) => {
  return supabase
    .channel(`session:${sessionId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'session_participants',
        filter: `session_id=eq.${sessionId}`,
      },
      callback
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'translation_instances',
        filter: `session_id=eq.${sessionId}`,
      },
      callback
    )
    .subscribe()
}

// Templates
export const createTemplate = async (template: Partial<SessionTemplate>) => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  
  const { data, error } = await supabase
    .from('session_templates')
    .insert({
      ...template,
      user_id: user.id,
    })
    .select()
    .single()
  
  if (error) throw error
  return data
}

export const getUserTemplates = async () => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  
  const { data, error } = await supabase
    .from('session_templates')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
  
  if (error) throw error
  return data
}

// Demo and access control functions
export const checkUserAccess = async () => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  
  const { data, error } = await supabase.rpc('can_user_access_service', {
    p_user_id: user.id
  })
  
  if (error) throw error
  return data?.[0] || { 
    can_access: false, 
    is_demo: false, 
    demo_minutes_remaining: 0, 
    hours_remaining: 0, 
    reason: 'Unknown error' 
  }
}

export const consumeUsageTime = async (sessionId: string, minutes: number, characters: number = 0) => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  
  const { data, error } = await supabase.rpc('consume_usage_time', {
    p_user_id: user.id,
    p_session_id: sessionId,
    p_minutes: minutes,
    p_characters: characters
  })
  
  if (error) throw error
  return data
}

export const getUserProfile = async () => {
  const user = await getCurrentUser()
  if (!user) return null
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()
  
  if (error) {
    console.error('Error fetching user profile:', error)
    return null
  }
  
  return data
}

// QR and mobile session functions
export const getSessionByJoinCode = async (joinCode: string) => {
  const { data, error } = await supabase
    .from('translation_sessions')
    .select('*')
    .eq('join_code', joinCode)
    .single()
  
  if (error) throw error
  return data
}

export const getMasterSessionByToken = async (masterToken: string) => {
  const { data, error } = await supabase
    .from('translation_sessions')
    .select('*')
    .eq('master_token', masterToken)
    .eq('is_master_session', true)
    .single()
  
  if (error) throw error
  return data
}

export const recordQRScan = async (sessionId: string, qrIdentifier: string, userAgent?: string) => {
  const { data, error } = await supabase
    .from('qr_scans')
    .insert({
      session_id: sessionId,
      qr_identifier: qrIdentifier,
      user_agent: userAgent,
    })
    .select()
    .single()
  
  if (error) throw error
  return data
}

export const generateQRData = async (sessionId: string, baseUrl: string) => {
  console.log('🔧 [SUPABASE] generateQRData called:', {
    sessionId,
    baseUrl,
    timestamp: new Date().toISOString()
  })
  
  // Generate unique QR identifier
  console.log('📡 [SUPABASE] Calling generate_qr_identifier RPC function...')
  const { data: qrId, error: qrError } = await supabase.rpc('generate_qr_identifier')
  
  if (qrError) {
    console.error('❌ [SUPABASE] Error generating QR identifier:', {
      error: qrError.message,
      code: qrError.code,
      details: qrError.details
    })
    throw qrError
  }
  
  console.log('✅ [SUPABASE] QR identifier generated:', qrId)
  
  // Get session data
  console.log('📡 [SUPABASE] Fetching user sessions...')
  const sessions = await getUserSessions()
  console.log('✅ [SUPABASE] User sessions fetched, count:', sessions.length)
  
  const session = sessions.find(s => s.id === sessionId)
  
  if (!session) {
    console.error('❌ [SUPABASE] Session not found:', {
      searchedSessionId: sessionId,
      availableSessionIds: sessions.map(s => s.id),
      availableSessions: sessions.map(s => ({ id: s.id, name: s.name, join_code: s.join_code }))
    })
    throw new Error('Session not found')
  }
  
  console.log('✅ [SUPABASE] Session found:', {
    id: session.id,
    name: session.name,
    join_code: session.join_code,
    master_token: session.master_token ? '***exists***' : 'null',
    status: session.status
  })
  
  // Create mobile join URL with QR identifier
  const mobileUrl = `${baseUrl}/mobile/${session.join_code}?qr=${qrId}`
  const masterUrl = `${baseUrl}/master/${session.join_code}?token=${session.master_token}`
  
  console.log('🔗 [SUPABASE] URLs generated:', {
    mobileUrl,
    masterUrl: masterUrl.replace(session.master_token, '***TOKEN***')
  })
  
  // Update session with QR data
  const qrCodeData = {
    qr_identifier: qrId,
    mobile_url: mobileUrl,
    generated_at: new Date().toISOString()
  }
  
  console.log('📡 [SUPABASE] Updating session with QR data...')
  const { error: updateError } = await supabase
    .from('translation_sessions')
    .update({
      qr_code_data: JSON.stringify(qrCodeData)
    })
    .eq('id', sessionId)
  
  if (updateError) {
    console.error('❌ [SUPABASE] Error updating session with QR data:', {
      error: updateError.message,
      code: updateError.code,
      details: updateError.details,
      sessionId
    })
    throw updateError
  }
  
  console.log('✅ [SUPABASE] Session updated with QR data successfully')
  
  const result = {
    qr_identifier: qrId,
    mobile_url: mobileUrl,
    master_url: masterUrl
  }
  
  console.log('🎉 [SUPABASE] generateQRData completed successfully:', {
    ...result,
    master_url: result.master_url.replace(session.master_token, '***TOKEN***')
  })
  
  return result
}

// Real-time subscription for user access changes
export const subscribeToUserChanges = (userId: string, callback: (payload: any) => void) => {
  return supabase
    .channel(`user:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'users',
        filter: `id=eq.${userId}`,
      },
      callback
    )
    .subscribe()
}
