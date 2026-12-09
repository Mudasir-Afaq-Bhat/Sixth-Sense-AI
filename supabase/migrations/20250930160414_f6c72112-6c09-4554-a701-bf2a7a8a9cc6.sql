-- Create enum for tag types
CREATE TYPE public.tag_type AS ENUM ('style', 'color', 'brand', 'emotion', 'activity', 'season');

-- Create post_tags table
CREATE TABLE public.post_tags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  confidence REAL NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  tag_type public.tag_type NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster tag lookups
CREATE INDEX idx_post_tags_post_id ON public.post_tags(post_id);
CREATE INDEX idx_post_tags_tag ON public.post_tags(tag);
CREATE INDEX idx_post_tags_type ON public.post_tags(tag_type);

-- Enable RLS on post_tags
ALTER TABLE public.post_tags ENABLE ROW LEVEL SECURITY;

-- RLS policies for post_tags
CREATE POLICY "Tags are viewable by everyone"
ON public.post_tags
FOR SELECT
USING (true);

CREATE POLICY "Only system can insert tags"
ON public.post_tags
FOR INSERT
WITH CHECK (false);

-- Create user_preferences table
CREATE TABLE public.user_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  preference_score REAL NOT NULL DEFAULT 0 CHECK (preference_score >= -1 AND preference_score <= 1),
  interaction_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, tag)
);

-- Create index for faster preference lookups
CREATE INDEX idx_user_preferences_user_id ON public.user_preferences(user_id);
CREATE INDEX idx_user_preferences_tag ON public.user_preferences(tag);

-- Enable RLS on user_preferences
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_preferences
CREATE POLICY "Users can view their own preferences"
ON public.user_preferences
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences"
ON public.user_preferences
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences"
ON public.user_preferences
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Function to update user preferences based on interactions
CREATE OR REPLACE FUNCTION public.update_user_preference(
  p_user_id UUID,
  p_tag TEXT,
  p_interaction_value REAL -- 1 for like, 0.5 for comment, 0.3 for view
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  INSERT INTO public.user_preferences (user_id, tag, preference_score, interaction_count, updated_at)
  VALUES (p_user_id, p_tag, p_interaction_value, 1, now())
  ON CONFLICT (user_id, tag)
  DO UPDATE SET
    preference_score = LEAST(1, user_preferences.preference_score + (p_interaction_value * 0.1)),
    interaction_count = user_preferences.interaction_count + 1,
    updated_at = now();
END;
$$;

-- Trigger to update user preferences when users like posts
CREATE OR REPLACE FUNCTION public.update_preferences_on_like()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  tag_record RECORD;
  profile_user_id UUID;
BEGIN
  -- Get the user_id from the profile
  SELECT user_id INTO profile_user_id
  FROM public.profiles
  WHERE id = NEW.user_id;
  
  IF profile_user_id IS NOT NULL THEN
    -- Update preferences for all tags associated with the liked post
    FOR tag_record IN 
      SELECT tag FROM public.post_tags WHERE post_id = NEW.post_id
    LOOP
      PERFORM public.update_user_preference(profile_user_id, tag_record.tag, 1.0);
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_post_liked
  AFTER INSERT ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_preferences_on_like();