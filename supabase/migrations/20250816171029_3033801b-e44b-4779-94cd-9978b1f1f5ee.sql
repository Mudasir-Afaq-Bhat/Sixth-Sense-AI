-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('follow', 'like', 'comment')),
  actor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policies for notifications
CREATE POLICY "Users can view their own notifications" 
ON public.notifications 
FOR SELECT 
USING (auth.uid() = (SELECT user_id FROM profiles WHERE profiles.id = notifications.user_id));

CREATE POLICY "Users can update their own notifications" 
ON public.notifications 
FOR UPDATE 
USING (auth.uid() = (SELECT user_id FROM profiles WHERE profiles.id = notifications.user_id));

-- Notifications are created automatically by triggers, so no insert policy needed for users

-- Create function to create notification
CREATE OR REPLACE FUNCTION public.create_notification(
  notification_user_id UUID,
  notification_type TEXT,
  notification_actor_id UUID,
  notification_post_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Don't create notification if user is notifying themselves
  IF notification_user_id = notification_actor_id THEN
    RETURN;
  END IF;
  
  -- Insert notification
  INSERT INTO public.notifications (user_id, type, actor_id, post_id)
  VALUES (notification_user_id, notification_type, notification_actor_id, notification_post_id);
END;
$$;

-- Create trigger function for follow notifications
CREATE OR REPLACE FUNCTION public.notify_follow()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM public.create_notification(NEW.following_id, 'follow', NEW.follower_id);
  RETURN NEW;
END;
$$;

-- Create trigger function for like notifications
CREATE OR REPLACE FUNCTION public.notify_like()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  post_author_id UUID;
BEGIN
  -- Get the post author
  SELECT author_id INTO post_author_id FROM public.posts WHERE id = NEW.post_id;
  
  -- Create notification
  PERFORM public.create_notification(post_author_id, 'like', NEW.user_id, NEW.post_id);
  RETURN NEW;
END;
$$;

-- Create triggers
CREATE TRIGGER trigger_follow_notification
  AFTER INSERT ON public.follows
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_follow();

CREATE TRIGGER trigger_like_notification
  AFTER INSERT ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_like();

-- Add indexes for better performance
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at);
CREATE INDEX idx_notifications_read ON public.notifications(read);

-- Add video_url column to posts table if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'video_url') THEN
    ALTER TABLE public.posts ADD COLUMN video_url TEXT;
  END IF;
END $$;