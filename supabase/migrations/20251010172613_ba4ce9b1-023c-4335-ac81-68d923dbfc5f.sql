-- 1) Secure helper to fetch a support admin profile id (bypasses RLS)
CREATE OR REPLACE FUNCTION public.get_support_admin_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.user_id
  WHERE ur.role = 'admin'::app_role
  ORDER BY p.created_at ASC
  LIMIT 1;
$$;

-- 2) Ensure messages trigger notifies admins for support threads
DROP TRIGGER IF EXISTS notify_message_trigger ON public.messages;
CREATE TRIGGER notify_message_trigger
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_admins_on_support_message();