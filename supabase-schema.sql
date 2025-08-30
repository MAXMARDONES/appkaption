-- Supabase Database Schema for Kaption.live
-- Run this SQL in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE subscription_status AS ENUM ('active', 'inactive', 'expired', 'cancelled');
CREATE TYPE session_status AS ENUM ('draft', 'scheduled', 'active', 'completed', 'cancelled');
CREATE TYPE addon_type AS ENUM ('extra_hours', 'premium_languages', 'custom_branding', 'api_access', 'priority_support');
CREATE TYPE translation_status AS ENUM ('waiting', 'active', 'completed', 'error');

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    stripe_customer_id TEXT UNIQUE,
    subscription_status subscription_status DEFAULT 'inactive',
    hours_purchased DECIMAL(10, 4) DEFAULT 0,
    hours_used DECIMAL(10, 4) DEFAULT 0,
    demo_minutes_used DECIMAL(10, 2) DEFAULT 0,
    demo_expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '5 minutes'),
    is_demo_user BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- User addons table
CREATE TABLE public.user_addons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    addon_type addon_type NOT NULL,
    quantity INTEGER DEFAULT 1,
    expires_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    UNIQUE(user_id, addon_type)
);

-- Translation sessions table
CREATE TABLE public.translation_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    source_language TEXT DEFAULT 'en',
    target_language TEXT DEFAULT 'es',
    status session_status DEFAULT 'draft',
    scheduled_at TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER DEFAULT 0,
    qr_code TEXT,
    join_code TEXT UNIQUE,
    settings JSONB DEFAULT '{}',
    max_participants INTEGER DEFAULT 100,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Session participants table
CREATE TABLE public.session_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.translation_sessions(id) ON DELETE CASCADE,
    device_id TEXT NOT NULL,
    target_language TEXT NOT NULL,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    left_at TIMESTAMP WITH TIME ZONE,
    user_agent TEXT,
    ip_address INET,
    UNIQUE(session_id, device_id)
);

-- Translation instances table (for optimized translation management)
CREATE TABLE public.translation_instances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.translation_sessions(id) ON DELETE CASCADE,
    source_language TEXT NOT NULL,
    target_language TEXT NOT NULL,
    status translation_status DEFAULT 'waiting',
    participant_count INTEGER DEFAULT 0,
    azure_session_id TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    UNIQUE(session_id, source_language, target_language)
);

-- Usage logs table
CREATE TABLE public.usage_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    session_id UUID REFERENCES public.translation_sessions(id) ON DELETE SET NULL,
    hours_consumed DECIMAL(10, 4) NOT NULL,
    characters_processed INTEGER DEFAULT 0,
    api_calls INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Session templates table (for pre-configured sessions)
CREATE TABLE public.session_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    settings JSONB NOT NULL DEFAULT '{}',
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Stripe payments table
CREATE TABLE public.stripe_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    stripe_payment_intent_id TEXT UNIQUE NOT NULL,
    amount INTEGER NOT NULL,
    currency TEXT DEFAULT 'usd',
    status TEXT NOT NULL,
    hours_purchased INTEGER,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Create indexes for better performance
CREATE INDEX idx_users_stripe_customer_id ON public.users(stripe_customer_id);
CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_sessions_user_id ON public.translation_sessions(user_id);
CREATE INDEX idx_sessions_status ON public.translation_sessions(status);
CREATE INDEX idx_sessions_join_code ON public.translation_sessions(join_code);
CREATE INDEX idx_participants_session_id ON public.session_participants(session_id);
CREATE INDEX idx_participants_device_id ON public.session_participants(device_id);
CREATE INDEX idx_instances_session_id ON public.translation_instances(session_id);
CREATE INDEX idx_instances_target_language ON public.translation_instances(target_language);
CREATE INDEX idx_usage_logs_user_id ON public.usage_logs(user_id);
CREATE INDEX idx_usage_logs_session_id ON public.usage_logs(session_id);

