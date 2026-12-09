-- Drop the current overly permissive policy
DROP POLICY IF EXISTS "Public profile visibility" ON public.profiles;

-- Create new granular policies for profile access
-- 1. Anonymous users can see public profiles (row-level access only)
CREATE POLICY "Anonymous can view public profiles"
ON public.profiles
FOR SELECT
TO anon
USING (privacy_level = 'public');

-- 2. Authenticated users can see public profiles and their own profile
CREATE POLICY "Authenticated users can view accessible profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  privacy_level = 'public' OR auth.uid() = user_id
);

-- 3. Admins can see all profiles (including emails)
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
);

-- Drop and recreate the get_safe_profile_data function to handle email visibility
DROP FUNCTION IF EXISTS public.get_safe_profile_data(uuid);

CREATE FUNCTION public.get_safe_profile_data(target_user_id uuid DEFAULT NULL::uuid)
RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, user_type text, bio text, website text, created_at timestamp with time zone, privacy_level text, email text)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    p.privacy_level,
    CASE
      -- Only show email to: user viewing their own profile OR admins
      WHEN auth.role() = 'authenticated' AND (p.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)) THEN p.email
      ELSE NULL
    END as email
  FROM public.profiles p
  WHERE 
    -- Apply privacy restrictions
    CASE 
      WHEN auth.role() = 'anon' THEN p.privacy_level = 'public'
      WHEN auth.role() = 'authenticated' THEN p.privacy_level = 'public' OR p.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)
      ELSE false
    END
    AND (target_user_id IS NULL OR p.user_id = target_user_id);
END;
$function$;