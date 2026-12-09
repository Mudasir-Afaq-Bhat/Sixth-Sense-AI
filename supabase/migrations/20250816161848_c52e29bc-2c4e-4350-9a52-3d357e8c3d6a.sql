-- Create enum for user types
CREATE TYPE user_type AS ENUM ('customer', 'brand');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  user_type user_type NOT NULL,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  website TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create posts table
CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  video_url TEXT,
  product_name TEXT,
  product_price DECIMAL(10,2),
  category TEXT NOT NULL,
  position_x REAL NOT NULL,
  position_y REAL NOT NULL,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create likes table
CREATE TABLE public.likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(user_id, post_id)
);

-- Create comments table
CREATE TABLE public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create follows table
CREATE TABLE public.follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(follower_id, following_id)
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for posts
CREATE POLICY "Posts are viewable by everyone" ON public.posts FOR SELECT USING (true);
CREATE POLICY "Users can insert their own posts" ON public.posts FOR INSERT WITH CHECK (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = author_id));
CREATE POLICY "Users can update their own posts" ON public.posts FOR UPDATE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = author_id));
CREATE POLICY "Users can delete their own posts" ON public.posts FOR DELETE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = author_id));

-- RLS Policies for likes
CREATE POLICY "Likes are viewable by everyone" ON public.likes FOR SELECT USING (true);
CREATE POLICY "Users can insert their own likes" ON public.likes FOR INSERT WITH CHECK (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));
CREATE POLICY "Users can delete their own likes" ON public.likes FOR DELETE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));

-- RLS Policies for comments
CREATE POLICY "Comments are viewable by everyone" ON public.comments FOR SELECT USING (true);
CREATE POLICY "Users can insert their own comments" ON public.comments FOR INSERT WITH CHECK (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));
CREATE POLICY "Users can update their own comments" ON public.comments FOR UPDATE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));
CREATE POLICY "Users can delete their own comments" ON public.comments FOR DELETE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));

-- RLS Policies for follows
CREATE POLICY "Follows are viewable by everyone" ON public.follows FOR SELECT USING (true);
CREATE POLICY "Users can insert their own follows" ON public.follows FOR INSERT WITH CHECK (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = follower_id));
CREATE POLICY "Users can delete their own follows" ON public.follows FOR DELETE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = follower_id));

-- Functions to update counters
CREATE OR REPLACE FUNCTION update_post_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_post_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER likes_count_trigger
  AFTER INSERT OR DELETE ON public.likes
  FOR EACH ROW EXECUTE FUNCTION update_post_likes_count();

CREATE TRIGGER comments_count_trigger
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION update_post_comments_count();

-- Function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, user_type, username, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'user_type', 'customer')::user_type,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert sample data
INSERT INTO public.profiles (user_id, user_type, username, display_name, bio, avatar_url) VALUES
  ('11111111-1111-1111-1111-111111111111', 'brand', 'nike', 'Nike', 'Just Do It', 'https://logo.clearbit.com/nike.com'),
  ('22222222-2222-2222-2222-222222222222', 'brand', 'adidas', 'Adidas', 'Impossible is Nothing', 'https://logo.clearbit.com/adidas.com'),
  ('33333333-3333-3333-3333-333333333333', 'customer', 'alex_style', 'Alex Rodriguez', 'Fashion enthusiast & sneakerhead', null),
  ('44444444-4444-4444-4444-444444444444', 'customer', 'sarah_fashion', 'Sarah Chen', 'Beauty & lifestyle blogger', null);

