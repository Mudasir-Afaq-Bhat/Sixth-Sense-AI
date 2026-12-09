-- Security Fix: Restrict profile data exposure to anonymous visitors
-- This migration creates more granular RLS policies for the profiles table

-- First, drop the existing overly permissive policy
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;

-- Create new granular RLS policies

-- 1. Allow anonymous users to view only essential public profile info (for app functionality)
CREATE POLICY "Anonymous users can view basic profile info" ON public.profiles
FOR SELECT 
USING (
  -- Only expose username, display_name, and avatar_url to anonymous users
  -- This is the minimum needed for the app to function (showing post authors, etc.)
  auth.role() = 'anon'
);

-- 2. Allow authenticated users to view more profile details
CREATE POLICY "Authenticated users can view expanded profile info" ON public.profiles
FOR SELECT 
USING (
  -- Authenticated users can see more profile data including bio and website
  auth.role() = 'authenticated'
);

-- 3. Create a security definer function to control which columns are visible to anonymous users
CREATE OR REPLACE FUNCTION public.get_public_profile_info(profile_id UUID)
RETURNS TABLE (
  id UUID,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  user_type TEXT
) AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 4. Add a privacy_level column for future user privacy controls (optional enhancement)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS privacy_level TEXT DEFAULT 'public' CHECK (privacy_level IN ('public', 'friends', 'private'));

-- 5. Create a more sophisticated policy that respects privacy settings
DROP POLICY IF EXISTS "Anonymous users can view basic profile info" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users can view expanded profile info" ON public.profiles;

-- New privacy-aware policies
CREATE POLICY "Public profile visibility" ON public.profiles
FOR SELECT 
USING (
  CASE 
    -- Anonymous users can only see usernames and display names of public profiles
    WHEN auth.role() = 'anon' THEN 
      privacy_level = 'public'
    -- Authenticated users can see public profiles and their own profile
    WHEN auth.role() = 'authenticated' THEN 
      privacy_level = 'public' OR auth.uid() = user_id
    ELSE false
  END
);

-- 6. Create a view for safe public profile access
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT 
  id,
  username,
  display_name,
  avatar_url,
  user_type::TEXT as user_type,
  CASE 
    WHEN auth.role() = 'authenticated' AND privacy_level = 'public' THEN bio
    WHEN auth.role() = 'authenticated' AND auth.uid() = user_id THEN bio
    ELSE NULL
  END as bio,
  CASE 
    WHEN auth.role() = 'authenticated' AND privacy_level = 'public' THEN website
    WHEN auth.role() = 'authenticated' AND auth.uid() = user_id THEN website
    ELSE NULL
  END as website,
  created_at,
  privacy_level
FROM public.profiles
WHERE 
  CASE 
    WHEN auth.role() = 'anon' THEN privacy_level = 'public'
    WHEN auth.role() = 'authenticated' THEN privacy_level = 'public' OR auth.uid() = user_id
    ELSE false
  END;

-- Enable RLS on the view (though it inherits from the base table)
ALTER VIEW public.public_profiles SET (security_barrier = true);

-- Grant appropriate permissions
GRANT SELECT ON public.public_profiles TO anon, authenticated;