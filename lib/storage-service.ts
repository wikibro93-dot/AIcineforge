import { ref, uploadString, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';
import { compressImage } from './utils';

/**
 * Compresses a base64 image data URL and uploads it to Firebase Storage.
 * Returns the persistent Firebase Storage download URL, falling back to the
 * tightly compressed data URL only if Cloud Storage is unreachable or unauthorized.
 */
export async function uploadImageToStorage(
  storagePath: string,
  base64DataUrl: string,
  maxWidth = 1024,
  maxHeight = 1024
): Promise<string> {
  const compressed = await compressImage(base64DataUrl, maxWidth, maxHeight, 0.78);

  if (!compressed.startsWith('data:')) {
    return compressed;
  }

  try {
    const storageRef = ref(storage, storagePath);
    await uploadString(storageRef, compressed, 'data_url');
    const downloadUrl = await getDownloadURL(storageRef);
    return downloadUrl;
  } catch (error) {
    console.warn(`Firebase Storage upload fallback for ${storagePath}:`, error);
    return compressed;
  }
}

/**
 * Uploads a generated video data URL or Blob to Firebase Storage and returns its download URL.
 */
export async function uploadVideoToStorage(
  storagePath: string,
  videoDataUrlOrBlob: string | Blob
): Promise<string> {
  let blob: Blob;
  if (typeof videoDataUrlOrBlob === 'string') {
    const res = await fetch(videoDataUrlOrBlob);
    blob = await res.blob();
  } else {
    blob = videoDataUrlOrBlob;
  }

  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, blob, { contentType: 'video/mp4' });
  return getDownloadURL(storageRef);
}
