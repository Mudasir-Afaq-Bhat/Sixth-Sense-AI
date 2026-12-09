-- Insert sample posts to demonstrate the infinite feed
-- First create some test profile entries (we'll create actual users later)
-- For now, let's add some sample posts positioned for the different categories

-- Insert sample posts for different categories and positions
INSERT INTO public.posts (
  author_id, content, image_url, product_name, product_price, 
  category, position_x, position_y
) VALUES 
-- Create a temporary profile for sample data
-- We'll use a placeholder that will be replaced when real users sign up

-- Streetwear posts (North - positive Y)
(
  (SELECT id FROM public.profiles LIMIT 1), -- Will use first profile that gets created
  'Revolutionary streetwear that defines the future of fashion! 🔥',
  '/src/assets/product-sneakers.jpg',
  'Cyber Sneakers',
  299.99,
  'streetwear',
  0, 500
),
(
  (SELECT id FROM public.profiles LIMIT 1),
  'Limited edition drop - only 100 pieces available worldwide!',
  '/src/assets/product-sneakers.jpg', 
  'Future Kicks',
  399.99,
  'streetwear',
  150, 450
),

-- Casual posts (West - negative X) 
(
  (SELECT id FROM public.profiles LIMIT 1),
  'Comfort meets style in our everyday essentials line',
  '/src/assets/product-sneakers.jpg',
  'Daily Comfort',
  89.99,
  'casual',
  -400, 50
),
(
  (SELECT id FROM public.profiles LIMIT 1),
  'Perfect for weekend vibes and coffee runs ☕',
  '/src/assets/product-sneakers.jpg',
  'Weekend Walker',
  129.99,
  'casual', 
  -350, -100
),

-- Beauty posts (East - positive X)
(
  (SELECT id FROM public.profiles LIMIT 1),
  'Glow up with our revolutionary skincare technology ✨',
  '/src/assets/hero-image.jpg',
  'Radiance Serum',
  89.99,
  'beauty',
  400, 0
),
(
  (SELECT id FROM public.profiles LIMIT 1),
  'Natural ingredients for natural beauty - cruelty free!',
  '/src/assets/hero-image.jpg',
  'Organic Face Mask',
  34.99,
  'beauty',
  450, 100
),

-- Accessories posts (South - negative Y)
(
  (SELECT id FROM public.profiles LIMIT 1),
  'Statement pieces that complete your look 💎',
  '/src/assets/ai-assistant.jpg',
  'Luxury Watch',
  899.99,
  'accessories',
  0, -400
),
(
  (SELECT id FROM public.profiles LIMIT 1),
  'Carry your world in style with premium materials',
  '/src/assets/ai-assistant.jpg',
  'Designer Bag',
  249.99,
  'accessories',
  100, -350
)

ON CONFLICT DO NOTHING;