-- Insert sample posts with varied positioning for infinite exploration
INSERT INTO public.posts (author_id, content, image_url, product_name, product_price, category, position_x, position_y) VALUES
  -- North (Streetwear)
  ((SELECT id FROM public.profiles WHERE username = 'nike'), 'New Air Jordan collection drops tomorrow! 🔥', '/src/assets/product-sneakers.jpg', 'Air Jordan 1 High', 180.00, 'streetwear', 0, 500),
  ((SELECT id FROM public.profiles WHERE username = 'nike'), 'Street style meets performance', '/src/assets/product-sneakers.jpg', 'Air Force 1', 110.00, 'streetwear', 200, 600),
  ((SELECT id FROM public.profiles WHERE username = 'adidas'), 'Ultimate streetwear vibes', '/src/assets/product-sneakers.jpg', 'Yeezy Boost', 220.00, 'streetwear', -150, 450),
  -- West (Casual)
  ((SELECT id FROM public.profiles WHERE username = 'nike'), 'Comfort meets style in our new casual line', '/src/assets/product-sneakers.jpg', 'React Element', 130.00, 'casual', -400, 0),
  ((SELECT id FROM public.profiles WHERE username = 'adidas'), 'Perfect for everyday wear', '/src/assets/product-sneakers.jpg', 'Stan Smith', 80.00, 'casual', -350, -100),
  ((SELECT id FROM public.profiles WHERE username = 'alex_style'), 'My go-to casual look', '/src/assets/product-sneakers.jpg', 'Classic Sneakers', 90.00, 'casual', -500, 50),
  -- East (Beauty/Skincare)
  ((SELECT id FROM public.profiles WHERE username = 'sarah_fashion'), 'Glowing skin essentials ✨', '/src/assets/hero-image.jpg', 'Vitamin C Serum', 45.00, 'beauty', 400, 0),
  ((SELECT id FROM public.profiles WHERE username = 'sarah_fashion'), 'My morning skincare routine', '/src/assets/hero-image.jpg', 'Hydrating Moisturizer', 35.00, 'beauty', 450, 100),
  ((SELECT id FROM public.profiles WHERE username = 'sarah_fashion'), 'Natural glow makeup look', '/src/assets/hero-image.jpg', 'BB Cream', 28.00, 'beauty', 500, -50),
  -- South (Accessories)
  ((SELECT id FROM public.profiles WHERE username = 'alex_style'), 'Statement accessories make the outfit', '/src/assets/hero-image.jpg', 'Designer Watch', 350.00, 'accessories', 0, -400),
  ((SELECT id FROM public.profiles WHERE username = 'nike'), 'Complete your look with our accessories', '/src/assets/hero-image.jpg', 'Sports Cap', 25.00, 'accessories', 100, -500),
  ((SELECT id FROM public.profiles WHERE username = 'adidas'), 'Essential bag for every adventure', '/src/assets/hero-image.jpg', 'Backpack', 65.00, 'accessories', -100, -450),
  -- More scattered posts for exploration
  ((SELECT id FROM public.profiles WHERE username = 'nike'), 'Tech meets fashion', '/src/assets/product-sneakers.jpg', 'Smart Sneakers', 200.00, 'streetwear', 300, 300),
  ((SELECT id FROM public.profiles WHERE username = 'sarah_fashion'), 'Summer beauty essentials', '/src/assets/hero-image.jpg', 'Sunscreen SPF 50', 22.00, 'beauty', 350, -200),
  ((SELECT id FROM public.profiles WHERE username = 'alex_style'), 'Vintage finds', '/src/assets/hero-image.jpg', 'Vintage Jacket', 120.00, 'casual', -300, 200);

-- Add some likes and comments for realistic engagement
INSERT INTO public.likes (user_id, post_id) VALUES
  ((SELECT id FROM public.profiles WHERE username = 'alex_style'), (SELECT id FROM public.posts WHERE product_name = 'Air Jordan 1 High')),
  ((SELECT id FROM public.profiles WHERE username = 'sarah_fashion'), (SELECT id FROM public.posts WHERE product_name = 'Air Jordan 1 High')),
  ((SELECT id FROM public.profiles WHERE username = 'sarah_fashion'), (SELECT id FROM public.posts WHERE product_name = 'Vitamin C Serum'));

INSERT INTO public.comments (user_id, post_id, content) VALUES
  ((SELECT id FROM public.profiles WHERE username = 'alex_style'), (SELECT id FROM public.posts WHERE product_name = 'Air Jordan 1 High'), 'These look amazing! Definitely copping 🔥'),
  ((SELECT id FROM public.profiles WHERE username = 'sarah_fashion'), (SELECT id FROM public.posts WHERE product_name = 'Vitamin C Serum'), 'This serum changed my skin game!');

-- Update timestamp function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();