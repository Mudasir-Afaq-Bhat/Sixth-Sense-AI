-- Create 50 additional test posts with diverse content and categories
INSERT INTO posts (author_id, content, image_url, product_name, product_price, category, position_x, position_y, likes_count, comments_count) VALUES
-- Discovery posts
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'This is everything I''ve been looking for! Perfect quality and style 🔥', 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=400&h=400&fit=crop', 'Discovery Premium Headphones', 289.99, 'discovery', -45.2, 67.8, 12, 3),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Incredible find! The comfort level is off the charts', 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400&h=400&fit=crop', 'Discovery Comfort Shoes', 159.90, 'discovery', 89.4, -23.1, 8, 2),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Game changer! This has transformed my daily routine completely', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&h=400&fit=crop', 'Discovery Smart Bottle', 45.50, 'discovery', 156.7, 112.3, 15, 7),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Worth every penny! The design is absolutely stunning', 'https://images.unsplash.com/photo-1613040809024-b4ef7ba99bc3?w=400&h=400&fit=crop', 'Discovery Minimalist Lamp', 199.00, 'discovery', -78.9, -145.6, 6, 1),

-- Streetwear posts
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Street vibes on point! This piece hits different 🔥', 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&h=400&fit=crop', 'Street Urban Cargo Pants', 125.99, 'streetwear', -234.5, -389.2, 22, 5),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Clean fit! Perfect for that effortless street style', 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop', 'Street Oversized Tee', 35.00, 'streetwear', 145.8, -456.7, 18, 4),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'This cap completes any outfit! Must-have accessory', 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=400&h=400&fit=crop', 'Street Logo Cap', 42.50, 'streetwear', -156.2, -298.4, 11, 3),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Bold statement piece! Love the unique graphics', 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=400&h=400&fit=crop', 'Street Graphic Hoodie', 89.99, 'streetwear', 67.3, -512.8, 25, 8),

-- Beauty posts
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Glowing skin goals! This serum is pure magic ✨', 'https://images.unsplash.com/photo-1570194065650-d99fb4bedf0a?w=400&h=400&fit=crop', 'Beauty Radiance Serum', 68.00, 'beauty', 298.4, 123.7, 31, 12),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Perfect shade match! This foundation is incredible', 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop', 'Beauty Flawless Foundation', 45.90, 'beauty', 412.6, -89.2, 19, 6),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Long-lasting and vibrant! Best lipstick I''ve tried', 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=400&h=400&fit=crop', 'Beauty Matte Lipstick', 24.99, 'beauty', 345.1, 67.5, 14, 4),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Spa day at home! This mask leaves skin so soft', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400&h=400&fit=crop', 'Beauty Hydrating Mask', 32.50, 'beauty', 267.8, -156.3, 23, 9),

-- Casual posts
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Perfect for weekend vibes! So comfortable and stylish', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop', 'Casual Denim Jeans', 79.99, 'casual', -456.7, 89.4, 16, 5),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Cozy and chic! This sweater is perfect for any occasion', 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=400&h=400&fit=crop', 'Casual Knit Sweater', 65.00, 'casual', -389.2, -67.8, 12, 3),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Effortless elegance! Love how versatile this dress is', 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&h=400&fit=crop', 'Casual Summer Dress', 89.90, 'casual', -298.4, 145.6, 20, 7),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Classic and timeless! Goes with everything in my wardrobe', 'https://images.unsplash.com/photo-1603252109303-2751441dd157?w=400&h=400&fit=crop', 'Casual White Shirt', 49.99, 'casual', -512.8, -23.4, 9, 2),

-- Accessories posts
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Statement piece alert! This necklace elevates any look', 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400&h=400&fit=crop', 'Accessories Gold Necklace', 149.99, 'accessories', 123.7, 567.9, 27, 11),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Functional and fashionable! Perfect everyday bag', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop', 'Accessories Leather Bag', 199.50, 'accessories', -89.2, 445.3, 18, 6),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Timeless elegance! This watch is pure sophistication', 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400&h=400&fit=crop', 'Accessories Classic Watch', 299.00, 'accessories', 234.5, 389.7, 21, 8),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Perfect finishing touch! These earrings are gorgeous', 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=400&h=400&fit=crop', 'Accessories Pearl Earrings', 85.99, 'accessories', -167.4, 298.6, 13, 4),

-- Tech & Gadgets
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Future is here! This gadget changed everything for me', 'https://images.unsplash.com/photo-1593642532842-98d0fd5ebc1a?w=400&h=400&fit=crop', 'Discovery Smart Ring', 199.99, 'discovery', 89.7, -234.1, 16, 5),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Crystal clear audio! Best investment for music lovers', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=400&h=400&fit=crop', 'Discovery Wireless Speaker', 159.90, 'discovery', -123.4, 456.8, 24, 9),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Power packed performance! This tablet is incredible', 'https://images.unsplash.com/photo-1561154464-82e9adf32764?w=400&h=400&fit=crop', 'Discovery Pro Tablet', 649.00, 'discovery', 345.2, -78.9, 19, 7),

-- Home & Lifestyle
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Home aesthetic on point! This candle smells amazing', 'https://images.unsplash.com/photo-1602874801006-80c609ee8174?w=400&h=400&fit=crop', 'Discovery Luxury Candle', 29.99, 'discovery', -278.6, 167.3, 11, 3),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Plant parent goals! This pot is absolutely perfect', 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=400&h=400&fit=crop', 'Discovery Ceramic Planter', 45.50, 'discovery', 156.8, 289.4, 8, 2),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Cozy vibes activated! This throw blanket is so soft', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=400&fit=crop', 'Discovery Wool Throw', 89.99, 'discovery', -345.7, -123.5, 15, 6),

