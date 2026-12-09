-- Create messages table
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL,
  sender_id UUID NOT NULL,
  recipient_id UUID NOT NULL,
  content TEXT,
  media_url TEXT,
  media_type TEXT, -- 'image', 'video', 'audio'
  message_type TEXT NOT NULL DEFAULT 'text', -- 'text', 'media', 'location', 'reaction'
  reply_to UUID, -- For threaded replies
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create conversations table
CREATE TABLE public.conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  participant1_id UUID NOT NULL,
  participant2_id UUID NOT NULL,
  last_message_id UUID,
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(participant1_id, participant2_id)
);

-- Enable Row Level Security
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

-- Messages policies - users can only see messages they sent or received
CREATE POLICY "Users can view messages they sent or received" 
ON public.messages 
FOR SELECT 
USING (
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = messages.sender_id)
  OR 
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = messages.recipient_id)
);

CREATE POLICY "Users can insert their own messages" 
ON public.messages 
FOR INSERT 
WITH CHECK (
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = messages.sender_id)
);

CREATE POLICY "Users can update their own messages" 
ON public.messages 
FOR UPDATE 
USING (
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = messages.sender_id)
);

-- Conversations policies - users can only see conversations they participate in
CREATE POLICY "Users can view their conversations" 
ON public.conversations 
FOR SELECT 
USING (
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = conversations.participant1_id)
  OR 
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = conversations.participant2_id)
);

CREATE POLICY "Users can insert their conversations" 
ON public.conversations 
FOR INSERT 
WITH CHECK (
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = conversations.participant1_id)
  OR 
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = conversations.participant2_id)
);

CREATE POLICY "Users can update their conversations" 
ON public.conversations 
FOR UPDATE 
USING (
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = conversations.participant1_id)
  OR 
  auth.uid() = (SELECT profiles.user_id FROM profiles WHERE profiles.id = conversations.participant2_id)
);

-- Create triggers for timestamp updates
CREATE TRIGGER update_messages_updated_at
BEFORE UPDATE ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_conversations_updated_at
BEFORE UPDATE ON public.conversations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to get or create conversation between two users
CREATE OR REPLACE FUNCTION public.get_or_create_conversation(user1_id UUID, user2_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  conversation_uuid UUID;
BEGIN
  -- Try to find existing conversation
  SELECT id INTO conversation_uuid
  FROM conversations
  WHERE (participant1_id = user1_id AND participant2_id = user2_id)
     OR (participant1_id = user2_id AND participant2_id = user1_id);
  
  -- If no conversation exists, create one
  IF conversation_uuid IS NULL THEN
    INSERT INTO conversations (participant1_id, participant2_id)
    VALUES (user1_id, user2_id)
    RETURNING id INTO conversation_uuid;
  END IF;
  
  RETURN conversation_uuid;
END;
$$;