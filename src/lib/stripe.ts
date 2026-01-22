// Stripe configuration and helpers
import Stripe from 'stripe';

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (stripeInstance) return stripeInstance;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    console.warn('STRIPE_SECRET_KEY not configured. Stripe features disabled.');
    return null;
  }

  stripeInstance = new Stripe(secretKey);

  return stripeInstance;
}

export function hasStripeConfig(): boolean {
  return !!process.env.STRIPE_SECRET_KEY;
}

export function getCreatorMonthlyPriceId(): string | null {
  return process.env.NEXT_PUBLIC_STRIPE_CREATOR_MONTHLY_PRICE_ID || null;
}

export function getCreatorAnnualPriceId(): string | null {
  return process.env.NEXT_PUBLIC_STRIPE_CREATOR_ANNUAL_PRICE_ID || null;
}

export function hasCreatorPrices(): boolean {
  return !!(getCreatorMonthlyPriceId() || getCreatorAnnualPriceId());
}

export interface CreateCheckoutParams {
  userId: string;
  email: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
}

export async function createCheckoutSession(params: CreateCheckoutParams): Promise<string | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  try {
    const session = await stripe.checkout.sessions.create({
      customer_email: params.email,
      payment_method_types: ['card'],
      line_items: [
        {
          price: params.priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      metadata: {
        user_id: params.userId,
        app_name: 'rise-studio-collab',
      },
      subscription_data: {
        metadata: {
          user_id: params.userId,
          app_name: 'rise-studio-collab',
        },
      },
    });

    return session.url;
  } catch (error) {
    console.error('Error creating checkout session:', error);
    return null;
  }
}

export async function createBillingPortalSession(
  customerId: string,
  returnUrl: string
): Promise<string | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return session.url;
  } catch (error) {
    console.error('Error creating billing portal session:', error);
    return null;
  }
}
