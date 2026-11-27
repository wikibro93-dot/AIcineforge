import { GoogleGenAI } from "@google/genai";

// This service handles the actual video generation using Veo/Imagen Video models
export async function generateVideoClip(prompt: string, aspectRatio: "16:9" | "9:16" = "16:9") {
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini API key not found");

  const ai = new GoogleGenAI({ apiKey });

  try {
    // Using veo-3.1-fast-generate-preview for rapid cinematic clips
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `Cinematic, high-quality, professional lighting: ${prompt}`,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
      }
    });

    // Poll for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed - no URI returned");

    // In a real app, we would download this and upload to our own storage
    // For this demo, we'll return the URI directly (requires API key in header to view)
    return downloadLink;
  } catch (error) {
    console.error("Video generation error:", error);
    throw error;
  }
}
