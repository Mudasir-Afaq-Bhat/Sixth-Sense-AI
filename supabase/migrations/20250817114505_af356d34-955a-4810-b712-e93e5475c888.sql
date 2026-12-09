-- Fix security warnings by setting search path for functions
CREATE OR REPLACE FUNCTION assign_cluster_positions()
RETURNS void 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

-- Fix the trigger function as well
CREATE OR REPLACE FUNCTION assign_new_post_position()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;