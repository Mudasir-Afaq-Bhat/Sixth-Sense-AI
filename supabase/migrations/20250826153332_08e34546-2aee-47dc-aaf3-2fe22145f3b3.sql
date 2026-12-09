-- Add trigger to create notifications for new messages
CREATE OR REPLACE FUNCTION public.notify_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Create notification for recipient
  PERFORM public.create_notification(NEW.recipient_id, 'message', NEW.sender_id);
  RETURN NEW;
END;
$function$;

-- Create trigger for message notifications
CREATE TRIGGER trigger_notify_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_message();

-- Add messages table to realtime publication 
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.follows;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;