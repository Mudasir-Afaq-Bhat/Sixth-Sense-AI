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
    const { batchSize = 10 } = await req.json?.() ?? {};

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const aiApiKey = Deno.env.get('AI_API_KEY');
    if (!aiApiKey) throw new Error('AI_API_KEY not configured');
    if (!aiModel) throw new Error('AI_MODEL not configured');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    console.log(`[batch-ai-tag-posts] Starting batch. batchSize=${batchSize}`);

    // 1) Load all post ids and all post_ids that already have tags
    const [{ data: allPosts, error: postsErr }, { data: taggedRows, error: tagsErr }] = await Promise.all([
      supabase.from('posts').select('id').order('created_at', { ascending: true }),
      supabase.from('post_tags').select('post_id')
    ]);

    console.log(`[batch-ai-tag-posts] Fetched ${allPosts?.length || 0} total posts`);
    console.log(`[batch-ai-tag-posts] Fetched ${taggedRows?.length || 0} tagged post references`);

    if (postsErr) {
      console.error('[batch-ai-tag-posts] Error fetching posts:', postsErr);
      throw postsErr;
    }
    if (tagsErr) {
      console.error('[batch-ai-tag-posts] Error fetching tags:', tagsErr);
      throw tagsErr;
    }

    const taggedSet = new Set<string>((taggedRows || []).map((r: any) => String(r.post_id)));
    const untaggedIds = (allPosts || [])
      .map((p: any) => String(p.id))
      .filter((id: string) => !taggedSet.has(id));

    console.log(`[batch-ai-tag-posts] Found ${untaggedIds.length} untagged posts total.`);
    console.log(`[batch-ai-tag-posts] First 5 untagged IDs:`, untaggedIds.slice(0, 5));

    if (untaggedIds.length === 0) {
      return new Response(
        JSON.stringify({ success: true, processed: 0, successful: 0, failed: 0, remaining: 0, errors: [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    // 2) Take the first N untagged and process
    const toProcess = untaggedIds.slice(0, Math.max(1, Math.min(untaggedIds.length, batchSize)));
    console.log(`[batch-ai-tag-posts] Processing ${toProcess.length} posts in this batch.`);

    let successful = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const postId of toProcess) {
      try {
        console.log(`[batch-ai-tag-posts] Tagging post ${postId}`);

        // 1) Load post details
        const { data: post, error: postError } = await supabase
          .from('posts')
          .select('id, content, image_url, video_url, product_name, product_price, category')
          .eq('id', postId)
          .maybeSingle();

        if (postError || !post) {
          failed++;
          const msg = postError?.message || 'Post not found';
          console.error(`[batch-ai-tag-posts] Error fetching post ${postId}:`, msg);
          errors.push(`Post ${postId}: ${msg}`);
          continue;
        }

        // 2) Build prompt
        const prompt = `Analyze this fashion/style post and generate relevant tags.\n\n` +
          `Post Details:\n` +
          `- Category: ${post.category}\n` +
          `- Content: ${post.content}\n` +
          `${post.product_name ? `- Product: ${post.product_name}\n` : ''}` +
          `${post.product_price ? `- Price: $${post.product_price}\n` : ''}` +
          `\nGenerate tags in these categories:\n` +
          `1. Style tags (e.g., minimalist, bohemian, streetwear, vintage, formal, casual)\n` +
          `2. Color tags (e.g., monochrome, earth-tones, bright-colors, pastels, neutrals)\n` +
          `3. Brand tags (if identifiable from product name or content)\n` +
          `4. Emotion tags (e.g., confident, relaxed, bold, romantic, edgy, playful)\n` +
          `5. Activity tags (e.g., work, casual, party, workout, travel, everyday)\n` +
          `6. Season tags (e.g., spring, summer, fall, winter, all-season)\n\n` +
          `Return ONLY valid JSON in this exact format:\n` +
          `{"tags": [{"tag": "minimalist", "type": "style", "confidence": 0.9}]}\n` +
          `\nImportant rules:\n` +
          `- Return 5-15 tags total\n` +
          `- Confidence scores between 0.5 and 1.0\n` +
          `- Use lowercase for all tags\n` +
          `- Be specific and relevant`;

        // 3) Call the configured OpenAI-compatible AI endpoint
        const aiResp = await fetch(AI_API_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${aiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: aiModel,
            messages: [
              { role: 'system', content: 'You are a fashion/style expert AI. Always return valid JSON only.' },
              { role: 'user', content: prompt },
            ],
            // keeping defaults reasonable; gateway accepts these
            temperature: 0.7,
            max_tokens: 500,
          }),
        });

        if (!aiResp.ok) {
          failed++;
          const t = await aiResp.text();
          console.error(`[batch-ai-tag-posts] AI API error for ${postId}:`, aiResp.status, t);
          errors.push(`Post ${postId}: AI API error ${aiResp.status}`);
          continue;
        }

        const aiJson = await aiResp.json();
        const content = aiJson.choices?.[0]?.message?.content as string | undefined;
        if (!content) {
          failed++;
          errors.push(`Post ${postId}: empty AI response`);
          continue;
        }

        // 4) Parse tags JSON (handle markdown code blocks)
        let parsed: any;
        try {
          const match = content.match(/\{[\s\S]*\}/);
          parsed = match ? JSON.parse(match[0]) : JSON.parse(content);
        } catch (err) {
          failed++;
          console.error(`[batch-ai-tag-posts] JSON parse failed for ${postId}:`, content);
          errors.push(`Post ${postId}: invalid AI JSON`);
          continue;
        }

        const tags = Array.isArray(parsed?.tags) ? parsed.tags : [];
        if (tags.length === 0) {
          failed++;
          errors.push(`Post ${postId}: no tags returned`);
          continue;
        }

        // 5) Insert tags
        const rows = tags.map((t: any) => ({
          post_id: post.id,
          tag: String(t.tag || '').toLowerCase(),
          tag_type: t.type,
          confidence: Math.min(1, Math.max(0.5, Number(t.confidence) || 0.7)),
        }));

        const { error: insertErr } = await supabase.from('post_tags').insert(rows);
        if (insertErr) {
          failed++;
          console.error(`[batch-ai-tag-posts] Insert error for ${postId}:`, insertErr);
          errors.push(`Post ${postId}: insert failed`);
          continue;
        }

        successful++;
        console.log(`[batch-ai-tag-posts] Success for ${postId}: ${rows.length} tags`);

        // Small delay to respect rate limits
        await new Promise((r) => setTimeout(r, 500));
      } catch (e) {
        failed++;
        const msg = e instanceof Error ? e.message : 'Unknown error';
        console.error(`[batch-ai-tag-posts] Exception for ${postId}:`, msg);
        errors.push(`Post ${postId}: ${msg}`);
      }
    }

    // 3) Recompute remaining (simple, consistent)
    const { data: taggedAfter } = await supabase.from('post_tags').select('post_id');
    const afterSet = new Set<string>((taggedAfter || []).map((r: any) => r.post_id));
    const remaining = (allPosts || []).filter((p: any) => !afterSet.has(p.id)).length;

    console.log(`[batch-ai-tag-posts] Batch done. successful=${successful}, failed=${failed}, remaining=${remaining}`);

    return new Response(
      JSON.stringify({
        success: true,
        processed: toProcess.length,
        successful,
        failed,
        remaining,
        errors
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    console.error('[batch-ai-tag-posts] Fatal error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
