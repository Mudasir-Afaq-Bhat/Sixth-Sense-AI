-- Add common profanity words to the filter
INSERT INTO public.profanity_filter (word, severity) VALUES
  ('damn', 'low'),
  ('hell', 'low'),
  ('crap', 'low'),
  ('shit', 'medium'),
  ('fuck', 'high'),
  ('bitch', 'high'),
  ('ass', 'medium'),
  ('bastard', 'medium'),
  ('asshole', 'high'),
  ('dick', 'medium'),
  ('pussy', 'high'),
  ('cock', 'high'),
  ('slut', 'high'),
  ('whore', 'high'),
  ('fag', 'high'),
  ('nigger', 'high'),
  ('retard', 'high')
ON CONFLICT (word) DO NOTHING;