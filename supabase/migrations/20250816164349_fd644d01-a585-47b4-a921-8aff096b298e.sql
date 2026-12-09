-- Manually create the missing profile for the user who just signed up
INSERT INTO public.profiles (user_id, user_type, username, display_name)
VALUES (
  'cd32450d-f7a3-4864-b75b-c395fba408c8',
  'customer',
  'sage',
  'sage'
)
ON CONFLICT (user_id) DO NOTHING;

-- Also create profile for the other user if they exist
INSERT INTO public.profiles (user_id, user_type, username, display_name)
VALUES (
  'c5424f7f-1d1d-4f92-9d74-3157130c8a71',
  'customer',
  'sage2',
  'sage'
)
ON CONFLICT (user_id) DO NOTHING;

-- Recreate the trigger with better error handling and logging
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Create the function with better logging
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public, auth
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE LOG 'Creating profile for user: %', NEW.id;
  
  -- Insert into profiles table when a new user is created
  INSERT INTO public.profiles (user_id, user_type, username, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'user_type', 'customer')::public.user_type,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  
  RAISE LOG 'Profile created successfully for user: %', NEW.id;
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

-- Verify everything is working
SELECT * FROM public.profiles WHERE user_id = 'cd32450d-f7a3-4864-b75b-c395fba408c8';