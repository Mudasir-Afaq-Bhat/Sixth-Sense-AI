-- Fix security warnings from the previous migration

-- 1. Fix function search path mutable warning by setting explicit search_path
DROP FUNCTION IF EXISTS public.get_public_profile_info(UUID);

CREATE OR REPLACE FUNCTION public.get_public_profile_info(profile_id UUID)
RETURNS TABLE (
  id UUID,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  user_type TEXT
) 
LANGUAGE plpgsql 
SECURITY DEFINER 
STABLE
SET search_path = public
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

-- 2. Drop the problematic view that was causing the SECURITY DEFINER view warning
DROP VIEW IF EXISTS public.public_profiles;

-- 3. Replace the view with a proper function that doesn't have security definer issues
CREATE OR REPLACE FUNCTION public.get_safe_profile_data(target_user_id UUID DEFAULT NULL)
RETURNS TABLE (
  id UUID,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  user_type TEXT,
  bio TEXT,
  website TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  privacy_level TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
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
      -- Authenticated users can see bio/website of public profiles or their own profile
      WHEN auth.role() = 'authenticated' AND (p.privacy_level = 'public' OR p.user_id = auth.uid()) THEN p.bio
      ELSE NULL
    END as bio,
    CASE 
      -- Authenticated users can see bio/website of public profiles or their own profile  
      WHEN auth.role() = 'authenticated' AND (p.privacy_level = 'public' OR p.user_id = auth.uid()) THEN p.website
      ELSE NULL
    END as website,
    p.created_at,
    p.privacy_level
  FROM public.profiles p
  WHERE 
    -- Apply privacy restrictions
    CASE 
      WHEN auth.role() = 'anon' THEN p.privacy_level = 'public'
      WHEN auth.role() = 'authenticated' THEN p.privacy_level = 'public' OR p.user_id = auth.uid()
      ELSE false
    END
    AND (target_user_id IS NULL OR p.user_id = target_user_id);
END;
$$;

-- Grant permissions to the function
GRANT EXECUTE ON FUNCTION public.get_safe_profile_data(UUID) TO anon, authenticated;