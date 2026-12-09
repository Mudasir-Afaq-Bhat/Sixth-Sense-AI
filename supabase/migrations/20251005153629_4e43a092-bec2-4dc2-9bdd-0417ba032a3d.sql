-- Add onboarding tracking columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS onboarding_completed boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS onboarding_current_step integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS onboarding_ai_interactions integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS onboarding_skipped boolean DEFAULT false;