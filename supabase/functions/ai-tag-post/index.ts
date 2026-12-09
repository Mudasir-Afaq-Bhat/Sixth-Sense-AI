import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// AI provider configuration (any OpenAI-compatible chat-completions API).
// AI_API_KEY and AI_MODEL are required; AI_API_URL defaults to the OpenAI endpoint.
// This function sends text only (caption, category, product details).
const AI_API_URL = Deno.env.get('AI_API_URL') ?? 'https://api.openai.com/v1/chat/completions';
const aiModel = Deno.env.get('AI_MODEL');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { postId } = await req.json();
    
    if (!postId) {
      throw new Error('postId is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const aiApiKey = Deno.env.get('AI_API_KEY');
    if (!aiApiKey) throw new Error('AI_API_KEY not configured');
    if (!aiModel) throw new Error('AI_MODEL not configured');
    
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch the post details
    const { data: post, error: postError } = await supabase
      .from('posts')
      .select('id, content, image_url, video_url, product_name, product_price, category')
      .eq('id', postId)
      .single();

    if (postError || !post) {
      console.error('Error fetching post:', postError);
      throw new Error('Post not found');
    }

    console.log('Processing post:', post.id);

    // Build AI prompt based on available data
    const promptParts = [`Analyze this fashion/style post and generate relevant tags.

Post Details:
- Category: ${post.category}
- Content: ${post.content}
${post.product_name ? `- Product: ${post.product_name}` : ''}
${post.product_price ? `- Price: $${post.product_price}` : ''}

Generate tags in these categories:
1. Style tags (e.g., minimalist, bohemian, streetwear, vintage, formal, casual)
2. Color tags (e.g., monochrome, earth-tones, bright-colors, pastels, neutrals)
3. Brand tags (if identifiable from product name or content)
4. Emotion tags (e.g., confident, relaxed, bold, romantic, edgy, playful)
5. Activity tags (e.g., work, casual, party, workout, travel, everyday)
6. Season tags (e.g., spring, summer, fall, winter, all-season)

Return ONLY valid JSON in this exact format:
{
  "tags": [
    { "tag": "minimalist", "type": "style", "confidence": 0.9 },
    { "tag": "monochrome", "type": "color", "confidence": 0.85 }
  ]
}

Important rules:
- Return 5-15 tags total
- Confidence scores between 0.5 and 1.0
- Use lowercase for all tags
- Be specific and relevant
- Only include tags you're confident about`];

    // Call the configured OpenAI-compatible AI endpoint
    const aiResponse = await fetch(AI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${aiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [
          {
            role: 'system',
            content: 'You are a fashion and style expert AI that generates accurate tags for social media posts. Always respond with valid JSON only.'
          },
          {
            role: 'user',
            content: promptParts.join('\n')
          }
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices?.[0]?.message?.content;
    
    if (!aiContent) {
      throw new Error('No content in AI response');
    }

    console.log('AI Response:', aiContent);

    // Parse AI response
    let tagsData;
    try {
      // Extract JSON from potential markdown code blocks
      const jsonMatch = aiContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        tagsData = JSON.parse(jsonMatch[0]);
      } else {
        tagsData = JSON.parse(aiContent);
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiContent);
      throw new Error('Failed to parse AI response as JSON');
    }

    if (!tagsData.tags || !Array.isArray(tagsData.tags)) {
      throw new Error('Invalid tags format in AI response');
    }

    // Insert tags into database using service role to bypass RLS
    const tagInserts = tagsData.tags.map((t: any) => ({
      post_id: post.id,
      tag: t.tag.toLowerCase(),
      tag_type: t.type,
      confidence: Math.min(1, Math.max(0.5, t.confidence)),
    }));

    const { error: insertError } = await supabase
      .from('post_tags')
      .insert(tagInserts);

    if (insertError) {
      console.error('Error inserting tags:', insertError);
      throw insertError;
    }

    console.log(`Successfully generated ${tagInserts.length} tags for post ${post.id}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        tagsCount: tagInserts.length,
        tags: tagInserts 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error in ai-tag-post function:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});