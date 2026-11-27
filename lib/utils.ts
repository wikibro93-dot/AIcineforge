import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export async function compressImage(base64Str: string, maxWidth = 1024, maxHeight = 1024, quality = 0.7): Promise<string> {
  if (typeof window === 'undefined') return base64Str; // Server-side fallback

  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      // Use image/jpeg for better compression than png
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      resolve(base64Str); // Fallback to original on error
    };
  });
}

export function buildCinematicPrompt(params: {
  genre: string,
  location: string,
  script: string,
  visualPrompt?: string,
  characters: any[],
  shotType?: string,
  mood?: string,
  aspectRatio?: string
}) {
  const { genre, location, script, visualPrompt, characters, shotType, mood, aspectRatio } = params;

  const castDossier = characters.map(c => 
    `- ${c.name}: ${c.description || 'No description'}. Instructions: ${c.roleInstructions || 'Maintain cinematic presence'}.`
  ).join('\n');

  return `
[DIRECTOR'S PRODUCTION GUIDE]
Genre: ${genre}
Visual Style: ${mood || 'Cinematic'}
Shot Type: ${shotType || 'Standard'}
Location: ${location || 'Studio Set'}
Aspect Ratio: ${aspectRatio || '16:9'}

[CAST DOSSIER]
${castDossier}

[VISUAL DIRECTION]
${visualPrompt || 'Derive visual state from scene action.'}

[SCENE ACTION]
${script}

[CONSISTENCY DIRECTIVE]
Strictly adhere to the Cast Dossier and Visual Direction for all visual traits. Maintain professional cinematic lighting and high-end photography.
`.trim();
}
