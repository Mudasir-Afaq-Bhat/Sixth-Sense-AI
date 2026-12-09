-- Create the missing profile with a unique username
INSERT INTO public.profiles (user_id, user_type, username, display_name)
VALUES (
  'cd32450d-f7a3-4864-b75b-c395fba408c8',
  'customer',
  'sage_' || substring('cd32450d-f7a3-4864-b75b-c395fba408c8', 1, 8),
  'sage'
)
ON CONFLICT (user_id) DO NOTHING;

-- Recreate the trigger with unique username generation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Create the function with unique username generation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public, auth
LANGUAGE plpgsql
AS $$
DECLARE
  base_username TEXT;
  final_username TEXT;
  counter INTEGER := 0;
BEGIN
  RAISE LOG 'Creating profile for user: %', NEW.id;
  
  -- Generate base username
  base_username := COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1));
  final_username := base_username;
  
  -- Ensure username is unique by adding suffix if needed
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) LOOP
    counter := counter + 1;
    final_username := base_username || '_' || counter;
  END LOOP;
  
  -- Insert into profiles table when a new user is created
  INSERT INTO public.profiles (user_id, user_type, username, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'user_type', 'customer')::public.user_type,
    final_username,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  
  RAISE LOG 'Profile created successfully for user: % with username: %', NEW.id, final_username;
  RETURN NEW;
  
EXCEPTION WHEN OTHERS THEN
  -- Log the error but don't fail the user creation
  RAISE LOG 'Error creating profile for user %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- Grant execute permission to auth admin
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Check if profile was created
SELECT * FROM public.profiles WHERE user_id = 'cd32450d-f7a3-4864-b75b-c395fba408c8';