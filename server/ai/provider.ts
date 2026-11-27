import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export interface OpportunityContextInput {
  id?: string;
  title: string;
  organization_name: string;
  category_name?: string;
  opportunity_type?: string;
  summary?: string;
  description: string;
  location?: string;
  delivery_mode?: string;
  eligibility: string;
  age_requirements?: string | null;
  education_requirements?: string | null;
  qualifications?: string | null;
  benefits?: string | null;
  funding_information?: string | null;
  application_deadline: string;
  source_url: string;
  application_url: string;
  verification_status: string;
  last_checked_at?: string | null;
  is_demo?: boolean;
}

export interface AssistRequestInput {
  question: string;
  userBackground?: string;
  opportunity?: OpportunityContextInput | null;
}

export interface StructuredAssistResponse {
  answer: string;
  summaryPoints: string[];
  eligibilityAssessment?: {
    met: string[];
    notMet: string[];
    undetermined: string[];
    checkWithProvider: string[];
  };
  missingInformation: string[];
  disclaimer: string;
}

export interface AiProviderAdapter {
  readonly name: string;
  isConfigured(): boolean;
  answerOpportunityQuestion(
    input: AssistRequestInput
  ): Promise<StructuredAssistResponse>;
}

export function validateAssistRequest(body: unknown): {
  valid: boolean;
  data?: AssistRequestInput;
  error?: string;
} {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }
  const record = body as Record<string, unknown>;
  const question = typeof record.question === 'string' ? record.question.trim() : '';
  if (question.length < 3) {
    return { valid: false, error: 'Please enter a question of at least 3 characters.' };
  }
  if (question.length > 1200) {
    return { valid: false, error: 'Question must be 1,200 characters or fewer.' };
  }

  const userBackground =
    typeof record.userBackground === 'string'
      ? record.userBackground.trim().slice(0, 1200)
      : undefined;

  let opportunity: OpportunityContextInput | null = null;
  if (record.opportunity && typeof record.opportunity === 'object') {
    const opp = record.opportunity as Record<string, unknown>;
    if (typeof opp.title === 'string' && typeof opp.description === 'string') {
      opportunity = {
        id: typeof opp.id === 'string' ? opp.id : undefined,
        title: opp.title,
        organization_name:
          typeof opp.organization_name === 'string' ? opp.organization_name : 'Not specified',
        category_name:
          typeof opp.category_name === 'string' ? opp.category_name : undefined,
        opportunity_type:
          typeof opp.opportunity_type === 'string' ? opp.opportunity_type : undefined,
        summary: typeof opp.summary === 'string' ? opp.summary : undefined,
        description: opp.description,
        location: typeof opp.location === 'string' ? opp.location : undefined,
        delivery_mode: typeof opp.delivery_mode === 'string' ? opp.delivery_mode : undefined,
        eligibility:
          typeof opp.eligibility === 'string' ? opp.eligibility : 'Not specified in listing',
        age_requirements:
          typeof opp.age_requirements === 'string' ? opp.age_requirements : null,
        education_requirements:
          typeof opp.education_requirements === 'string'
            ? opp.education_requirements
            : null,
        qualifications:
          typeof opp.qualifications === 'string' ? opp.qualifications : null,
        benefits: typeof opp.benefits === 'string' ? opp.benefits : null,
        funding_information:
          typeof opp.funding_information === 'string' ? opp.funding_information : null,
        application_deadline:
          typeof opp.application_deadline === 'string'
            ? opp.application_deadline
            : 'Not specified',
        source_url: typeof opp.source_url === 'string' ? opp.source_url : 'Not specified',
        application_url:
          typeof opp.application_url === 'string' ? opp.application_url : 'Not specified',
        verification_status:
          typeof opp.verification_status === 'string'
            ? opp.verification_status
            : 'unverified',
        last_checked_at:
          typeof opp.last_checked_at === 'string' ? opp.last_checked_at : null,
        is_demo: Boolean(opp.is_demo),
      };
    }
  }

  return {
    valid: true,
    data: {
      question,
      userBackground,
      opportunity,
    },
  };
}

