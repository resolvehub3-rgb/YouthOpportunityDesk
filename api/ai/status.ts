import { createAiProvider } from '../../server/ai/provider';

export default function handler(req: any, res: any) {
  const aiProvider = createAiProvider();
  res.status(200).json({
    available: aiProvider.isConfigured(),
    provider: aiProvider.name,
  });
}
