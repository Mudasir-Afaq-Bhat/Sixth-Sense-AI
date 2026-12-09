-- Add moderation columns to posts table
ALTER TABLE public.posts 
ADD COLUMN moderation_status TEXT DEFAULT 'approved' CHECK (moderation_status IN ('approved', 'pending_review', 'rejected')),
ADD COLUMN moderation_reason TEXT,
ADD COLUMN moderated_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN moderated_by UUID REFERENCES public.profiles(id);

-- Create index for faster queries on moderation status
CREATE INDEX idx_posts_moderation_status ON public.posts(moderation_status);

-- Comment explaining the moderation columns
COMMENT ON COLUMN public.posts.moderation_status IS 'Status of AI/admin content moderation: approved (visible), pending_review (flagged by AI), rejected (hidden)';
COMMENT ON COLUMN public.posts.moderation_reason IS 'AI or admin explanation for why content was flagged or rejected';
COMMENT ON COLUMN public.posts.moderated_at IS 'Timestamp when moderation action was taken';
COMMENT ON COLUMN public.posts.moderated_by IS 'Admin profile ID who reviewed the content (NULL for AI auto-moderation)';