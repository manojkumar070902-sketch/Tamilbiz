import { GoogleGenAI } from '@google/genai';

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets to generate AI advertisements.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export interface GeneratedAdCopy {
  headline: string;
  shortAd: string;
  detailedAd: string;
  whatsappMessage: string;
  instagramCaption: string;
  facebookPost: string;
}

export interface AdGenerationParams {
  businessName: string;
  category: string;
  phone: string;
  whatsapp: string;
  address: string;
  productName: string;
  productPrice: string;
  offerDetails: string;
  description: string;
  audience: string;
  language: string;
  tone: string;
}

export async function generateAdCopyWithGemini(params: AdGenerationParams): Promise<GeneratedAdCopy> {
  const ai = getGeminiClient();

  const languageGuidance =
    params.language === 'Tamil'
      ? 'Write ALL six outputs in natural, persuasive Tamil script (தமிழ்) suitable for Tamil Nadu retail customers. Keep product names, brand names, and prices accurate.'
      : params.language === 'English'
        ? 'Write ALL six outputs in crisp, clear Indian English suitable for Tamil Nadu retail customers.'
        : 'Write ALL six outputs in natural bilingual Tamil + English (mixing crisp Tamil headlines/phrases with easy English product/offer terms, the way successful Tamil Nadu shops actually market on WhatsApp and Instagram).';

  const systemInstruction = `You are a senior retail marketing copywriter specializing in small and medium businesses across Tamil Nadu, India.
Rules:
1. ${languageGuidance}
2. NEVER invent fake specifications, fake discounts, fake original prices, or fake testimonials. Use ONLY the exact product details, price, offer, and business contact info provided.
3. Keep the tone strictly "${params.tone}".
4. Include the shop name and contact details naturally where appropriate (especially in detailedAd, whatsappMessage, and facebookPost).
5. Format whatsappMessage for clean mobile reading with short paragraphs and line breaks (minimal, tasteful formatting; no excessive emoji spam).
6. For instagramCaption, include 5-8 relevant Tamil Nadu retail hashtags.
7. Return valid JSON matching the exact schema.`;

  const prompt = [
    `Business Name: ${params.businessName || 'Our Store'}`,
    `Business Category: ${params.category || 'Retail'}`,
    params.phone ? `Phone: ${params.phone}` : '',
    params.whatsapp ? `WhatsApp: ${params.whatsapp}` : '',
    params.address ? `Address: ${params.address}` : '',
    `Product / Service Name: ${params.productName}`,
    params.productPrice ? `Price: ${params.productPrice}` : 'Price: Not specified (do not invent a price)',
    params.offerDetails ? `Offer Details: ${params.offerDetails}` : 'Offer Details: No special discount specified (do not invent a discount)',
    params.description ? `Product Description: ${params.description}` : '',
    `Target Audience: ${params.audience || 'Local customers'}`,
    `Language: ${params.language}`,
    `Advertisement Tone: ${params.tone}`,
    '',
    'Generate all 6 promotional outputs based strictly on the details above.',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          headline: {
            type: 'string',
            description: 'Punchy promotional headline (under 12 words).',
          },
          shortAd: {
            type: 'string',
            description: 'Short advertisement copy (2-3 crisp lines).',
          },
          detailedAd: {
            type: 'string',
            description: 'Detailed advertisement suitable for flyers, print, or listings (4-6 sentences).',
          },
          whatsappMessage: {
            type: 'string',
            description: 'Ready-to-share WhatsApp broadcast/status message with line breaks and shop contact.',
          },
          instagramCaption: {
            type: 'string',
            description: 'Engaging Instagram caption with 5-8 relevant hashtags.',
          },
          facebookPost: {
            type: 'string',
            description: 'Complete Facebook post inviting local customers to visit or message the shop.',
          },
        },
        required: [
          'headline',
          'shortAd',
          'detailedAd',
          'whatsappMessage',
          'instagramCaption',
          'facebookPost',
        ],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('The AI service returned an empty response. Please try again.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('The AI service returned an unreadable format. Please regenerate.');
  }

  const obj = parsed as Record<string, unknown>;
  const getString = (key: keyof GeneratedAdCopy) =>
    typeof obj[key] === 'string' && obj[key].trim() ? (obj[key] as string).trim() : '';

  const result: GeneratedAdCopy = {
    headline: getString('headline'),
    shortAd: getString('shortAd'),
    detailedAd: getString('detailedAd'),
    whatsappMessage: getString('whatsappMessage'),
    instagramCaption: getString('instagramCaption'),
    facebookPost: getString('facebookPost'),
  };

  if (!result.headline || !result.shortAd) {
    throw new Error('Incomplete advertisement generated. Please try regenerating.');
  }

  return result;
}
