import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || '' });

export const LYRIA_PERMISSION_ERROR =
  "Audio generation requires a Lyria-enabled API key. Please upgrade your Gemini plan.";

export async function generateNarrationAudio(
  text: string,
  voiceName: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr' = 'Kore'
) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Say clearly and with cinematic gravitas: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio data returned from Gemini TTS");

    return `data:audio/wav;base64,${base64Audio}`;
  } catch (error) {
    console.error("TTS Generation Error:", error);
    throw error;
  }
}

export async function generateAtmosphericAudio(mood: string, genre: string, script?: string) {
  try {
    const prompt = `Generate a cinematic ${mood} background track for a ${genre} film scene. 
    Context: ${script || 'Atmospheric background music'}. 
    Focus on creating a specific auditory atmosphere that enhances the mood: ${mood}.`;

    const response = await ai.models.generateContentStream({
      model: "lyria-3-clip-preview",
      contents: prompt,
    });

    let audioBase64 = "";
    let mimeType = "audio/wav";

    try {
      for await (const chunk of response) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (!audioBase64 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            audioBase64 += part.inlineData.data;
          }
        }
      }
    } catch (streamError: any) {
      const msg = String(streamError?.message || '');
      if (
        streamError?.status === 403 ||
        msg.includes('403') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('permission')
      ) {
        throw new Error(LYRIA_PERMISSION_ERROR);
      }
      throw streamError;
    }

    if (!audioBase64) throw new Error("No audio data returned from Lyria");

    return `data:${mimeType};base64,${audioBase64}`;
  } catch (error: any) {
    const msg = String(error?.message || '');
    if (
      error?.status === 403 ||
      msg.includes('403') ||
      msg.includes('PERMISSION_DENIED') ||
      msg.includes('permission')
    ) {
      throw new Error(LYRIA_PERMISSION_ERROR);
    }
    console.error("Atmospheric Audio Generation Error:", error);
    throw error;
  }
}
