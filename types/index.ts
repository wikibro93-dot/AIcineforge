export interface User {
  id: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  bio?: string;
  phoneNumber?: string;
  extraInfo?: string;
  credits: number;
  creditsReserved: number;
  creditsExpiry?: string;
  totalCreditsUsed?: number;
  totalSpent?: number;
  polarCustomerId?: string;
  plan: 'free' | 'starter' | 'pro' | 'studio';
  role: 'admin' | 'user' | 'suspended';
  createdAt: Date | any;
  bankDetails?: {
    accountName?: string;
    accountNumber?: string;
    bankName?: string;
    routingNumber?: string;
  };
}

export interface Purchase {
  id: string;
  userId: string;
  productId: string;
  polarOrderId?: string;
  polarSubscriptionId?: string;
  amount: number;
  credits: number;
  type: 'one-time' | 'subscription';
  createdAt: Date | any;
}

export interface GenerationJob {
  id: string;
  userId: string;
  projectId: string;
  sceneId: string;
  prompt: string;
  aspectRatio: '16:9' | '9:16' | '1:1' | '21:9';
  quality: '480p' | '720p' | '1080p' | '4k';
  characterIds: string[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  creditsCost: number;
  videoUrl?: string;
  error?: string;
  createdAt: Date | any;
  updatedAt?: Date | any;
}
