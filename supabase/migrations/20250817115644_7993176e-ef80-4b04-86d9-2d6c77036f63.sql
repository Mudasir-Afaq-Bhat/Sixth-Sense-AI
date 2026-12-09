-- Add more sample posts with better clustering and closer positioning
DO $$
DECLARE
    sample_user_id UUID;
    categories TEXT[] := ARRAY['streetwear', 'beauty', 'accessories', 'casual', 'discovery'];
    category_name TEXT;
    i INTEGER;
    j INTEGER;
    base_x REAL;
    base_y REAL;
    cluster_x REAL;
    cluster_y REAL;
    sample_contents TEXT[] := ARRAY[
        'Just discovered this amazing piece! The quality is incredible 😍',
        'Perfect for the season. Loving the color and fit!',
        'Found my new favorite! Highly recommend checking this out.',
        'The details on this are just *chef''s kiss* 👌',
        'Been searching for something like this forever. Finally found it!',
        'Such good value for the price. Quality exceeded expectations.',
        'Obsessed with this new find! Already planning my next purchase.',
        'The craftsmanship is outstanding. Worth every penny.',
        'This has become my go-to. Can''t imagine my routine without it.',
        'Minimalist design meets maximum impact. Love it!',
        'Sustainable and stylish - everything I was looking for.',
        'The fit is perfect! Sizing was exactly as expected.',
        'Premium quality that you can feel immediately.',
        'Classic design that never goes out of style.',
        'Innovative features that actually make a difference.',
        'Luxurious feel without the luxury price tag.',
        'Versatile piece that works for any occasion.',
        'Outstanding customer service and fast shipping too!',
        'The attention to detail is remarkable.',
        'Exactly what I needed to complete my collection.'
    ];
    product_names TEXT[] := ARRAY[
        'Essential Daily Hoodie',
        'Minimalist Wallet',
        'Urban Backpack Pro',
        'Classic Denim Jacket',
        'Comfort Sneakers',
        'Wireless Earbuds',
        'Smart Watch',
        'Leather Boots',
        'Silk Scarf',
        'Sunglasses',
        'Crossbody Bag',
        'Wool Sweater',
        'Phone Case',
        'Jewelry Set',
        'Running Shoes',
        'Winter Coat',
        'Baseball Cap',
        'Dress Shirt',
        'Yoga Mat',
        'Water Bottle'
    ];
    image_urls TEXT[] := ARRAY[
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1586297135537-94bc9ba060aa?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=400&h=400&fit=crop'
    ];
BEGIN
    -- Get existing user ID or create sample user
    SELECT user_id INTO sample_user_id FROM profiles LIMIT 1;
    
    IF sample_user_id IS NULL THEN
        INSERT INTO profiles (user_id, username, display_name, user_type)
        VALUES (gen_random_uuid(), 'sample_user', 'Sample User', 'customer')
        RETURNING user_id INTO sample_user_id;
    END IF;
    
    -- Add posts for each category with better clustering
    FOREACH category_name IN ARRAY categories LOOP
        -- Set base position for each cluster (closer together)
        CASE category_name
            WHEN 'streetwear' THEN
                base_x := 0;
                base_y := -300; -- North cluster, closer to center
            WHEN 'beauty' THEN
                base_x := 300; -- East cluster, closer to center
                base_y := 0;
            WHEN 'accessories' THEN
                base_x := 0;
                base_y := 300; -- South cluster, closer to center
            WHEN 'casual' THEN
                base_x := -300; -- West cluster, closer to center
                base_y := 0;
            ELSE
                base_x := 0; -- Discovery cluster at center
                base_y := 0;
        END CASE;
        
        -- Add 6-8 posts per category in small clusters
        FOR i IN 1..7 LOOP
            -- Create small clusters within each category
            cluster_x := base_x + (random() - 0.5) * 400; -- Smaller spread
            cluster_y := base_y + (random() - 0.5) * 400; -- Smaller spread
            
            INSERT INTO posts (
                author_id,
                content,
                category,
                product_name,
                product_price,
                image_url,
                position_x,
                position_y
            ) VALUES (
                sample_user_id,
                sample_contents[((i-1) % array_length(sample_contents, 1)) + 1],
                category_name,
                CASE category_name
                    WHEN 'streetwear' THEN 'Street ' || product_names[((i-1) % array_length(product_names, 1)) + 1]
                    WHEN 'beauty' THEN 'Beauty ' || product_names[((i-1) % array_length(product_names, 1)) + 1]
                    WHEN 'accessories' THEN 'Accessory ' || product_names[((i-1) % array_length(product_names, 1)) + 1]
                    WHEN 'casual' THEN 'Casual ' || product_names[((i-1) % array_length(product_names, 1)) + 1]
                    ELSE 'Discover ' || product_names[((i-1) % array_length(product_names, 1)) + 1]
                END,
                (random() * 150 + 25)::numeric(10,2), -- Prices between $25-175
                image_urls[((i-1) % array_length(image_urls, 1)) + 1],
                cluster_x,
                cluster_y
            );
        END LOOP;
    END LOOP;
    
    -- Add some extra discovery posts scattered around center
    FOR i IN 1..5 LOOP
        INSERT INTO posts (
            author_id,
            content,
            category,
            product_name,
            product_price,
            image_url,
            position_x,
            position_y
        ) VALUES (
            sample_user_id,
            'Trending now! ' || sample_contents[((i-1) % array_length(sample_contents, 1)) + 1],
            'discovery',
            'Trending ' || product_names[((i-1) % array_length(product_names, 1)) + 1],
            (random() * 200 + 50)::numeric(10,2),
            image_urls[((i-1) % array_length(image_urls, 1)) + 1],
            (random() - 0.5) * 200, -- Very close to center
            (random() - 0.5) * 200
        );
    END LOOP;
END $$;