-- Fashion Forward
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Fashion week ready! This jacket is pure art', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400&h=400&fit=crop', 'Street Designer Jacket', 299.99, 'streetwear', 234.8, -445.2, 33, 14),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Runway worthy! These boots make such a statement', 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400&h=400&fit=crop', 'Street Combat Boots', 189.50, 'streetwear', -456.3, -267.9, 28, 10),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Haute couture vibes! This skirt is absolutely divine', 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=400&h=400&fit=crop', 'Casual Pleated Skirt', 125.00, 'casual', -378.4, 234.7, 17, 5),

-- Fitness & Active
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Workout motivation! These leggings are game-changing', 'https://images.unsplash.com/photo-1506629905720-cf2d5d028cc5?w=400&h=400&fit=crop', 'Discovery Active Leggings', 69.99, 'discovery', 445.6, -189.3, 21, 8),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Performance meets style! Perfect for any workout', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop', 'Discovery Sports Bra', 45.00, 'discovery', 298.7, 123.4, 14, 4),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Comfort level: maximum! Best running shoes ever', 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=400&h=400&fit=crop', 'Discovery Running Shoes', 149.99, 'discovery', -234.8, -345.1, 26, 11),

-- Wellness & Self-Care
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Self-care Sunday essential! This oil is pure luxury', 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=400&h=400&fit=crop', 'Beauty Aromatherapy Oil', 38.99, 'beauty', 389.5, 67.2, 19, 7),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Zen mode activated! This diffuser creates perfect ambiance', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=400&fit=crop', 'Discovery Essential Oil Diffuser', 79.50, 'discovery', -167.8, 456.3, 12, 3),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Glow up complete! This skincare routine is everything', 'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=400&h=400&fit=crop', 'Beauty Night Cream', 54.99, 'beauty', 278.9, -234.6, 23, 9),

-- Seasonal & Trending
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Trending now! This color is absolutely perfect', 'https://images.unsplash.com/photo-1564859228273-274232fdb516?w=400&h=400&fit=crop', 'Beauty Nail Polish Set', 32.50, 'beauty', 445.2, 189.7, 16, 6),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Summer essential! This hat is both stylish and practical', 'https://images.unsplash.com/photo-1529958030586-3aae4ca485ff?w=400&h=400&fit=crop', 'Casual Sun Hat', 39.99, 'casual', -298.6, 378.4, 13, 4),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Beach vibes! Perfect for those sunny days', 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=400&h=400&fit=crop', 'Casual Sunglasses', 89.90, 'casual', 167.5, -456.8, 18, 5),

-- Unique Finds
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'One of a kind! This vintage piece tells a story', 'https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?w=400&h=400&fit=crop', 'Accessories Vintage Brooch', 125.00, 'accessories', 234.9, 567.2, 9, 2),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Artisan crafted! The attention to detail is incredible', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop', 'Accessories Handmade Scarf', 65.99, 'accessories', -389.7, 145.8, 11, 3),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Limited edition! So glad I snagged this piece', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&h=400&fit=crop', 'Street Limited Hoodie', 199.99, 'streetwear', 156.4, -378.9, 35, 15),

-- Tech Accessories
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Tech meets fashion! This case is both protective and stylish', 'https://images.unsplash.com/photo-1585060544812-6b45742d762f?w=400&h=400&fit=crop', 'Discovery Phone Case', 29.99, 'discovery', 345.8, 234.1, 14, 4),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Portable power! Never worry about battery life again', 'https://images.unsplash.com/photo-1609592181261-7999e95b5bd5?w=400&h=400&fit=crop', 'Discovery Power Bank', 45.50, 'discovery', -278.3, -167.5, 17, 6),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Cable management perfection! Organization made easy', 'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400&h=400&fit=crop', 'Discovery Cable Organizer', 19.99, 'discovery', 456.7, -89.4, 8, 2),

-- Premium Luxury
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Pure luxury! This silk feels like a dream', 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=400&h=400&fit=crop', 'Casual Silk Blouse', 189.99, 'casual', -167.2, 445.6, 22, 8),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Investment piece! This leather jacket is timeless', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400&h=400&fit=crop', 'Casual Leather Jacket', 399.00, 'casual', 234.6, -298.7, 29, 12),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Craftsmanship at its finest! Worth every penny', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop', 'Accessories Designer Bag', 599.99, 'accessories', -345.4, 189.8, 31, 14),

-- Final batch
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Instant mood booster! This fragrance is intoxicating', 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=400&h=400&fit=crop', 'Beauty Signature Perfume', 89.50, 'beauty', 298.4, 345.7, 20, 7),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Confidence in a bottle! This serum works miracles', 'https://images.unsplash.com/photo-1570194065650-d99fb4bedf0a?w=400&h=400&fit=crop', 'Beauty Anti-Aging Serum', 125.99, 'beauty', -234.1, -445.8, 25, 10),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Perfect everyday essential! Can''t live without this', 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop', 'Beauty Daily Moisturizer', 42.00, 'beauty', 456.3, 123.9, 18, 5),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Street style perfection! This outfit is fire 🔥', 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop', 'Street Coordinated Set', 149.99, 'streetwear', 189.5, -234.7, 27, 11),
('d5abdf22-83c4-46b0-8c51-45c07b7ac3b3', 'Comfort meets style! Perfect for any casual day', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop', 'Casual Jogger Set', 79.99, 'casual', -456.8, 67.4, 16, 4);