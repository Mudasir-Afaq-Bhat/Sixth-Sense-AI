-- Add is_support column to conversations table
ALTER TABLE public.conversations 
ADD COLUMN is_support BOOLEAN NOT NULL DEFAULT false;

-- Update the get_or_create_conversation function to support the is_support flag
CREATE OR REPLACE FUNCTION public.get_or_create_conversation(user1_id uuid, user2_id uuid, support_chat boolean DEFAULT false)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  conversation_uuid UUID;
BEGIN
  -- Try to find existing conversation
  SELECT id INTO conversation_uuid
  FROM conversations
  WHERE (participant1_id = user1_id AND participant2_id = user2_id AND is_support = support_chat)
     OR (participant1_id = user2_id AND participant2_id = user1_id AND is_support = support_chat);
  
  -- If no conversation exists, create one
  IF conversation_uuid IS NULL THEN
    INSERT INTO conversations (participant1_id, participant2_id, is_support)
    VALUES (user1_id, user2_id, support_chat)
    RETURNING id INTO conversation_uuid;
  END IF;
  
  RETURN conversation_uuid;
END;
$function$;