import { createAiProvider } from '../server/ai/provider';

export default function handler(req: any, res: any) {
  const aiProvider = createAiProvider();
  res.status(200).json({
    status: 'ok',
    aiConfigured: aiProvider.isConfigured(),
    aiProvider: aiProvider.name,
    supabaseConfigured: Boolean(
      process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY
    ),
  });
}
