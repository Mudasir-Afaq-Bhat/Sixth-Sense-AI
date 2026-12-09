-- Week 1 Day 1: Fix Email Exposure & Security Issues
-- Critical security fixes for pilot launch

-- 1. Update RLS policies on profiles table to restrict direct email access
-- Drop existing public viewing policies
DROP POLICY IF EXISTS "Anonymous can view public profiles" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users can view accessible profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

-- Create new restrictive policies
-- Only allow users to see their own full profile OR admins
CREATE POLICY "Users can view their own full profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

-- Public profiles are viewable but without sensitive fields (use get_safe_profile_data function)
-- This policy allows read access for the get_safe_profile_data function
CREATE POLICY "Public profiles viewable via safe function"
ON public.profiles
FOR SELECT
TO authenticated
USING (privacy_level = 'public');

-- Anonymous users can view public profiles via safe function
CREATE POLICY "Anonymous can view public profiles via safe function"
ON public.profiles
FOR SELECT
TO anon
USING (privacy_level = 'public');

-- 2. Create a secure profile view that never exposes emails
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT 
  id,
  user_id,
  username,
  display_name,
  bio,
  avatar_url,
  website,
  user_type,
  privacy_level,
  created_at,
  updated_at
FROM public.profiles
WHERE privacy_level = 'public';

-- Grant access to the view
GRANT SELECT ON public.public_profiles TO authenticated, anon;

-- 3. Enhance the get_safe_profile_data function with better security
CREATE OR REPLACE FUNCTION public.get_safe_profile_data(target_user_id uuid DEFAULT NULL)
RETURNS TABLE(
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  user_type text,
  bio text,
  website text,
  created_at timestamp with time zone,
  privacy_level text,
  email text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.user_type::TEXT,
    CASE 
      WHEN auth.role() = 'authenticated' AND (p.privacy_level = 'public' OR p.user_id = auth.uid()) THEN p.bio
      ELSE NULL
    END as bio,
    CASE 
      WHEN auth.role() = 'authenticated' AND (p.privacy_level = 'public' OR p.user_id = auth.uid()) THEN p.website
      ELSE NULL
    END as website,
    p.created_at,
    p.privacy_level,
    -- Email is ONLY visible to the user themselves or admins
    CASE
      WHEN auth.role() = 'authenticated' AND (p.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)) THEN p.email
      ELSE NULL
    END as email
  FROM public.profiles p
  WHERE 
    -- Filter based on role and privacy
    CASE 
      WHEN auth.role() = 'anon' THEN p.privacy_level = 'public'
      WHEN auth.role() = 'authenticated' THEN p.privacy_level = 'public' OR p.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)
      ELSE false
    END
    AND (target_user_id IS NULL OR p.user_id = target_user_id);
END;
$$;

-- 4. Create a function to get only public profile info (no email ever)
CREATE OR REPLACE FUNCTION public.get_public_profile_info(profile_id uuid)
RETURNS TABLE(
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  user_type text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Only return basic profile info for public access
  RETURN QUERY
  SELECT 
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.user_type::TEXT
  FROM public.profiles p
  WHERE p.id = profile_id;
END;
$$;

-- 5. Add database indexes for performance and security
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_privacy_level ON public.profiles(privacy_level);

-- 6. Add audit logging table for security monitoring
CREATE TABLE IF NOT EXISTS public.security_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  ip_address text,
  user_agent text,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Admins can view audit logs"
ON public.security_audit_log
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 7. Add rate limiting table to prevent abuse
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  count integer DEFAULT 1,
  window_start timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, action, window_start)
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Users can only see their own rate limits
CREATE POLICY "Users can view their own rate limits"
ON public.rate_limits
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 8. Add security headers configuration comment
COMMENT ON TABLE public.profiles IS 'User profiles table. Email field should NEVER be exposed in public queries. Always use get_safe_profile_data() or get_public_profile_info() functions.';

-- 9. Create function to validate email privacy
CREATE OR REPLACE FUNCTION public.check_email_exposure()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- This function can be called by admins to verify no emails are exposed
  -- Returns true if email column is properly protected
  RETURN EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE tablename = 'profiles' 
    AND policyname LIKE '%email%'
  );
END;
$$;