-- SAFE SCHEMA UPDATE FOR KAPTION.LIVE
-- Only creates what doesn't exist yet
-- Run this in Supabase SQL Editor: https://orqghcrjotxkebvlfdri.supabase.co/project/default/sql

-- Add master session columns (IF NOT EXISTS)
DO $$ 
BEGIN
    -- Add master_token column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='translation_sessions' AND column_name='master_token') THEN
        ALTER TABLE translation_sessions ADD COLUMN master_token TEXT;
    END IF;
    
    -- Add qr_code_data column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='translation_sessions' AND column_name='qr_code_data') THEN
        ALTER TABLE translation_sessions ADD COLUMN qr_code_data TEXT;
    END IF;
    
    -- Add is_master_session column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='translation_sessions' AND column_name='is_master_session') THEN
        ALTER TABLE translation_sessions ADD COLUMN is_master_session BOOLEAN DEFAULT false;
    END IF;
END $$;

-- Create functions (OR REPLACE handles existing)
CREATE OR REPLACE FUNCTION generate_master_token()
RETURNS TEXT AS $$
BEGIN
    RETURN 'master_' || encode(gen_random_bytes(16), 'hex');
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_qr_identifier()
RETURNS TEXT AS $$
BEGIN
    RETURN 'qr_' || encode(gen_random_bytes(8), 'hex');
END;
$$ LANGUAGE plpgsql;

-- Create QR scans table (IF NOT EXISTS)
CREATE TABLE IF NOT EXISTS qr_scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES translation_sessions(id) ON DELETE CASCADE,
    qr_identifier TEXT NOT NULL,
    participant_id UUID REFERENCES session_participants(id),
    scanned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_agent TEXT,
    ip_address INET,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for qr_scans (safe to run multiple times)
ALTER TABLE qr_scans ENABLE ROW LEVEL SECURITY;

-- Drop and recreate policies to avoid conflicts
DROP POLICY IF EXISTS "Anyone can record QR scans" ON qr_scans;
DROP POLICY IF EXISTS "Users can view QR scans for their sessions" ON qr_scans;

-- Create policies
CREATE POLICY "Anyone can record QR scans" ON qr_scans
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can view QR scans for their sessions" ON qr_scans
    FOR SELECT USING (
        session_id IN (
            SELECT id FROM translation_sessions 
            WHERE user_id = auth.uid()
        )
    );

-- Update existing sessions with master tokens (only if they don't have one)
UPDATE translation_sessions 
SET master_token = generate_master_token(),
    is_master_session = true
WHERE master_token IS NULL;

-- Add unique constraint for master tokens (IF NOT EXISTS)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'unique_master_token') THEN
        CREATE UNIQUE INDEX unique_master_token 
        ON translation_sessions(master_token) 
        WHERE master_token IS NOT NULL;
    END IF;
END $$;

SELECT 'Safe schema update completed! Only missing components were added.' as status;
