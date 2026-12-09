-- Drop existing avatar policies
DROP POLICY IF EXISTS "Users can upload their own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatars" ON storage.objects;

-- Create corrected storage policies for avatar uploads
CREATE POLICY "Users can upload their own avatars" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'posts-media' 
  AND (storage.foldername(name))[1] = 'avatars'
  AND split_part(split_part(name, '/', 2), '.', 1) = auth.uid()::text
);

CREATE POLICY "Users can view their own avatars" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'posts-media' 
  AND (storage.foldername(name))[1] = 'avatars'
  AND split_part(split_part(name, '/', 2), '.', 1) = auth.uid()::text
);

CREATE POLICY "Users can update their own avatars" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'posts-media' 
  AND (storage.foldername(name))[1] = 'avatars'
  AND split_part(split_part(name, '/', 2), '.', 1) = auth.uid()::text
);

CREATE POLICY "Users can delete their own avatars" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'posts-media' 
  AND (storage.foldername(name))[1] = 'avatars'
  AND split_part(split_part(name, '/', 2), '.', 1) = auth.uid()::text
);