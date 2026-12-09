-- Add missing indexes for frequently queried columns
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON public.posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON public.posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category ON public.posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_moderation_status ON public.posts(moderation_status);
CREATE INDEX IF NOT EXISTS idx_likes_user_id ON public.likes(user_id);
CREATE INDEX IF NOT EXISTS idx_likes_post_id ON public.likes(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_post_id ON public.comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON public.comments(user_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON public.follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following_id ON public.follows(following_id);
CREATE INDEX IF NOT EXISTS idx_post_tags_post_id ON public.post_tags(post_id);
CREATE INDEX IF NOT EXISTS idx_post_tags_tag ON public.post_tags(tag);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);

-- Create product catalog table for brands
CREATE TABLE IF NOT EXISTS public.brand_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10, 2),
  currency TEXT DEFAULT 'USD',
  image_url TEXT,
  category TEXT,
  sku TEXT,
  stock_status TEXT DEFAULT 'in_stock' CHECK (stock_status IN ('in_stock', 'out_of_stock', 'discontinued')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on brand_products
ALTER TABLE public.brand_products ENABLE ROW LEVEL SECURITY;

-- Create policies for brand_products
CREATE POLICY "Products are viewable by everyone"
  ON public.brand_products
  FOR SELECT
  USING (is_active = true);

CREATE POLICY "Brands can insert their own products"
  ON public.brand_products
  FOR INSERT
  WITH CHECK (
    auth.uid() = (SELECT user_id FROM public.profiles WHERE id = brand_id)
    AND (SELECT user_type FROM public.profiles WHERE id = brand_id) = 'brand'
  );

CREATE POLICY "Brands can update their own products"
  ON public.brand_products
  FOR UPDATE
  USING (
    auth.uid() = (SELECT user_id FROM public.profiles WHERE id = brand_id)
  );

CREATE POLICY "Brands can delete their own products"
  ON public.brand_products
  FOR DELETE
  USING (
    auth.uid() = (SELECT user_id FROM public.profiles WHERE id = brand_id)
  );

CREATE POLICY "Admins can view all products"
  ON public.brand_products
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Create index for brand_products
CREATE INDEX IF NOT EXISTS idx_brand_products_brand_id ON public.brand_products(brand_id);
CREATE INDEX IF NOT EXISTS idx_brand_products_category ON public.brand_products(category);

-- Create trigger for updated_at
CREATE TRIGGER update_brand_products_updated_at
  BEFORE UPDATE ON public.brand_products
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();