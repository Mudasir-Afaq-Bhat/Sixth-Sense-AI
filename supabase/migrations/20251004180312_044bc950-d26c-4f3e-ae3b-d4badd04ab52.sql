-- Week 1: Content Moderation & Feed Algorithm Database Setup

-- 1. Create reports table for content moderation
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  reported_user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('spam', 'inappropriate', 'harassment', 'misinformation', 'other')),
  description text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'actioned', 'dismissed')),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamp with time zone,
  action_taken text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT report_target_check CHECK (
    (reported_post_id IS NOT NULL AND reported_user_id IS NULL) OR
    (reported_post_id IS NULL AND reported_user_id IS NOT NULL)
  )
);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Users can create reports
CREATE POLICY "Users can create reports"
ON public.reports
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = (SELECT user_id FROM profiles WHERE id = reporter_id));

-- Users can view their own reports
CREATE POLICY "Users can view their own reports"
ON public.reports
FOR SELECT
TO authenticated
USING (auth.uid() = (SELECT user_id FROM profiles WHERE id = reporter_id));

-- Admins can view all reports
CREATE POLICY "Admins can view all reports"
ON public.reports
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Admins can update reports
CREATE POLICY "Admins can update reports"
ON public.reports
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 2. Create blocked_users table
CREATE TABLE IF NOT EXISTS public.blocked_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(blocker_id, blocked_id)
);

ALTER TABLE public.blocked_users ENABLE ROW LEVEL SECURITY;

-- Users can manage their own blocks
CREATE POLICY "Users can manage their own blocks"
ON public.blocked_users
FOR ALL
TO authenticated
USING (auth.uid() = (SELECT user_id FROM profiles WHERE id = blocker_id))
WITH CHECK (auth.uid() = (SELECT user_id FROM profiles WHERE id = blocker_id));

-- 3. Create muted_users table
CREATE TABLE IF NOT EXISTS public.muted_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  muter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  muted_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(muter_id, muted_id)
);

ALTER TABLE public.muted_users ENABLE ROW LEVEL SECURITY;

-- Users can manage their own mutes
CREATE POLICY "Users can manage their own mutes"
ON public.muted_users
FOR ALL
TO authenticated
USING (auth.uid() = (SELECT user_id FROM profiles WHERE id = muter_id))
WITH CHECK (auth.uid() = (SELECT user_id FROM profiles WHERE id = muter_id));

-- 4. Add profanity filter words table
CREATE TABLE IF NOT EXISTS public.profanity_filter (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  word text NOT NULL UNIQUE,
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  created_at timestamp with time zone DEFAULT now()
);

-- Insert basic profanity filter words (starter set - expand as needed)
INSERT INTO public.profanity_filter (word, severity) VALUES
  ('spam', 'low'),
  ('scam', 'medium'),
  ('fake', 'low')
ON CONFLICT (word) DO NOTHING;

-- 5. Backfill user_preferences from existing likes
INSERT INTO public.user_preferences (user_id, tag, preference_score, interaction_count, updated_at)
SELECT 
  p.user_id,
  pt.tag,
  COUNT(*)::real / 10.0 as preference_score, -- normalize to 0-1 scale
  COUNT(*)::integer as interaction_count,
  MAX(l.created_at) as updated_at
FROM public.likes l
JOIN public.profiles p ON l.user_id = p.id
JOIN public.post_tags pt ON l.post_id = pt.post_id
GROUP BY p.user_id, pt.tag
ON CONFLICT (user_id, tag) DO UPDATE SET
  preference_score = LEAST(1.0, user_preferences.preference_score + EXCLUDED.preference_score),
  interaction_count = user_preferences.interaction_count + EXCLUDED.interaction_count,
  updated_at = GREATEST(user_preferences.updated_at, EXCLUDED.updated_at);

-- 6. Add feed algorithm indexes
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON public.posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_post_tags_tag ON public.post_tags(tag);
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_tag ON public.user_preferences(user_id, tag);
CREATE INDEX IF NOT EXISTS idx_user_preferences_score ON public.user_preferences(preference_score DESC);
CREATE INDEX IF NOT EXISTS idx_likes_user_post ON public.likes(user_id, post_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON public.follows(following_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower ON public.follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_posts_author ON public.posts(author_id);

-- 7. Add consent tracking to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS terms_accepted_at timestamp with time zone;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS privacy_accepted_at timestamp with time zone;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS age_verified boolean DEFAULT false;

-- 8. Create trigger for updating reports
CREATE TRIGGER update_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 9. Create function to check if content contains profanity
CREATE OR REPLACE FUNCTION public.check_profanity(content_text text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.profanity_filter 
    WHERE lower(content_text) LIKE '%' || lower(word) || '%'
  );
END;
$$;

-- 10. Add indexes for moderation queries
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blocked_users_blocker ON public.blocked_users(blocker_id);
CREATE INDEX IF NOT EXISTS idx_muted_users_muter ON public.muted_users(muter_id);