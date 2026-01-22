import { NextRequest, NextResponse } from 'next/server';
import { createCheckoutSession, getCreatorMonthlyPriceId, getCreatorAnnualPriceId } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, email, planType = 'monthly' } = body;

    if (!userId || !email) {
      return NextResponse.json({ error: 'userId and email required' }, { status: 400 });
    }

    // Get appropriate price ID
    const priceId = planType === 'annual'
      ? getCreatorAnnualPriceId()
      : getCreatorMonthlyPriceId();

    if (!priceId) {
      return NextResponse.json(
        { error: 'Pricing not configured. Please try again later.' },
        { status: 503 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const checkoutUrl = await createCheckoutSession({
      userId,
      email,
      priceId,
      successUrl: `${appUrl}/account?checkout=success`,
      cancelUrl: `${appUrl}/pricing?checkout=cancelled`,
    });

    if (!checkoutUrl) {
      return NextResponse.json(
        { error: 'Failed to create checkout session' },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: checkoutUrl });
  } catch (error) {
    console.error('Error creating checkout session:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
