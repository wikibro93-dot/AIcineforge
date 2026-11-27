import * as functions from 'firebase-functions/v2/firestore';
import * as admin from 'firebase-admin';
import { GoogleGenAI } from '@google/genai';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const storage = admin.storage();

/**
 * Cloud Function worker triggered when a new generation job is queued in `generationJobs`.
 * Calls Veo video generation, polls until completion, uploads video to Firebase Storage,
 * updates the scene document, and settles reserved credits atomically.
 */
export const processGenerationJob = functions.onDocumentCreated(
  {
    document: 'generationJobs/{jobId}',
    timeoutSeconds: 540,
    memory: '1GiB',
    secrets: ['GEMINI_API_KEY'],
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const jobId = event.params.jobId;
    const job = snapshot.data();
    const { userId, projectId, sceneId, prompt, aspectRatio, creditsCost } = job;

    const jobRef = db.collection('generationJobs').doc(jobId);
    const sceneRef = db.collection(`filmProjects/${projectId}/scenes`).doc(sceneId);
    const userRef = db.collection('users').doc(userId);

    try {
      await jobRef.update({
        status: 'processing',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY secret is not configured on Cloud Functions.');
      }

      const ai = new GoogleGenAI({ apiKey });
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: `Cinematic, high-quality, professional lighting: ${prompt}`,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: aspectRatio === '9:16' ? '9:16' : '16:9',
        },
      });

      while (!operation.done) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (!downloadLink) {
        throw new Error('Veo returned no video URI.');
      }

      // Download generated MP4 and upload to Firebase Storage
      const videoResponse = await fetch(downloadLink, {
        headers: { 'x-goog-api-key': apiKey },
      });
      if (!videoResponse.ok) {
        throw new Error(`Failed to fetch generated video: ${videoResponse.statusText}`);
      }

      const buffer = Buffer.from(await videoResponse.arrayBuffer());
      const bucket = storage.bucket();
      const filePath = `projects/${projectId}/scenes/${sceneId}_${jobId}.mp4`;
      const file = bucket.file(filePath);

      await file.save(buffer, {
        metadata: { contentType: 'video/mp4' },
      });

      const [signedUrl] = await file.getSignedUrl({
        action: 'read',
        expires: '03-01-2035',
      });

      // Settle credits & update scene + job in a single transaction
      await db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (userSnap.exists) {
          const userData = userSnap.data()!;
          const nextCredits = Math.max(0, Number(userData.credits || 0) - Number(creditsCost || 0));
          const nextReserved = Math.max(
            0,
            Number(userData.creditsReserved || 0) - Number(creditsCost || 0)
          );
          tx.update(userRef, {
            credits: nextCredits,
            creditsReserved: nextReserved,
            totalCreditsUsed: admin.firestore.FieldValue.increment(Number(creditsCost || 0)),
          });
        }

        tx.update(sceneRef, {
          status: 'completed',
          videoUrl: signedUrl,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        tx.update(jobRef, {
          status: 'completed',
          videoUrl: signedUrl,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
    } catch (err: any) {
      console.error(`Job ${jobId} failed:`, err);

      await db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (userSnap.exists) {
          const userData = userSnap.data()!;
          const nextReserved = Math.max(
            0,
            Number(userData.creditsReserved || 0) - Number(creditsCost || 0)
          );
          tx.update(userRef, { creditsReserved: nextReserved });
        }

        tx.update(sceneRef, {
          status: 'failed',
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        tx.update(jobRef, {
          status: 'failed',
          error: err?.message || 'Generation failed',
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
    }
  }
);
