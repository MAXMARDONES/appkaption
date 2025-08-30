-- Update translation_sessions table to support master sessions
-- Run this in Supabase SQL Editor

-- Add master session token and QR tracking
ALTER TABLE translation_sessions 
ADD COLUMN IF NOT EXISTS master_token TEXT,
ADD COLUMN IF NOT EXISTS qr_code_data TEXT,
ADD COLUMN IF NOT EXISTS is_master_session BOOLEAN DEFAULT false;

-- Add unique constraint for master tokens
CREATE UNIQUE INDEX IF NOT EXISTS unique_master_token 
ON translation_sessions(master_token) 
WHERE master_token IS NOT NULL;

-- Function to generate master token
CREATE OR REPLACE FUNCTION generate_master_token()
RETURNS TEXT AS $$
BEGIN
    RETURN 'master_' || encode(gen_random_bytes(16), 'hex');
END;
$$ LANGUAGE plpgsql;

-- Update existing sessions to have master tokens if they don't
UPDATE translation_sessions 
SET master_token = generate_master_token(),
    is_master_session = true
WHERE master_token IS NULL;

-- Add QR scan tracking table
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

-- Enable RLS for qr_scans
ALTER TABLE qr_scans ENABLE ROW LEVEL SECURITY;

-- Policy for qr_scans (anyone can insert, users can view their own)
CREATE POLICY "Anyone can record QR scans" ON qr_scans
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can view QR scans for their sessions" ON qr_scans
    FOR SELECT USING (
        session_id IN (
            SELECT id FROM translation_sessions 
            WHERE user_id = auth.uid()
        )
    );

-- Function to generate QR identifier
CREATE OR REPLACE FUNCTION generate_qr_identifier()
RETURNS TEXT AS $$
BEGIN
    RETURN 'qr_' || encode(gen_random_bytes(8), 'hex');
END;
$$ LANGUAGE plpgsql;

SELECT 'Master session schema updated successfully' as status;
