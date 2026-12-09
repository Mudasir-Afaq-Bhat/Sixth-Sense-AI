-- 🚨 SECURITY FIX: Fix broken RLS policies that allow unauthorized user actions
-- The current policies incorrectly use "profiles.id = profiles.user_id" which is always true
-- This allows any user to create/delete likes, comments, and follows for other users

-- Drop all broken policies
DROP POLICY IF EXISTS "Users can insert their own likes" ON public.likes;
DROP POLICY IF EXISTS "Users can delete their own likes" ON public.likes;
DROP POLICY IF EXISTS "Users can insert their own comments" ON public.comments;
DROP POLICY IF EXISTS "Users can update their own comments" ON public.comments;
DROP POLICY IF EXISTS "Users can delete their own comments" ON public.comments;
DROP POLICY IF EXISTS "Users can insert their own follows" ON public.follows;

-- ✅ SECURE LIKES POLICIES
-- Users can only insert likes for themselves
CREATE POLICY "Users can insert their own likes" ON public.likes
FOR INSERT 
WITH CHECK (
  auth.uid() = (
    SELECT user_id FROM public.profiles WHERE id = likes.user_id
  )
);

-- Users can only delete their own likes
CREATE POLICY "Users can delete their own likes" ON public.likes
FOR DELETE 
USING (
  auth.uid() = (
    SELECT user_id FROM public.profiles WHERE id = likes.user_id
  )
);

-- ✅ SECURE COMMENTS POLICIES  
-- Users can only insert comments as themselves
CREATE POLICY "Users can insert their own comments" ON public.comments
FOR INSERT 
WITH CHECK (
  auth.uid() = (
    SELECT user_id FROM public.profiles WHERE id = comments.user_id
  )
);

-- Users can only update their own comments
CREATE POLICY "Users can update their own comments" ON public.comments
FOR UPDATE 
USING (
  auth.uid() = (
    SELECT user_id FROM public.profiles WHERE id = comments.user_id
  )
);

-- Users can only delete their own comments
CREATE POLICY "Users can delete their own comments" ON public.comments
FOR DELETE 
USING (
  auth.uid() = (
    SELECT user_id FROM public.profiles WHERE id = comments.user_id
  )
);

-- ✅ SECURE FOLLOWS POLICIES
-- Users can only create follows as themselves (fix the broken INSERT policy)
CREATE POLICY "Users can insert their own follows" ON public.follows
FOR INSERT 
WITH CHECK (
  auth.uid() = (
    SELECT user_id FROM public.profiles WHERE id = follows.follower_id
  )
);

-- Verify the fixes by checking all policies
SELECT 
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename IN ('likes', 'comments', 'follows')
  AND policyname LIKE '%Users can%'
ORDER BY tablename, policyname;