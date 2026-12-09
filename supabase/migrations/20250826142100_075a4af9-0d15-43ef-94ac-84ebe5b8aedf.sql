-- Enable realtime for tables that need instant updates
-- Add tables to the realtime publication for real-time functionality

-- Add posts table to realtime publication
ALTER TABLE public.posts REPLICA IDENTITY FULL;

-- Add likes table to realtime publication  
ALTER TABLE public.likes REPLICA IDENTITY FULL;

-- Add follows table to realtime publication
ALTER TABLE public.follows REPLICA IDENTITY FULL;

-- Add conversations table to realtime publication
ALTER TABLE public.conversations REPLICA IDENTITY FULL;

-- Add messages table to realtime publication
ALTER TABLE public.messages REPLICA IDENTITY FULL;

-- Add notifications table to realtime publication (might already be enabled)
ALTER TABLE public.notifications REPLICA IDENTITY FULL;