-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc', NOW());
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sessions_updated_at BEFORE UPDATE ON public.translation_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_templates_updated_at BEFORE UPDATE ON public.session_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.translation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.translation_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_payments ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- User addons policies
CREATE POLICY "Users can view own addons" ON public.user_addons
    FOR SELECT USING (auth.uid() = user_id);

-- Translation sessions policies
CREATE POLICY "Users can view own sessions" ON public.translation_sessions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create sessions" ON public.translation_sessions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions" ON public.translation_sessions
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions" ON public.translation_sessions
    FOR DELETE USING (auth.uid() = user_id);

-- Public can view active sessions by join code (for QR joining)
CREATE POLICY "Public can view active sessions by join code" ON public.translation_sessions
    FOR SELECT USING (status = 'active' AND join_code IS NOT NULL);

-- Session participants - anyone can join
CREATE POLICY "Anyone can join sessions" ON public.session_participants
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can view session participants" ON public.session_participants
    FOR SELECT USING (true);

-- Translation instances - viewable by session participants
CREATE POLICY "View translation instances" ON public.translation_instances
    FOR SELECT USING (true);

-- Usage logs - users can view their own
CREATE POLICY "Users can view own usage logs" ON public.usage_logs
    FOR SELECT USING (auth.uid() = user_id);

-- Session templates - users manage their own
CREATE POLICY "Users can manage own templates" ON public.session_templates
    FOR ALL USING (auth.uid() = user_id);

-- Stripe payments - users can view their own
CREATE POLICY "Users can view own payments" ON public.stripe_payments
    FOR SELECT USING (auth.uid() = user_id);

-- Create functions for common operations
CREATE OR REPLACE FUNCTION get_user_remaining_hours(user_uuid UUID)
RETURNS DECIMAL AS $$
BEGIN
    RETURN (
        SELECT hours_purchased - hours_used 
        FROM public.users 
        WHERE id = user_uuid
    );
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION increment_hours_used(user_uuid UUID, hours DECIMAL)
RETURNS void AS $$
BEGIN
    UPDATE public.users 
    SET hours_used = hours_used + hours 
    WHERE id = user_uuid;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_join_code()
RETURNS TEXT AS $$
DECLARE
    code TEXT;
    exists BOOLEAN;
BEGIN
    LOOP
        -- Generate a 6-character alphanumeric code
        code := UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 6));
        
        -- Check if code already exists
        SELECT EXISTS(
            SELECT 1 FROM public.translation_sessions 
            WHERE join_code = code
        ) INTO exists;
        
        EXIT WHEN NOT exists;
    END LOOP;
    
    RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Create a function to get or create translation instance
CREATE OR REPLACE FUNCTION get_or_create_translation_instance(
    p_session_id UUID,
    p_source_language TEXT,
    p_target_language TEXT
)
RETURNS UUID AS $$
DECLARE
    instance_id UUID;
BEGIN
    -- Try to get existing instance
    SELECT id INTO instance_id
    FROM public.translation_instances
    WHERE session_id = p_session_id
        AND source_language = p_source_language
        AND target_language = p_target_language;
    
    -- If not found, create new instance
    IF instance_id IS NULL THEN
        INSERT INTO public.translation_instances (
            session_id,
            source_language,
            target_language,
            status,
            participant_count
        ) VALUES (
            p_session_id,
            p_source_language,
            p_target_language,
            'waiting',
            1
        ) RETURNING id INTO instance_id;
    ELSE
        -- Increment participant count
        UPDATE public.translation_instances
        SET participant_count = participant_count + 1
        WHERE id = instance_id;
    END IF;
    
    RETURN instance_id;
END;
$$ LANGUAGE plpgsql;

-- Create view for session statistics
CREATE VIEW session_statistics AS
SELECT 
    ts.id as session_id,
    ts.user_id,
    ts.name,
    ts.status,
    ts.started_at,
    ts.ended_at,
    COUNT(DISTINCT sp.id) as participant_count,
    COUNT(DISTINCT ti.target_language) as language_count,
    COALESCE(SUM(ul.hours_consumed), 0) as total_hours_consumed
