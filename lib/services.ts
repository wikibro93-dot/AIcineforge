import {
  collection,
  doc,
  getDoc,
  updateDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
  runTransaction,
  addDoc,
  increment,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { User } from '../types';

/**
 * Initializes a new user with 0 credits (production billing via Polar.sh).
 */
export async function initializeUser(userId: string, email: string, displayName: string) {
  const userRef = doc(db, 'users', userId);

  try {
    await runTransaction(db, async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (userDoc.exists()) return;

      const newUser: Record<string, any> = {
        id: userId,
        email,
        displayName,
        credits: 0,
        creditsReserved: 0,
        totalCreditsUsed: 0,
        totalSpent: 0,
        plan: 'free',
        role: email === 'waqasali5991@gmail.com' ? 'admin' : 'user',
        createdAt: serverTimestamp(),
      };

      transaction.set(userRef, newUser);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'users/initialize');
  }
}

/**
 * Returns the user's current available, reserved, and total credit balances.
 */
export async function getUserCredits(userId: string): Promise<{
  credits: number;
  creditsReserved: number;
  available: number;
  creditsExpiry?: string;
}> {
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) {
      return { credits: 0, creditsReserved: 0, available: 0 };
    }
    const data = snap.data();
    const credits = Number(data.credits || 0);
    const creditsReserved = Number(data.creditsReserved || 0);
    return {
      credits,
      creditsReserved,
      available: Math.max(0, credits - creditsReserved),
      creditsExpiry: data.creditsExpiry,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${userId}/credits`);
    return { credits: 0, creditsReserved: 0, available: 0 };
  }
}

/**
 * Atomically adds purchased credits (or resets monthly subscription credits with expiry).
 * Used by Polar.sh webhook processing and authorized billing workflows.
 */
export async function addPurchasedCredits(
  userId: string,
  amount: number,
  expiry?: string,
  options?: {
    plan?: 'free' | 'starter' | 'pro' | 'studio';
    resetMonthly?: boolean;
    amountUsd?: number;
    productId?: string;
    polarOrderId?: string;
    polarSubscriptionId?: string;
  }
) {
  const userRef = doc(db, 'users', userId);

  try {
    await runTransaction(db, async (transaction) => {
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) {
        throw new Error(`User ${userId} does not exist`);
      }

      const currentData = userSnap.data();
      const nextCredits = options?.resetMonthly
        ? amount
        : Number(currentData.credits || 0) + amount;

      const updatePayload: Record<string, any> = {
        credits: nextCredits,
      };

      if (expiry) {
        updatePayload.creditsExpiry = expiry;
      }
      if (options?.plan) {
        updatePayload.plan = options.plan;
      }
      if (typeof options?.amountUsd === 'number') {
        updatePayload.totalSpent = increment(options.amountUsd);
      }

      transaction.update(userRef, updatePayload);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/addPurchasedCredits`);
    throw error;
  }
}

/**
 * Updates the user's profile information.
 */
