-- Mark all unread messages for sage as read
UPDATE messages 
SET read_at = now() 
WHERE recipient_id = '78b5a870-86d3-4a4b-a87d-dea48a1081e3' 
AND read_at IS NULL;