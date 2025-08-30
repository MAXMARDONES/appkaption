import { supabase } from './supabase'

/**
 * Initialize test user in the system
 * This function creates a test user with email: testuser@kaption.live
 * and password: testuserpass with 2 hours of free time
 */
export async function initializeTestUser() {
  const testEmail = 'testuser@kaption.live'
  const testPassword = 'testuserpass'
  
  try {
    // Check if test user already exists
    const { data: existingUser } = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: testPassword,
    })
    
    if (existingUser?.user) {
      console.log('Test user already exists:', testEmail)
      
      // Ensure profile is set up correctly
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', existingUser.user.id)
        .single()
      
      if (!profile) {
        // Create profile if it doesn't exist
        await supabase
          .from('users')
          .insert({
            id: existingUser.user.id,
            email: testEmail,
            subscription_status: 'active',
            hours_purchased: 2,
            hours_used: 0
          })
        console.log('Test user profile created')
      } else if (profile.hours_purchased < 2) {
        // Update hours if less than 2
        await supabase
          .from('users')
          .update({
            hours_purchased: 2,
            subscription_status: 'active'
          })
          .eq('id', existingUser.user.id)
        console.log('Test user hours updated')
      }
      
      return existingUser.user
    }
  } catch (error) {
    // User doesn't exist, continue to create
    console.log('Creating new test user...')
  }
  
  // Create new test user
  try {
    const { data, error } = await supabase.auth.signUp({
      email: testEmail,
      password: testPassword,
    })
    
    if (error) {
      console.error('Error creating test user:', error)
      return null
    }
    
    if (data.user) {
      // Create user profile with 2 hours
      await supabase
        .from('users')
        .insert({
          id: data.user.id,
          email: testEmail,
          subscription_status: 'active',
          hours_purchased: 2,
          hours_used: 0
        })
      
      // Add test user addons
      await supabase
        .from('user_addons')
        .insert({
          user_id: data.user.id,
          addon_type: 'extra_hours',
          quantity: 2,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          metadata: { description: 'Test user bonus hours' }
        })
      
      // Create a default session template
      await supabase
        .from('session_templates')
        .insert({
          user_id: data.user.id,
          name: 'Default Conference Setup',
          description: 'Standard setup for conference presentations',
          settings: {
            source_language: 'en',
            target_language: 'es',
            font_size: 24,
            theme: 'dark',
            show_original: true,
            show_translated: true
          },
          is_default: true
        })
      
      console.log('Test user created successfully!')
      console.log('Email:', testEmail)
      console.log('Password:', testPassword)
      console.log('Hours available: 2')
      
      return data.user
    }
  } catch (error) {
    console.error('Failed to initialize test user:', error)
    return null
  }
}

// Auto-initialize on import (optional)
if (import.meta.env.DEV) {
  initializeTestUser().then(() => {
    console.log('Test user initialization complete')
  })
}
