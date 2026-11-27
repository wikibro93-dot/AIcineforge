import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, prompt, aspectRatio } = body;

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Prompt is required.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini API key is not configured.' },
        { status: 503 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    if (action === 'script') {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                location: { type: Type.STRING },
                script: { type: Type.STRING },
                characters: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                shotType: { type: Type.STRING },
                mood: { type: Type.STRING },
                prompt: { type: Type.STRING },
              },
              required: ['title', 'location', 'script', 'characters', 'shotType', 'mood', 'prompt'],
            },
          },
        },
      });

      return NextResponse.json({ text: response.text || '[]' });
    }

    if (action === 'image') {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio || '1:1',
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData?.data) {
          const mimeType = part.inlineData.mimeType || 'image/png';
          return NextResponse.json({
            dataUrl: `data:${mimeType};base64,${part.inlineData.data}`,
          });
        }
      }

      return NextResponse.json({ error: 'No image data returned from model.' }, { status: 502 });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return NextResponse.json({ text: response.text || '' });
  } catch (err: any) {
    console.error('AI generation error:', err);
    const status = err?.status === 403 ? 403 : err?.status === 429 ? 429 : 500;
    return NextResponse.json(
      { error: err?.message || 'AI request failed.' },
      { status }
    );
  }
}