export async function updateUserProfile(userId: string, updates: Partial<User>) {
  const userRef = doc(db, 'users', userId);
  try {
    await updateDoc(userRef, updates as Record<string, any>);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

/**
 * Reserves credits atomically before queueing a production or scene generation job.
 */
export async function reserveCredits(userId: string, amount: number) {
  const userRef = doc(db, 'users', userId);
  try {
    await runTransaction(db, async (transaction) => {
      const userDoc = await transaction.get(userRef);

      if (!userDoc.exists()) {
        const fbUser = auth.currentUser;
        if (fbUser && fbUser.uid === userId) {
          transaction.set(userRef, {
            id: userId,
            email: fbUser.email || '',
            displayName: fbUser.displayName || '',
            credits: 0,
            creditsReserved: 0,
            totalCreditsUsed: 0,
            totalSpent: 0,
            plan: 'free',
            role: fbUser.email === 'waqasali5991@gmail.com' ? 'admin' : 'user',
            createdAt: serverTimestamp(),
          });
          throw new Error(
            `Insufficient credits. You need ${amount} credits, but only have 0 available. Purchase a credit pack to begin production.`
          );
        } else {
          throw new Error('User profile not found. Please refresh and try again.');
        }
      }

      const data = userDoc.data()!;
      if (data.role === 'suspended') {
        throw new Error('Account is suspended. Please contact support.');
      }

      const available = (data.credits || 0) - (data.creditsReserved || 0);

      if (available < amount) {
        throw new Error(
          `Insufficient credits. You need ${amount} credits, but only have ${Math.max(0, available)} available.`
        );
      }

      transaction.update(userRef, {
        creditsReserved: increment(amount),
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Insufficient credits') ||
        error.message.includes('User profile not found') ||
        error.message.includes('Account is suspended'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/reserveCredits`);
    throw error;
  }
}

/**
 * Settles reserved credits once a generation job completes.
 */
export async function settleCredits(userId: string, amount: number) {
  const userRef = doc(db, 'users', userId);
  try {
    await runTransaction(db, async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists()) return;
      const data = userDoc.data();
      const nextCredits = Math.max(0, Number(data.credits || 0) - amount);
      const nextReserved = Math.max(0, Number(data.creditsReserved || 0) - amount);
      transaction.update(userRef, {
        credits: nextCredits,
        creditsReserved: nextReserved,
        totalCreditsUsed: increment(amount),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/settleCredits`);
  }
}

/**
 * Releases reserved credits if a generation job fails.
 */
export async function releaseReservedCredits(userId: string, amount: number) {
  const userRef = doc(db, 'users', userId);
  try {
    await runTransaction(db, async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists()) return;
      const data = userDoc.data();
      const nextReserved = Math.max(0, Number(data.creditsReserved || 0) - amount);
      transaction.update(userRef, {
        creditsReserved: nextReserved,
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/releaseReservedCredits`);
  }
}

/**
 * Queues a video generation job in Firestore for the Cloud Function worker.
 */
export async function enqueueSceneGenerationJob(params: {
  userId: string;
  projectId: string;
  sceneId: string;
  prompt: string;
  aspectRatio: '16:9' | '9:16' | '1:1' | '21:9';
  quality: '480p' | '720p' | '1080p' | '4k';
  characterIds: string[];
  creditsCost: number;
}): Promise<string> {
  try {
    await reserveCredits(params.userId, params.creditsCost);

    const jobRef = await addDoc(collection(db, 'generationJobs'), {
      ...params,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, `filmProjects/${params.projectId}/scenes`, params.sceneId), {
      status: 'generating',
      generationJobId: jobRef.id,
      prompt: params.prompt,
      updatedAt: serverTimestamp(),
    });

    return jobRef.id;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Insufficient credits')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, 'generationJobs');
    throw error;
  }
}

/**
 * Gets all film projects for a specific user.
 */
export async function getUserFilms(userId: string): Promise<any[]> {
  try {
    const q = query(
      collection(db, 'filmProjects'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'filmProjects');
    return [];
  }
}

/**
 * Gets the current user's profile.
 */
export async function getUserProfile(userId: string): Promise<User | null> {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    return userDoc.exists() ? ({ id: userDoc.id, ...userDoc.data() } as User) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${userId}`);
    return null;
  }
}

/**
 * Admin: Fetch platform metrics and recent users.
 */
export async function getAdminPlatformStats() {
  try {
    const [usersSnap, projectsSnap, purchasesSnap, jobsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(collection(db, 'filmProjects')),
      getDocs(collection(db, 'purchases')),
      getDocs(collection(db, 'generationJobs')),
    ]);

    const users = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as User));
    const creditsPurchased = purchasesSnap.docs.reduce(
      (sum, d) => sum + Number(d.data().credits || 0),
      0
    );
    const revenueUsd = purchasesSnap.docs.reduce(
      (sum, d) => sum + Number(d.data().amount || 0),
      0
    );
    const creditsConsumed = users.reduce(
      (sum, u) => sum + Number(u.totalCreditsUsed || 0),
      0
    );
    const pendingJobs = jobsSnap.docs.filter(
      (d) => d.data().status === 'pending' || d.data().status === 'processing'
    ).length;

    return {
      users,
      totalUsers: users.length,
      totalProjects: projectsSnap.size,
      creditsPurchased,
      revenueUsd,
      creditsConsumed,
      pendingJobs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'admin/stats');
    throw error;
  }
}

/**
 * Admin: Adjust a user's credit balance or suspend/reactivate an account.
 */
export async function adminUpdateUser(
  targetUserId: string,
  updates: { creditsDelta?: number; role?: 'admin' | 'user' | 'suspended' }
) {
  const userRef = doc(db, 'users', targetUserId);
  try {
    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(userRef);
      if (!snap.exists()) throw new Error('User not found');
      const data = snap.data();

      const payload: Record<string, any> = {};
      if (typeof updates.creditsDelta === 'number' && updates.creditsDelta !== 0) {
        payload.credits = Math.max(0, Number(data.credits || 0) + updates.creditsDelta);
      }
      if (updates.role) {
        payload.role = updates.role;
      }

      transaction.update(userRef, payload);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUserId}/admin`);
    throw error;
  }
}
