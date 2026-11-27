// Supabase Edge Function: ai-assist
// Serverless mirror for Supabase + Vercel deployments when not using the Express server.ts proxy.
import { GoogleGenAI, Type } from 'https://esm.sh/@google/genai@1.0.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const geminiKey = Deno.env.get('GEMINI_API_KEY');
  if (!geminiKey) {
    return new Response(
      JSON.stringify({
        code: 'AI_UNAVAILABLE',
        error: 'AI Assistant is unavailable because GEMINI_API_KEY is not configured.',
      }),
      {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    const body = await req.json();
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    if (question.length < 3) {
      return new Response(JSON.stringify({ error: 'Question must be at least 3 characters.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const context = body?.opportunity ? JSON.stringify(body.opportunity) : 'No listing selected.';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Listing:\n${context}\n\nBackground:\n${body?.userBackground || 'None'}\n\nQuestion:\n${question}`,
      config: {
        systemInstruction:
          'Answer strictly from the provided opportunity listing. Never invent requirements, deadlines, or funding. Explicitly list missing details and never guarantee eligibility.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: { type: Type.STRING },
            summaryPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
            disclaimer: { type: Type.STRING },
          },
          required: ['answer', 'summaryPoints', 'missingInformation', 'disclaimer'],
        },
      },
    });

    return new Response(response.text || '{}', {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'AI processing failed.' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
