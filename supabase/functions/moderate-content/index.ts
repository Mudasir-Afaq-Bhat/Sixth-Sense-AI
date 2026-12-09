import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// AI provider configuration (any OpenAI-compatible chat-completions API).
// AI_API_KEY and AI_MODEL are required; AI_API_URL defaults to the OpenAI endpoint.
// Choose a vision-capable model — this function sends images.
const AI_API_URL = Deno.env.get('AI_API_URL') ?? 'https://api.openai.com/v1/chat/completions';
const aiModel = Deno.env.get('AI_MODEL');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageUrl, imageBase64 } = await req.json();
    const AI_API_KEY = Deno.env.get('AI_API_KEY');

    if (!AI_API_KEY) {
      throw new Error('AI_API_KEY not configured');
    }
    if (!aiModel) {
      throw new Error('AI_MODEL not configured');
    }

    console.log('Starting content moderation check');

    // Prepare image content for AI
    let imageContent;
    if (imageBase64) {
      imageContent = {
        type: "image_url",
        image_url: {
          url: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`
        }
      };
    } else if (imageUrl) {
      imageContent = {
        type: "image_url",
        image_url: { url: imageUrl }
      };
    } else {
      throw new Error('No image provided');
    }

    const response = await fetch(AI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${AI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [
          {
            role: 'system',
            content: `You are a content moderation AI. Analyze images for inappropriate content.
            
Check for:
- NSFW/sexual content
- Violence or gore
- Hate symbols or extremist content
- Visible profanity or offensive text overlays
- Drug-related content
- Dangerous activities

Return ONLY a JSON object with this exact structure:
{
  "safe": true/false,
  "reason": "brief explanation if unsafe",
  "confidence": 0.0-1.0,
  "flagForReview": true/false (true if borderline/uncertain)
}

Be strict but fair. Flag borderline cases for human review.`
          },
          {
            role: 'user',
            content: [
              {
                type: "text",
                text: "Analyze this image for inappropriate content. Return only the JSON response."
              },
              imageContent
            ]
          }
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: 'rate_limit',
          message: 'AI moderation rate limit exceeded. Please try again later.'
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;

    console.log('AI moderation response:', aiResponse);

    // Parse AI response
    let result;
    try {
      // Remove markdown code blocks if present
      const cleanedResponse = aiResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      result = JSON.parse(cleanedResponse);
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiResponse);
      // Default to safe if we can't parse (better than blocking valid content)
      result = {
        safe: true,
        reason: 'Unable to analyze content',
        confidence: 0.5,
        flagForReview: true
      };
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in moderate-content function:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Content moderation failed',
      safe: true, // Default to allowing content on error
      flagForReview: true
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
