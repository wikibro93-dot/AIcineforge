export interface PolarPlan {
  id: string;
  productIdEnvKey: string;
  productId: string;
  name: string;
  targetAudience: string;
  credits: number;
  price: number;
  billingType: 'one-time' | 'subscription';
  planTier: 'starter' | 'pro' | 'studio';
  popular?: boolean;
  description: string;
  limits: {
    resolution: string;
    rollover: string;
    queue: string;
    commercialRights: boolean;
  };
}

export const POLAR_ORG_ID = process.env.NEXT_PUBLIC_POLAR_ORGANIZATION_ID || '';

export const ONE_TIME_PACKS: PolarPlan[] = [
  {
    id: 'starter-pack',
    productIdEnvKey: 'NEXT_PUBLIC_POLAR_ESSENTIAL_PACK_ID',
    productId: process.env.NEXT_PUBLIC_POLAR_ESSENTIAL_PACK_ID || 'starter-pack',
    name: 'Starter Pack',
    targetAudience: 'For short tests & scene prototypes',
    credits: 200,
    price: 10,
    billingType: 'one-time',
    planTier: 'starter',
    description: 'Pay-as-you-go production credits that never expire.',
    limits: {
      resolution: 'Up to 1080p HD',
      rollover: 'Never expires',
      queue: 'Standard queue',
      commercialRights: true,
    },
  },
  {
    id: 'creator-pack',
    productIdEnvKey: 'NEXT_PUBLIC_POLAR_POPULAR_PACK_ID',
    productId: process.env.NEXT_PUBLIC_POLAR_POPULAR_PACK_ID || 'creator-pack',
    name: 'Creator Pack',
    targetAudience: 'For multi-scene short films',
    credits: 600,
    price: 25,
    billingType: 'one-time',
    planTier: 'pro',
    popular: true,
    description: 'Best balance of value and capacity for active directors.',
    limits: {
      resolution: 'Up to 4K Ultra HD',
      rollover: 'Never expires',
      queue: 'Priority queue',
      commercialRights: true,
    },
  },
  {
    id: 'studio-pack',
    productIdEnvKey: 'NEXT_PUBLIC_POLAR_POWER_PACK_ID',
    productId: process.env.NEXT_PUBLIC_POLAR_POWER_PACK_ID || 'studio-pack',
    name: 'Studio Pack',
    targetAudience: 'For full documentary & feature runs',
    credits: 1500,
    price: 50,
    billingType: 'one-time',
    planTier: 'studio',
    description: 'High-volume credit block for commercial studio deliverables.',
    limits: {
      resolution: '4K Ultra HD',
      rollover: 'Never expires',
      queue: 'Dedicated fast-track',
      commercialRights: true,
    },
  },
];

export const SUBSCRIPTION_PLANS: PolarPlan[] = [
  {
    id: 'starter-monthly',
    productIdEnvKey: 'NEXT_PUBLIC_POLAR_STARTER_PRODUCT_ID',
    productId: process.env.NEXT_PUBLIC_POLAR_STARTER_PRODUCT_ID || 'starter-monthly',
    name: 'Starter Monthly',
    targetAudience: 'For independent filmmakers',
    credits: 500,
    price: 19,
    billingType: 'subscription',
    planTier: 'starter',
    description: 'Monthly recurring credits with 0-day rollover on billing cycle.',
    limits: {
      resolution: 'Up to 1080p HD',
      rollover: 'Resets monthly (0-day)',
      queue: 'Standard queue',
      commercialRights: true,
    },
  },
  {
    id: 'creator-monthly',
    productIdEnvKey: 'NEXT_PUBLIC_POLAR_CREATOR_PRODUCT_ID',
    productId: process.env.NEXT_PUBLIC_POLAR_CREATOR_PRODUCT_ID || 'creator-monthly',
    name: 'Creator Monthly',
    targetAudience: 'For scaling creative teams',
    credits: 1500,
    price: 49,
    billingType: 'subscription',
    planTier: 'pro',
    popular: true,
    description: 'Consistent monthly production throughput with priority rendering.',
    limits: {
      resolution: 'Up to 4K Ultra HD',
      rollover: 'Resets monthly (0-day)',
      queue: 'Priority queue',
      commercialRights: true,
    },
  },
  {
    id: 'studio-monthly',
    productIdEnvKey: 'NEXT_PUBLIC_POLAR_STUDIO_PRODUCT_ID',
    productId: process.env.NEXT_PUBLIC_POLAR_STUDIO_PRODUCT_ID || 'studio-monthly',
    name: 'Studio Monthly',
    targetAudience: 'For agencies & production houses',
    credits: 4000,
    price: 99,
    billingType: 'subscription',
    planTier: 'studio',
    description: 'Maximum monthly generation capacity for continuous studio output.',
    limits: {
      resolution: '4K Ultra HD',
      rollover: 'Resets monthly (0-day)',
      queue: 'Dedicated fast-track',
      commercialRights: true,
    },
  },
];

export function buildPolarCheckoutUrl(
  plan: PolarPlan,
  user?: { id?: string; email?: string } | null
): string {
  const baseUrl = `https://polar.sh/checkout/${encodeURIComponent(plan.productId)}`;
  const params = new URLSearchParams();
  if (POLAR_ORG_ID) {
    params.set('organization_id', POLAR_ORG_ID);
  }
  if (user?.id) {
    params.set('metadata[userId]', user.id);
    params.set('metadata[planId]', plan.id);
  }
  if (user?.email) {
    params.set('customer_email', user.email);
  }
  const qs = params.toString();
  return qs ? `${baseUrl}?${qs}` : baseUrl;
}
