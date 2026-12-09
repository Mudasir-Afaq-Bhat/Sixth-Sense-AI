-- Fix the algorithm: Add missing trigger and ensure functions have proper security

-- First, ensure the update_user_preference function has SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.update_user_preference(p_user_id uuid, p_tag text, p_interaction_value real)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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

-- Recreate the update_preferences_on_like function with proper security
CREATE OR REPLACE FUNCTION public.update_preferences_on_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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

-- Create the missing trigger on likes table
DROP TRIGGER IF EXISTS update_preferences_on_like_trigger ON public.likes;
CREATE TRIGGER update_preferences_on_like_trigger
  AFTER INSERT ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_preferences_on_like();