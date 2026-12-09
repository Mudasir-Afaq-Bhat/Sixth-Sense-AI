-- Update posts table to support infinite feed clustering
-- Add function to generate random positions for existing posts
CREATE OR REPLACE FUNCTION assign_cluster_positions()
RETURNS void AS $$
DECLARE
    post_record RECORD;
    new_x REAL;
    new_y REAL;
BEGIN
    -- Update existing posts with proper positions based on their category
    FOR post_record IN SELECT id, category FROM posts WHERE position_x = 0 AND position_y = 0 LOOP
        CASE post_record.category
            WHEN 'streetwear' THEN
                -- North cluster: negative Y values
                new_x := (random() - 0.5) * 4000; -- -2000 to 2000
                new_y := -500 - (random() * 1500); -- -500 to -2000
            WHEN 'beauty' THEN
                -- East cluster: positive X values
                new_x := 500 + (random() * 1500); -- 500 to 2000
                new_y := (random() - 0.5) * 4000; -- -2000 to 2000
            WHEN 'accessories' THEN
                -- South cluster: positive Y values
                new_x := (random() - 0.5) * 4000; -- -2000 to 2000
                new_y := 500 + (random() * 1500); -- 500 to 2000
            WHEN 'casual' THEN
                -- West cluster: negative X values
                new_x := -500 - (random() * 1500); -- -500 to -2000
                new_y := (random() - 0.5) * 4000; -- -2000 to 2000
            ELSE
                -- Discovery cluster: center area
                new_x := (random() - 0.5) * 800; -- -400 to 400
                new_y := (random() - 0.5) * 800; -- -400 to 400
        END CASE;
        
        UPDATE posts 
        SET position_x = new_x, position_y = new_y
        WHERE id = post_record.id;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Run the function to assign positions
SELECT assign_cluster_positions();

-- Create function to automatically assign positions for new posts
CREATE OR REPLACE FUNCTION assign_new_post_position()
RETURNS TRIGGER AS $$
DECLARE
    new_x REAL;
    new_y REAL;
BEGIN
    -- Only assign position if not already set
    IF NEW.position_x IS NULL OR NEW.position_x = 0 THEN
        CASE NEW.category
            WHEN 'streetwear' THEN
                -- North cluster
                new_x := (random() - 0.5) * 4000;
                new_y := -500 - (random() * 1500);
            WHEN 'beauty' THEN
                -- East cluster
                new_x := 500 + (random() * 1500);
                new_y := (random() - 0.5) * 4000;
            WHEN 'accessories' THEN
                -- South cluster
                new_x := (random() - 0.5) * 4000;
                new_y := 500 + (random() * 1500);
            WHEN 'casual' THEN
                -- West cluster
                new_x := -500 - (random() * 1500);
                new_y := (random() - 0.5) * 4000;
            ELSE
                -- Discovery cluster (center)
                new_x := (random() - 0.5) * 800;
                new_y := (random() - 0.5) * 800;
        END CASE;
        
        NEW.position_x := new_x;
        NEW.position_y := new_y;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new posts
DROP TRIGGER IF EXISTS assign_post_position_trigger ON posts;
CREATE TRIGGER assign_post_position_trigger
    BEFORE INSERT ON posts
    FOR EACH ROW
    EXECUTE FUNCTION assign_new_post_position();

-- Add some sample posts for each category if none exist
DO $$
DECLARE
    sample_user_id UUID;
    categories TEXT[] := ARRAY['streetwear', 'beauty', 'accessories', 'casual'];
    category_name TEXT;
    i INTEGER;
BEGIN
    -- Get a sample user ID (or create one if needed)
    SELECT user_id INTO sample_user_id FROM profiles LIMIT 1;
    
    IF sample_user_id IS NULL THEN
        -- Create a sample profile for seeding
        INSERT INTO profiles (user_id, username, display_name, user_type)
        VALUES (gen_random_uuid(), 'sample_user', 'Sample User', 'customer')
        RETURNING user_id INTO sample_user_id;
    END IF;
    
    -- Add sample posts for each category
    FOREACH category_name IN ARRAY categories LOOP
        -- Check if posts exist for this category
        IF NOT EXISTS (SELECT 1 FROM posts WHERE category = category_name LIMIT 1) THEN
            -- Add 5 sample posts per category
            FOR i IN 1..5 LOOP
                INSERT INTO posts (
                    author_id,
                    content,
                    category,
                    product_name,
                    product_price,
                    image_url
                ) VALUES (
                    sample_user_id,
                    'Sample ' || category_name || ' post #' || i || ' - Discover amazing products in this category!',
                    category_name,
                    CASE category_name
                        WHEN 'streetwear' THEN 'Cool Streetwear Item #' || i
                        WHEN 'beauty' THEN 'Beauty Product #' || i
                        WHEN 'accessories' THEN 'Stylish Accessory #' || i
                        WHEN 'casual' THEN 'Casual Wear #' || i
                    END,
                    (random() * 200 + 10)::numeric(10,2),
                    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop'
                );
            END LOOP;
        END IF;
    END LOOP;
END $$;