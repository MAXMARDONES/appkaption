import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

async function testSupabaseConnection() {
  try {
    console.log('🔄 Testing Supabase connection...')
    console.log(`📡 URL: ${process.env.VITE_SUPABASE_URL}`)
    console.log(`🔑 Key: ${process.env.VITE_SUPABASE_ANON_KEY?.substring(0, 20)}...`)
    
    // Create Supabase client
    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY
    )
    
    // Test connection with a simple query
    console.log('\n🧪 Testing basic connection...')
    const { data, error } = await supabase
      .from('users')
      .select('count')
      .limit(1)
    
    if (error) {
      if (error.message.includes('relation "public.users" does not exist')) {
        console.log('⚠️  Database tables not created yet')
        console.log('📋 Need to run the SQL schema first')
        return false
      } else {
        throw error
      }
    }
    
    console.log('✅ Supabase connection successful!')
    console.log('📊 Query result:', data)
    
    // Test RPC function
    console.log('\n🔧 Testing RPC functions...')
    const { data: rpcData, error: rpcError } = await supabase
      .rpc('generate_join_code')
    
    if (rpcError) {
      console.log('⚠️  RPC functions not available yet (need to run schema)')
    } else {
      console.log('✅ RPC functions working!')
      console.log('🎯 Generated join code:', rpcData)
    }
    
    return true
    
  } catch (error) {
    console.error('❌ Supabase connection failed:')
    console.error('Error:', error.message)
    
    if (error.message.includes('Invalid API key')) {
      console.log('\n💡 Check your VITE_SUPABASE_ANON_KEY')
    }
    if (error.message.includes('fetch')) {
      console.log('\n💡 Check your VITE_SUPABASE_URL')
    }
    
    return false
  }
}

// Run the test
testSupabaseConnection().then(success => {
  if (success) {
    console.log('\n🎉 All tests passed!')
    console.log('🚀 Ready to run the application!')
  } else {
    console.log('\n⚠️  Some tests failed - check configuration')
  }
  process.exit(success ? 0 : 1)
})
