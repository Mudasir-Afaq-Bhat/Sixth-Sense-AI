-- Fix RLS on profanity_filter table

ALTER TABLE public.profanity_filter ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read profanity filter (for client-side validation)
CREATE POLICY "Authenticated users can view profanity filter"
ON public.profanity_filter
FOR SELECT
TO authenticated
USING (true);

-- Only admins can manage profanity filter
CREATE POLICY "Admins can manage profanity filter"
ON public.profanity_filter
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));