-- Fix security linter issues from previous migration

-- 1. FIX: Remove security definer view and replace with regular view
-- The public_profiles view should not have SECURITY DEFINER as it bypasses RLS
DROP VIEW IF EXISTS public.public_profiles;

CREATE VIEW public.public_profiles WITH (security_invoker=true) AS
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

-- 2. FIX: Ensure check_email_exposure function has proper search_path
CREATE OR REPLACE FUNCTION public.check_email_exposure()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'  -- Add explicit search_path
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

-- 3. Verify all other security definer functions have proper search_path
-- (update_user_preference, update_preferences_on_like, get_safe_profile_data, 
-- get_public_profile_info, has_role already have search_path set from previous migrations)