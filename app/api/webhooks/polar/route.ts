import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import {
  doc,
  runTransaction,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { validateEvent, WebhookVerificationError } from '@polar-sh/sdk/webhooks';
import { ONE_TIME_PACKS, SUBSCRIPTION_PLANS } from '@/lib/polar-plans';

interface CreditCatalogEntry {
  credits: number;
  type: 'one-time' | 'subscription';
  planTier: 'starter' | 'pro' | 'studio';
}

function getProductCatalog(): Record<string, CreditCatalogEntry> {
  const catalog: Record<string, CreditCatalogEntry> = {};

  for (const pack of ONE_TIME_PACKS) {
    catalog[pack.productId] = {
      credits: pack.credits,
      type: 'one-time',
      planTier: pack.planTier,
    };
    catalog[pack.id] = {
      credits: pack.credits,
      type: 'one-time',
      planTier: pack.planTier,
    };
  }

  for (const sub of SUBSCRIPTION_PLANS) {
    catalog[sub.productId] = {
      credits: sub.credits,
      type: 'subscription',
      planTier: sub.planTier,
    };
    catalog[sub.id] = {
      credits: sub.credits,
      type: 'subscription',
      planTier: sub.planTier,
    };
  }

  return catalog;
}

export async function POST(req: Request) {
  const body = await req.text();
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET || '';

  const headersObj: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    headersObj[key] = value;
  });

  let event: any;
  try {
    if (!webhookSecret) {
      return NextResponse.json(
        { error: 'POLAR_WEBHOOK_SECRET is not configured' },
        { status: 500 }
      );
    }
    event = validateEvent(body, headersObj, webhookSecret);
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      console.error('Polar webhook signature verification failed:', err.message);
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 403 });
    }
    console.error('Polar webhook parse error:', err);
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }

  const eventType = event?.type as string;
  const supportedEvents = new Set([
    'order.paid',
    'subscription.created',
    'subscription.renewed',
  ]);

  if (!supportedEvents.has(eventType)) {
    return NextResponse.json({ received: true, ignored: eventType });
  }

  const payload = event.data || {};
  const userId = payload.metadata?.userId as string | undefined;
  const productId = (payload.productId || payload.product_id || payload.product?.id) as
    | string
    | undefined;
  const catalog = getProductCatalog();
  const entry = productId ? catalog[productId] : undefined;

  if (!userId || !entry) {
    console.warn('Polar webhook missing userId or unmapped productId:', {
      eventType,
      userId,
      productId,
    });
    return NextResponse.json({ received: true, skipped: true });
  }

  const isSubscription =
    eventType === 'subscription.created' ||
    eventType === 'subscription.renewed' ||
    entry.type === 'subscription';

  const dedupKey = isSubscription
    ? `sub_${payload.id}_${payload.currentPeriodStart || payload.current_period_start || eventType}`
    : `ord_${payload.id}`;

  try {
    // Deduplicate by orderId / subscription period
    const existingSnap = await getDocs(
      query(collection(db, 'purchases'), where('dedupKey', '==', dedupKey))
    );
    if (!existingSnap.empty) {
      return NextResponse.json({ received: true, deduplicated: true });
    }

    const userRef = doc(db, 'users', userId);
    const purchaseRef = doc(collection(db, 'purchases'));

    // Next billing date for 0-day rollover subscriptions
    const nextPeriodEndRaw =
      payload.currentPeriodEnd ||
      payload.current_period_end ||
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const creditsExpiry = isSubscription ? new Date(nextPeriodEndRaw).toISOString() : undefined;

    const amountCents = Number(payload.totalAmount ?? payload.amount ?? 0);
    const amountUsd = amountCents > 0 ? amountCents / 100 : 0;

    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) {
        throw new Error(`User ${userId} not found in Firestore`);
      }

      const currentCredits = Number(userSnap.data().credits || 0);
      // One-time packs accumulate and never expire; subscriptions reset to plan allowance on renewal
      const nextCredits = isSubscription ? entry.credits : currentCredits + entry.credits;

      const userUpdate: Record<string, any> = {
        credits: nextCredits,
        plan: entry.planTier,
        totalSpent: increment(amountUsd),
      };

      if (creditsExpiry) {
        userUpdate.creditsExpiry = creditsExpiry;
      }
      if (payload.customerId || payload.customer_id) {
        userUpdate.polarCustomerId = payload.customerId || payload.customer_id;
      }

      tx.update(userRef, userUpdate);

      tx.set(purchaseRef, {
        userId,
        productId,
        polarOrderId: isSubscription ? undefined : payload.id,
        polarSubscriptionId: isSubscription ? payload.id : undefined,
        dedupKey,
        amount: amountUsd,
        credits: entry.credits,
        type: entry.type,
        createdAt: serverTimestamp(),
      });
    });

    return NextResponse.json({ received: true, credited: entry.credits });
  } catch (error) {
    console.error('Error processing Polar webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