export function buildOpportunityContext(opp: OpportunityContextInput): string {
  const missingVal = 'NOT PROVIDED IN LISTING';
  return [
    `Title: ${opp.title}`,
    `Provider/Organization: ${opp.organization_name}`,
    `Category: ${opp.category_name || missingVal}`,
    `Type: ${opp.opportunity_type || missingVal}`,
    `Location: ${opp.location || missingVal}`,
    `Delivery Mode: ${opp.delivery_mode || missingVal}`,
    `Verification Status: ${opp.verification_status}`,
    `Last Checked Date: ${opp.last_checked_at || missingVal}`,
    `Demo Record Flag: ${opp.is_demo ? 'DEMO DATA — NOT A REAL OPPORTUNITY' : 'Standard listing'}`,
    `Application Deadline: ${opp.application_deadline}`,
    `Official Source URL: ${opp.source_url}`,
    `Official Application URL: ${opp.application_url}`,
    `Summary: ${opp.summary || missingVal}`,
    `Full Description: ${opp.description}`,
    `Eligibility Requirements: ${opp.eligibility}`,
    `Age Requirements: ${opp.age_requirements || missingVal}`,
    `Educational Requirements: ${opp.education_requirements || missingVal}`,
    `Required Qualifications: ${opp.qualifications || missingVal}`,
    `Benefits: ${opp.benefits || missingVal}`,
    `Funding Information: ${opp.funding_information || missingVal}`,
  ].join('\n');
}

const SYSTEM_INSTRUCTION = `You are the Youth Opportunity Desk AI Assistant, an impartial, accessible guidance assistant helping young people understand published opportunity listings.

STRICT RULES:
1. Base your answers ONLY on the listing facts provided in the context. If a detail (such as age limit, funding amount, required documents, or deadline) is marked "NOT PROVIDED IN LISTING" or is absent, explicitly state that the listing does not specify it and add that item to missingInformation.
2. NEVER invent or guess eligibility criteria, deadlines, funding amounts, document requirements, URLs, or organization claims.
3. Clearly distinguish between what the listing explicitly states and general guidance on what to confirm with the official provider.
4. NEVER guarantee eligibility or acceptance. Always remind the user to confirm final eligibility and submit applications directly through the official provider.
5. Do not ask for or encourage uploading identity documents, CVs, or sensitive personal records.
6. Remain strictly nonpartisan, respectful, and inclusive. Use clear, plain English.
7. If the user provides background details (e.g. age, education, country), populate eligibilityAssessment comparing their stated details against the listing's stated requirements into: met, notMet, undetermined, and checkWithProvider.`;

export class GeminiAiProvider implements AiProviderAdapter {
  public readonly name = 'gemini';
  private readonly apiKey: string | undefined;

  constructor(apiKey: string | undefined = process.env.GEMINI_API_KEY) {
    this.apiKey = apiKey?.trim() || undefined;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async answerOpportunityQuestion(
    input: AssistRequestInput
  ): Promise<StructuredAssistResponse> {
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    const ai = new GoogleGenAI({
      apiKey: this.apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const contextBlock = input.opportunity
      ? `OPPORTUNITY LISTING CONTEXT:\n${buildOpportunityContext(input.opportunity)}`
      : 'NO SPECIFIC OPPORTUNITY SELECTED. Answer general guidance questions about how Youth Opportunity Desk works, how to check eligibility, and remind the user to open a specific opportunity for tailored listing details. Do not invent any specific opportunity.';

    const userPrompt = [
      contextBlock,
      input.userBackground
        ? `\nVOLUNTARY USER BACKGROUND:\n${input.userBackground}`
        : '',
      `\nUSER QUESTION:\n${input.question}`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: {
              type: Type.STRING,
              description:
                'Plain-English answer grounded strictly in the provided listing context.',
            },
            summaryPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Up to 5 concise key points from the listing.',
            },
            eligibilityAssessment: {
              type: Type.OBJECT,
              properties: {
                met: { type: Type.ARRAY, items: { type: Type.STRING } },
                notMet: { type: Type.ARRAY, items: { type: Type.STRING } },
                undetermined: { type: Type.ARRAY, items: { type: Type.STRING } },
                checkWithProvider: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              description:
                'Structured eligibility comparison when user background or eligibility question is provided.',
            },
            missingInformation: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Details relevant to the question that are not stated in the listing.',
            },
            disclaimer: {
              type: Type.STRING,
              description:
                'Clear reminder that this is an automated assistant and not the official provider.',
            },
          },
          required: ['answer', 'summaryPoints', 'missingInformation', 'disclaimer'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('Empty response received from AI provider.');
    }

    const parsed = JSON.parse(rawText) as StructuredAssistResponse;
    return {
      answer: parsed.answer,
      summaryPoints: Array.isArray(parsed.summaryPoints) ? parsed.summaryPoints : [],
      eligibilityAssessment: parsed.eligibilityAssessment,
      missingInformation: Array.isArray(parsed.missingInformation)
        ? parsed.missingInformation
        : [],
      disclaimer:
        parsed.disclaimer ||
        'Youth Opportunity Desk AI Assistant provides guidance based solely on listed information and is not the official provider. Confirm final requirements on the official website.',
    };
  }
}

export function createAiProvider(): AiProviderAdapter {
  return new GeminiAiProvider(process.env.GEMINI_API_KEY);
}
