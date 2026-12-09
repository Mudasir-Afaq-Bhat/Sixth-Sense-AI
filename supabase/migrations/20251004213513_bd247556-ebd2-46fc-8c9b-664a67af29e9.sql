-- Flag existing posts with profanity for review
UPDATE public.posts 
SET moderation_status = 'pending_review', 
    moderation_reason = 'Contains severe profanity - retroactive flag',
    moderated_at = now()
WHERE id = '890a9d25-43bb-4782-94a3-dd548d705e5d'
  AND moderation_status = 'approved';