FROM public.translation_sessions ts
LEFT JOIN public.session_participants sp ON ts.id = sp.session_id
LEFT JOIN public.translation_instances ti ON ts.id = ti.session_id
LEFT JOIN public.usage_logs ul ON ts.id = ul.session_id
GROUP BY ts.id, ts.user_id, ts.name, ts.status, ts.started_at, ts.ended_at;

-- Grant permissions for the views
GRANT SELECT ON session_statistics TO authenticated;

-- Create realtime subscriptions for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.translation_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.session_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE public.translation_instances;

-- Create test user with 2 hours of time
-- Note: You need to run this after creating the user in Supabase Auth
-- First, create the user in Supabase Dashboard or via API with email: testuser@kaption.live, password: testuserpass
-- Then run this to set up their profile:

DO $$
DECLARE
    test_user_id UUID;
BEGIN
    -- Check if test user exists in auth.users (you need to create it first via Supabase Auth)
    SELECT id INTO test_user_id 
    FROM auth.users 
    WHERE email = 'testuser@kaption.live'
    LIMIT 1;
    
    -- If user exists in auth, create or update their profile
    IF test_user_id IS NOT NULL THEN
        INSERT INTO public.users (
            id,
            email,
            subscription_status,
            hours_purchased,
            hours_used,
            created_at,
            updated_at
        ) VALUES (
            test_user_id,
            'testuser@kaption.live',
            'active',
            2, -- 2 hours purchased
            0, -- 0 hours used
            NOW(),
            NOW()
        )
        ON CONFLICT (id) DO UPDATE
        SET 
            hours_purchased = 2,
            subscription_status = 'active',
            updated_at = NOW();
        
        -- Add some sample addons for the test user
        INSERT INTO public.user_addons (
            user_id,
            addon_type,
            quantity,
            expires_at,
            metadata
        ) VALUES (
            test_user_id,
            'extra_hours',
            2,
            NOW() + INTERVAL '30 days',
            '{"description": "Test user bonus hours"}'
        )
        ON CONFLICT (user_id, addon_type) DO UPDATE
        SET 
            quantity = 2,
            expires_at = NOW() + INTERVAL '30 days';
        
        -- Create a sample session template for the test user
        INSERT INTO public.session_templates (
            user_id,
            name,
            description,
            settings,
            is_default
        ) VALUES (
            test_user_id,
            'Default Conference Setup',
            'Standard setup for conference presentations',
            '{
                "source_language": "en",
                "target_language": "es",
                "font_size": 24,
                "theme": "dark",
                "show_original": true,
                "show_translated": true
            }',
            true
        )
        ON CONFLICT DO NOTHING;
        
        RAISE NOTICE 'Test user profile created/updated successfully';
    ELSE
        RAISE NOTICE 'Test user not found in auth.users. Please create user first with email: testuser@kaption.live, password: testuserpass';
    END IF;
END $$;

-- Alternative: Create function to setup test user that can be called after auth user creation
CREATE OR REPLACE FUNCTION setup_test_user()
RETURNS void AS $$
DECLARE
    test_user_id UUID;
BEGIN
    -- Get test user ID from auth
    SELECT id INTO test_user_id 
    FROM auth.users 
    WHERE email = 'testuser@kaption.live'
    LIMIT 1;
    
    IF test_user_id IS NULL THEN
        RAISE EXCEPTION 'Test user not found. Create auth user first with email: testuser@kaption.live';
    END IF;
    
    -- Create or update user profile
    INSERT INTO public.users (
        id,
        email,
        subscription_status,
        hours_purchased,
        hours_used
    ) VALUES (
        test_user_id,
        'testuser@kaption.live',
        'active',
        2,
        0
    )
    ON CONFLICT (id) DO UPDATE
    SET 
        hours_purchased = EXCLUDED.hours_purchased,
        subscription_status = EXCLUDED.subscription_status,
        hours_used = 0,
        updated_at = NOW();
    
    -- Add test addons
    INSERT INTO public.user_addons (
        user_id,
        addon_type,
        quantity,
        expires_at
    ) VALUES (
        test_user_id,
        'extra_hours',
        2,
        NOW() + INTERVAL '30 days'
    )
    ON CONFLICT (user_id, addon_type) DO UPDATE
    SET 
        quantity = EXCLUDED.quantity,
        expires_at = EXCLUDED.expires_at;
    
    RAISE NOTICE 'Test user setup completed successfully';
