-- Remove duplicate message notifications, keeping only the one with the lower ID
DELETE FROM notifications n1
WHERE n1.type = 'message'
AND EXISTS (
  SELECT 1 FROM notifications n2 
  WHERE n2.user_id = n1.user_id 
  AND n2.actor_id = n1.actor_id 
  AND n2.type = n1.type 
  AND n2.created_at = n1.created_at
  AND n2.id < n1.id
);