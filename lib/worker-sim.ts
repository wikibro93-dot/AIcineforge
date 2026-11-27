import { doc, updateDoc, increment, getDoc } from 'firebase/firestore';
import { db } from './firebase';

export async function simulateVideoGeneration(videoId: string, durationSeconds: number) {
  const videoRef = doc(db, 'videos', videoId);
  
  try {
    // 1. Transition to Generating
    await updateDoc(videoRef, {
      status: 'generating',
      progress: 5
    });

    // 2. Simulate Clip Generation Progress
    const totalSteps = 15;
    for (let i = 1; i <= totalSteps; i++) {
      await new Promise(resolve => setTimeout(resolve, 1500)); 
      await updateDoc(videoRef, {
        progress: 5 + Math.round((i / totalSteps) * 80) // Up to 85%
      });
    }

    // 3. Transition to Stitching
    await updateDoc(videoRef, {
      status: 'stitching',
      progress: 90
    });

    await new Promise(resolve => setTimeout(resolve, 3000));

    // 4. Complete
    await updateDoc(videoRef, {
      status: 'completed',
      progress: 100,
      finalVideoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      thumbnailUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg'
    });

    // 5. Deduct reserved credits
    const videoSnap = await getDoc(videoRef);
    if (videoSnap.exists()) {
      const userId = videoSnap.data().userId;
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        credits: increment(-durationSeconds),
        creditsReserved: increment(-durationSeconds)
      });
    }

  } catch (error) {
    console.error('Simulation failed:', error);
    await updateDoc(videoRef, {
      status: 'failed',
      progress: 0
    });
  }
}
