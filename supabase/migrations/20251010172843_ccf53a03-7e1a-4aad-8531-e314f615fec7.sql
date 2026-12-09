-- Enable deletion of conversations for participants
CREATE POLICY "Users can delete their conversations"
ON conversations
FOR DELETE
USING (
  (auth.uid() = (SELECT user_id FROM profiles WHERE id = participant1_id))
  OR (auth.uid() = (SELECT user_id FROM profiles WHERE id = participant2_id))
);

-- Enable deletion of messages for participants
CREATE POLICY "Users can delete messages in their conversations"
ON messages
FOR DELETE
USING (
  (auth.uid() = (SELECT user_id FROM profiles WHERE id = sender_id))
  OR (auth.uid() = (SELECT user_id FROM profiles WHERE id = recipient_id))
);

-- Function to clear all messages in a conversation
CREATE OR REPLACE FUNCTION public.clear_conversation(conversation_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  participant1 uuid;
  participant2 uuid;
BEGIN
  -- Get conversation participants
  SELECT participant1_id, participant2_id INTO participant1, participant2
  FROM conversations
  WHERE id = conversation_uuid;
  
  -- Verify the user is a participant
  IF NOT (
    auth.uid() = (SELECT user_id FROM profiles WHERE id = participant1)
    OR auth.uid() = (SELECT user_id FROM profiles WHERE id = participant2)
  ) THEN
    RAISE EXCEPTION 'You do not have permission to clear this conversation';
  END IF;
  
  -- Delete all messages in the conversation
  DELETE FROM messages WHERE conversation_id = conversation_uuid;
  
  -- Reset last_message fields
  UPDATE conversations 
  SET last_message_id = NULL, last_message_at = now()
  WHERE id = conversation_uuid;
END;
$$;