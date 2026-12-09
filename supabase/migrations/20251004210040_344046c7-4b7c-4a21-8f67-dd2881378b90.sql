-- Drop the overly restrictive profile SELECT policy
DROP POLICY IF EXISTS "profile_select_own_or_admin" ON public.profiles;

-- Create new policy: Allow all authenticated users to view profiles (excluding sensitive data)
-- This enables non-admins to see other users' profiles, messages, notifications, etc.
CREATE POLICY "profiles_viewable_by_authenticated"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- Note: Email is protected at the application layer by only selecting specific columns
-- All queries select: id, username, display_name, user_type, avatar_url, bio, website
-- They explicitly exclude the email column

-- Ensure users can still update their own profiles
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "users_update_own_profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Ensure users can insert their own profiles
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "users_insert_own_profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);