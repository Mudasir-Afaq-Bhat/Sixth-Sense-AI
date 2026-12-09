import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.55.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Post {
  id: string;
  content: string;
  image_url?: string;
  video_url?: string;
  product_name?: string;
  product_price?: number;
  category: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
  position_x: number;
  position_y: number;
  author: {
    id: string;
    username: string;
    display_name: string;
    user_type: string;
    avatar_url?: string;
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { userId, limit = 50, mode = 'for-you' } = await req.json();

    console.log('Fetching personalized feed for user:', userId, 'mode:', mode);

    // Get blocked and muted users to filter them out
    const { data: blockedUsers } = await supabase
      .from('blocked_users')
      .select('blocked_id')
      .eq('blocker_id', userId);

    const { data: mutedUsers } = await supabase
      .from('muted_users')
      .select('muted_id')
      .eq('muter_id', userId);

    const blockedIds = blockedUsers?.map(b => b.blocked_id) || [];
    const mutedIds = mutedUsers?.map(m => m.muted_id) || [];
    const excludedIds = [...new Set([...blockedIds, ...mutedIds])];

    if (mode === 'following') {
      // Following feed - posts from followed users, chronological
      const { data: followedUsers, error: followError } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', userId);

      if (followError) throw followError;

      const followedIds = followedUsers?.map(f => f.following_id) || [];
      // Filter out blocked/muted users from followed list
      const validFollowedIds = followedIds.filter(id => !excludedIds.includes(id));

      if (validFollowedIds.length === 0) {
        return new Response(JSON.stringify({ posts: [] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: posts, error: postsError } = await supabase
        .from('posts')
        .select(`
          *,
          author:profiles!posts_author_id_fkey(id, username, display_name, user_type, avatar_url, bio, website)
        `)
        .in('author_id', validFollowedIds)
        .eq('moderation_status', 'approved')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (postsError) throw postsError;

      return new Response(JSON.stringify({ posts: posts || [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // For You feed - personalized ranking
    
    // 1. Get user preferences
    const { data: preferences, error: prefError } = await supabase
      .from('user_preferences')
      .select('tag, preference_score')
      .eq('user_id', userId);

    if (prefError) throw prefError;

    const userPrefs = new Map(
      preferences?.map(p => [p.tag, p.preference_score]) || []
    );

    console.log('User preferences:', Object.fromEntries(userPrefs));

    // 2. Get posts with tags (exclude blocked/muted users, only show approved)
      let query = supabase
        .from('posts')
        .select(`
          *,
          author:profiles!posts_author_id_fkey(id, username, display_name, user_type, avatar_url, bio, website)
        `)
        .eq('moderation_status', 'approved')
        .order('created_at', { ascending: false })
      .limit(300); // Get more posts to rank

    // Filter out blocked and muted users
    if (excludedIds.length > 0) {
      query = query.not('author_id', 'in', `(${excludedIds.join(',')})`);
    }

    const { data: postsData, error: postsError } = await query;

    if (postsError) throw postsError;

    // 3. Get tags for all posts
    const postIds = postsData?.map(p => p.id) || [];
    const { data: postTags, error: tagsError } = await supabase
      .from('post_tags')
      .select('post_id, tag, confidence')
      .in('post_id', postIds);

    if (tagsError) throw tagsError;

    // Map tags to posts
    const tagsMap = new Map<string, Array<{ tag: string; confidence: number }>>();
    postTags?.forEach(pt => {
      if (!tagsMap.has(pt.post_id)) {
        tagsMap.set(pt.post_id, []);
      }
      tagsMap.get(pt.post_id)!.push({ tag: pt.tag, confidence: pt.confidence });
    });

    // 4. Score and rank posts
    const scoredPosts = postsData?.map(post => {
      const tags = tagsMap.get(post.id) || [];
      
      // Calculate user preference match (0-1)
      let preferenceScore = 0;
      if (tags.length > 0 && userPrefs.size > 0) {
        tags.forEach(({ tag, confidence }) => {
          const userPref = userPrefs.get(tag) || 0;
          preferenceScore += userPref * confidence;
        });
        preferenceScore = Math.min(1, preferenceScore / tags.length);
      } else {
        preferenceScore = 0.3; // Neutral for new users or untagged posts
      }

      // Calculate engagement rate (0-1)
      const totalEngagement = post.likes_count + post.comments_count;
      const engagementRate = Math.min(1, totalEngagement / 100); // Normalize to 100

      // Calculate recency score (0-1)
      const postAge = Date.now() - new Date(post.created_at).getTime();
      const daysSincePost = postAge / (1000 * 60 * 60 * 24);
      const recencyScore = Math.max(0, 1 - (daysSincePost / 7)); // Decay over 7 days

      // Diversity bonus - slightly favor less popular categories
      const diversityBonus = post.likes_count < 10 ? 0.2 : 0;

      // Final score calculation
      const score = (0.4 * preferenceScore) + 
                   (0.3 * engagementRate) + 
                   (0.2 * recencyScore) + 
                   (0.1 * diversityBonus);

      return { ...post, __score: score };
    }) || [];

    // Sort by score and return top posts
    const rankedPosts = scoredPosts
      .sort((a, b) => b.__score - a.__score)
      .slice(0, limit)
      .map(({ __score, ...post }) => post); // Remove score from response

    console.log('Returned', rankedPosts.length, 'personalized posts');

    return new Response(JSON.stringify({ posts: rankedPosts }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in personalized-feed function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