END;
$$ LANGUAGE plpgsql;

-- Instructions for creating test user:
-- 1. Go to Supabase Dashboard > Authentication > Users
-- 2. Click "Add user" > "Create new user"
-- 3. Enter email: testuser@kaption.live
-- 4. Enter password: testuserpass
-- 5. Click "Create user"
-- 6. Then run: SELECT setup_test_user();
-- Or use the Supabase client library to create the user programmatically

-- Function to handle Stripe payment success
CREATE OR REPLACE FUNCTION handle_stripe_payment_success(
    p_stripe_customer_email TEXT,
    p_stripe_payment_intent_id TEXT,
    p_amount INTEGER,
    p_currency TEXT DEFAULT 'usd',
    p_hours_purchased INTEGER DEFAULT 0,
    p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
    target_user_id UUID;
    existing_user_record RECORD;
BEGIN
    -- Try to find existing auth user by email
    SELECT au.id INTO target_user_id
    FROM auth.users au
    WHERE au.email = p_stripe_customer_email
    LIMIT 1;
    
    -- If user exists in auth, update their profile
    IF target_user_id IS NOT NULL THEN
        -- Get existing user data
        SELECT * INTO existing_user_record
        FROM public.users
        WHERE id = target_user_id;
        
        -- Update or insert user profile
        INSERT INTO public.users (
            id,
            email,
            subscription_status,
            hours_purchased,
            hours_used,
            is_demo_user,
            demo_expires_at
        ) VALUES (
            target_user_id,
            p_stripe_customer_email,
            'active',
            COALESCE(existing_user_record.hours_purchased, 0) + p_hours_purchased,
            COALESCE(existing_user_record.hours_used, 0),
            false,
            NULL
        )
        ON CONFLICT (id) DO UPDATE
        SET 
            subscription_status = 'active',
            hours_purchased = users.hours_purchased + p_hours_purchased,
            is_demo_user = false,
            demo_expires_at = NULL,
            updated_at = NOW();
    ELSE
        -- Store payment info for when user signs up
        INSERT INTO public.stripe_payments (
            stripe_payment_intent_id,
            amount,
            currency,
            hours_purchased,
            status,
            metadata
        ) VALUES (
            p_stripe_payment_intent_id,
            p_amount,
            p_currency,
            p_hours_purchased,
            'completed_no_user',
            p_metadata || jsonb_build_object('customer_email', p_stripe_customer_email)
        );
        
        RAISE NOTICE 'Payment stored for future user signup: %', p_stripe_customer_email;
        RETURN NULL;
    END IF;
    
    -- Record the payment
    INSERT INTO public.stripe_payments (
        user_id,
        stripe_payment_intent_id,
        amount,
        currency,
        hours_purchased,
        status,
        metadata
    ) VALUES (
        target_user_id,
        p_stripe_payment_intent_id,
        p_amount,
        p_currency,
        p_hours_purchased,
        'completed',
        p_metadata
    );
    
    RETURN target_user_id;
END;
$$ LANGUAGE plpgsql;

-- Function to check and apply pending payments when user signs up
CREATE OR REPLACE FUNCTION apply_pending_payments(p_user_id UUID, p_email TEXT)
RETURNS void AS $$
DECLARE
    payment_record RECORD;
    total_hours INTEGER := 0;
BEGIN
    -- Find pending payments for this email
    FOR payment_record IN
        SELECT * FROM public.stripe_payments 
        WHERE status = 'completed_no_user' 
        AND metadata->>'customer_email' = p_email
    LOOP
        -- Update payment with user ID
        UPDATE public.stripe_payments
        SET 
            user_id = p_user_id,
            status = 'completed'
        WHERE id = payment_record.id;
        
        -- Add to total hours
        total_hours := total_hours + COALESCE(payment_record.hours_purchased, 0);
    END LOOP;
    
    -- Update user with purchased hours if any found
    IF total_hours > 0 THEN
        UPDATE public.users
        SET 
            hours_purchased = hours_purchased + total_hours,
            subscription_status = 'active',
            is_demo_user = false,
            demo_expires_at = NULL,
            updated_at = NOW()
        WHERE id = p_user_id;
        
        RAISE NOTICE 'Applied % hours from pending payments to user %', total_hours, p_user_id;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to check if user can use service (demo or paid)
CREATE OR REPLACE FUNCTION can_user_access_service(p_user_id UUID)
RETURNS TABLE(
    can_access BOOLEAN,
    is_demo BOOLEAN,
    demo_minutes_remaining DECIMAL,
    hours_remaining DECIMAL,
    reason TEXT
) AS $$
DECLARE
    user_record RECORD;
    demo_remaining DECIMAL;
    hours_remaining DECIMAL;
BEGIN
    SELECT * INTO user_record
    FROM public.users
    WHERE id = p_user_id;
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, false, 0::DECIMAL, 0::DECIMAL, 'User not found';
        RETURN;
    END IF;
    
    -- Calculate remaining demo time
    demo_remaining := GREATEST(0, 5.0 - COALESCE(user_record.demo_minutes_used, 0));
    
    -- Calculate remaining paid hours (convert to minutes)
    hours_remaining := GREATEST(0, COALESCE(user_record.hours_purchased, 0) - COALESCE(user_record.hours_used, 0));
    
    -- Check if demo is still valid
    IF user_record.is_demo_user AND user_record.demo_expires_at > NOW() AND demo_remaining > 0 THEN
        RETURN QUERY SELECT true, true, demo_remaining, hours_remaining, 'Demo access';
        RETURN;
    END IF;
    
    -- Check if user has paid hours
    IF hours_remaining > 0 THEN
        RETURN QUERY SELECT true, false, demo_remaining, hours_remaining, 'Paid access';
        RETURN;
    END IF;
    
    -- No access
    RETURN QUERY SELECT false, false, demo_remaining, hours_remaining, 'No access - upgrade required';
END;
$$ LANGUAGE plpgsql;

-- Function to consume usage time
CREATE OR REPLACE FUNCTION consume_usage_time(
    p_user_id UUID,
    p_session_id UUID,
    p_minutes DECIMAL,
    p_characters INTEGER DEFAULT 0
)
RETURNS BOOLEAN AS $$
DECLARE
    user_record RECORD;
    access_info RECORD;
    hours_to_consume DECIMAL;
BEGIN
    -- Check if user can access service
    SELECT * INTO access_info
    FROM can_user_access_service(p_user_id);
    
    IF NOT access_info.can_access THEN
        RETURN false;
    END IF;
    
    SELECT * INTO user_record
    FROM public.users
    WHERE id = p_user_id;
    
    -- Convert minutes to hours for consistency
    hours_to_consume := p_minutes / 60.0;
    
    IF access_info.is_demo THEN
        -- Consume demo time
        UPDATE public.users
        SET 
            demo_minutes_used = demo_minutes_used + p_minutes,
            updated_at = NOW()
        WHERE id = p_user_id;
        
        -- Log demo usage
        INSERT INTO public.usage_logs (
            user_id,
            session_id,
            hours_consumed,
            characters_processed,
            metadata
        ) VALUES (
            p_user_id,
            p_session_id,
            hours_to_consume,
            p_characters,
            jsonb_build_object('type', 'demo', 'minutes', p_minutes)
        );
    ELSE
        -- Consume paid hours
        UPDATE public.users
        SET 
            hours_used = hours_used + hours_to_consume,
            updated_at = NOW()
        WHERE id = p_user_id;
        
        -- Log paid usage
        INSERT INTO public.usage_logs (
            user_id,
            session_id,
            hours_consumed,
            characters_processed,
            metadata
        ) VALUES (
            p_user_id,
            p_session_id,
            hours_to_consume,
            p_characters,
            jsonb_build_object('type', 'paid')
        );
    END IF;
    
    RETURN true;
END;
$$ LANGUAGE plpgsql;
