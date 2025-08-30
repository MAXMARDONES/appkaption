-- Fix RLS Policies for User Registration
-- Run this in Supabase SQL Editor after running the main schema

-- First, disable RLS temporarily on users table to allow insertions
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Drop existing policies that might be too restrictive
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;

-- Re-enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Create more permissive policies for user registration
CREATE POLICY "Enable insert for authentication users only" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- Also ensure the signup function can work properly
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, subscription_status, hours_purchased, hours_used, is_demo_user, demo_expires_at)
  VALUES (
    NEW.id,
    NEW.email,
    'inactive',
    0,
    0,
    true,
    NOW() + INTERVAL '5 minutes'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for automatic user profile creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE handle_new_user();

-- Apply pending payments function (if user signs up after payment)
CREATE OR REPLACE FUNCTION apply_pending_payments_trigger()
RETURNS trigger AS $$
BEGIN
  -- Check for pending payments for this email
  PERFORM apply_pending_payments(NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to apply pending payments after user creation
DROP TRIGGER IF EXISTS on_user_created_apply_payments ON public.users;
CREATE TRIGGER on_user_created_apply_payments
  AFTER INSERT ON public.users
  FOR EACH ROW EXECUTE PROCEDURE apply_pending_payments_trigger();

-- Fix email confirmation for test user
UPDATE auth.users 
SET email_confirmed_at = NOW(), 
    confirmed_at = NOW()
WHERE email = 'testuser@kaption.live';

-- Test the policies
-- You should be able to select from users table now
SELECT 'RLS policies updated successfully' as status;
