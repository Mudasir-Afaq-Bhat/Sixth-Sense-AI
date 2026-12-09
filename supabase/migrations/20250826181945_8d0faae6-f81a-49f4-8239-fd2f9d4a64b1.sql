-- Update the message update policy to allow recipients to mark messages as read
DROP POLICY IF EXISTS "message_update_policy" ON public.messages;

CREATE POLICY "message_update_policy" 
ON public.messages 
FOR UPDATE 
USING (
  -- Users can update messages they sent OR messages they received (to mark as read)
  (EXISTS ( SELECT 1
    FROM profiles
    WHERE ((profiles.id = messages.sender_id) AND (profiles.user_id = auth.uid()))
  )) OR (EXISTS ( SELECT 1
    FROM profiles
    WHERE ((profiles.id = messages.recipient_id) AND (profiles.user_id = auth.uid()))
  ))
);