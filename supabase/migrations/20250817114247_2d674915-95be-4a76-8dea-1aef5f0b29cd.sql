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

-- Run the function to assign positions to existing posts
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