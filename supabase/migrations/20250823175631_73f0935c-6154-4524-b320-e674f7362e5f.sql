-- Enable realtime for messages table  
ALTER TABLE messages REPLICA IDENTITY FULL;

-- Drop all existing policies
DROP POLICY IF EXISTS "Users can view messages they sent or received" ON messages;
DROP POLICY IF EXISTS "Users can insert their own messages" ON messages; 
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;
DROP POLICY IF EXISTS "Users can view their messages" ON messages;
DROP POLICY IF EXISTS "Users can insert messages" ON messages;
DROP POLICY IF EXISTS "Users can update their messages" ON messages;

-- Create new policies with different names
CREATE POLICY "message_select_policy" ON messages
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = messages.sender_id 
    AND profiles.user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = messages.recipient_id 
    AND profiles.user_id = auth.uid()
  )
);

CREATE POLICY "message_insert_policy" ON messages
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = messages.sender_id 
    AND profiles.user_id = auth.uid()
  )
);

CREATE POLICY "message_update_policy" ON messages
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = messages.sender_id 
    AND profiles.user_id = auth.uid()
  )
);