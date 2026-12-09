-- Enable realtime for messages table
ALTER TABLE messages REPLICA IDENTITY FULL;

-- Drop existing policies and recreate them with better logic
DROP POLICY IF EXISTS "Users can view messages they sent or received" ON messages;
DROP POLICY IF EXISTS "Users can insert their own messages" ON messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;

-- Create simpler, more reliable RLS policies
CREATE POLICY "Users can view their messages" ON messages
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

CREATE POLICY "Users can insert messages" ON messages
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = messages.sender_id 
    AND profiles.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their messages" ON messages
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = messages.sender_id 
    AND profiles.user_id = auth.uid()
  )
);