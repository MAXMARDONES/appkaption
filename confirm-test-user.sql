-- Confirm test user email directly in Supabase
-- Run this in Supabase SQL Editor

-- First, let's see the current state of the test user
SELECT 
    id, 
    email, 
    email_confirmed_at, 
    confirmed_at,
    created_at
FROM auth.users 
WHERE email = 'testuser@kaption.live';

-- Update the test user to be confirmed
UPDATE auth.users 
SET 
    email_confirmed_at = NOW(), 
    confirmed_at = NOW(),
    updated_at = NOW()
WHERE email = 'testuser@kaption.live';

-- Verify the update worked
SELECT 
    id, 
    email, 
    email_confirmed_at, 
    confirmed_at,
    'User should now be confirmed' as status
FROM auth.users 
WHERE email = 'testuser@kaption.live';

-- Also check if the user profile exists in public.users
SELECT 
    id,
    email,
    subscription_status,
    hours_purchased,
    hours_used,
    is_demo_user
FROM public.users 
WHERE email = 'testuser@kaption.live';
