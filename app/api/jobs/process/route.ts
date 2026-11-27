import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const { prompt, aspectRatio } = await req.json();

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'A scene prompt is required.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini API key is not configured on the server.' },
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

    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `Cinematic, high-quality, professional lighting: ${prompt}`,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio === '9:16' ? '9:16' : '16:9',
      },
    });

    const maxWaitMs = 240_000;
    const startedAt = Date.now();

    while (!operation.done) {
      if (Date.now() - startedAt > maxWaitMs) {
        return NextResponse.json(
          { error: 'Video generation timed out. Please retry in a moment.' },
          { status: 504 }
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
      return NextResponse.json(
        { error: 'Veo did not return a video asset.' },
        { status: 502 }
      );
    }

    const videoResponse = await fetch(downloadLink, {
      headers: { 'x-goog-api-key': apiKey },
    });

    if (!videoResponse.ok) {
      return NextResponse.json(
        { error: `Failed to download generated video: ${videoResponse.statusText}` },
        { status: 502 }
      );
    }

    const arrayBuffer = await videoResponse.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    return NextResponse.json({
      ok: true,
      videoDataUrl: `data:video/mp4;base64,${base64}`,
    });
  } catch (err: any) {
    console.error('Veo job execution error:', err);
    const status = err?.status === 403 ? 403 : err?.status === 429 ? 429 : 500;
    return NextResponse.json(
      { error: err?.message || 'Video generation failed on the server.' },
      { status }
    );
  }
}
