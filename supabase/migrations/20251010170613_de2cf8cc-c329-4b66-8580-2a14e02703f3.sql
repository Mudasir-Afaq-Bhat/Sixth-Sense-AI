-- Create a function to notify all admins when a support message is sent
CREATE OR REPLACE FUNCTION public.notify_admins_on_support_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_record RECORD;
  sender_profile_id UUID;
  recipient_profile_id UUID;
BEGIN
  -- Get the profile IDs from the conversation
  SELECT participant1_id, participant2_id INTO sender_profile_id, recipient_profile_id
  FROM conversations
  WHERE id = NEW.conversation_id;

  -- Check if the recipient is an admin (support recipient)
  IF EXISTS (
    SELECT 1 FROM user_roles ur
    INNER JOIN profiles p ON p.user_id = ur.user_id
    WHERE p.id = recipient_profile_id AND ur.role = 'admin'
  ) THEN
    -- This is a support message, notify all admins
    FOR admin_record IN 
      SELECT DISTINCT p.id as profile_id
      FROM user_roles ur
      INNER JOIN profiles p ON p.user_id = ur.user_id
      WHERE ur.role = 'admin'
      AND p.id != NEW.sender_id  -- Don't notify the sender
    LOOP
      -- Create notification for each admin
      INSERT INTO notifications (user_id, type, actor_id, post_id)
      VALUES (admin_record.profile_id, 'message', NEW.sender_id, NULL);
    END LOOP;
  ELSE
    -- Regular message, only notify recipient
    PERFORM create_notification(NEW.recipient_id, 'message', NEW.sender_id);
  END IF;

  RETURN NEW;
END;
$$;

-- Drop the old trigger if it exists
DROP TRIGGER IF EXISTS notify_message_trigger ON messages;

-- Create new trigger for support message notifications
CREATE TRIGGER notify_message_trigger
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_admins_on_support_message();