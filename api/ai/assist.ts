import { createAiProvider, validateAssistRequest } from '../../server/ai/provider';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const aiProvider = createAiProvider();
  if (!aiProvider.isConfigured()) {
    res.status(503).json({
      code: 'AI_UNAVAILABLE',
      error:
        'The AI Opportunity Assistant is currently unavailable because server-side AI credentials (GEMINI_API_KEY) are not configured.',
    });
    return;
  }

  const validation = validateAssistRequest(req.body);
  if (!validation.valid || !validation.data) {
    res.status(400).json({
      code: 'INVALID_REQUEST',
      error: validation.error || 'Invalid request payload.',
    });
    return;
  }

  try {
    const result = await aiProvider.answerOpportunityQuestion(validation.data);
    res.status(200).json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to process AI request.';
    console.error('AI assistant error:', message);
    res.status(502).json({
      code: 'AI_UPSTREAM_ERROR',
      error:
        'The AI Assistant could not complete your request right now. Please refer to the official opportunity listing and source link directly.',
    });
  }
}
