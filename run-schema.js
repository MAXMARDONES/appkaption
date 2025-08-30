import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

async function runSchema() {
  try {
    console.log('🔄 Creating Supabase client...')
    
    // Create Supabase client
    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY
    )
    
    console.log('📖 Reading SQL schema file...')
    const schema = readFileSync('supabase-schema.sql', 'utf8')
    
    console.log('🚀 Executing SQL schema...')
    console.log('⚠️  Note: This requires service role key, not anon key')
    console.log('📋 Please run this manually in Supabase Dashboard > SQL Editor')
    console.log('')
    console.log('🔗 Go to: https://orqghcrjotxkebvlfdri.supabase.co/project/default/sql')
    console.log('')
    console.log('📝 Copy and paste the contents of supabase-schema.sql')
    console.log('▶️  Then click "Run"')
    console.log('')
    console.log('✨ After that, run this script again to test:')
    console.log('   node test-supabase.js')
    
  } catch (error) {
    console.error('❌ Error:', error.message)
  }
}

runSchema()
