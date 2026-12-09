-- Check current notification types constraint and fix it
-- First, let's see what types are currently allowed
SELECT conname, pg_get_constraintdef(oid) as definition 
FROM pg_constraint 
WHERE conname = 'notifications_type_check';

-- Update the check constraint to include 'message' type
ALTER TABLE public.notifications 
DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE public.notifications 
ADD CONSTRAINT notifications_type_check 
CHECK (type IN ('like', 'follow', 'comment', 'message'));

-- Also need to ensure the notify_message trigger is properly set up
DROP TRIGGER IF EXISTS notify_message_trigger ON public.messages;

CREATE TRIGGER notify_message_trigger
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_message();