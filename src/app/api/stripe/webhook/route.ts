import { NextRequest, NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
import { getSupabaseServerClient } from '@/lib/supabaseAppServer';
import Stripe from 'stripe';

interface SubscriptionData {
  id: string;
  status: string;
  customer: string | Stripe.Customer | Stripe.DeletedCustomer;
  current_period_end: number;
  metadata?: Stripe.Metadata;
  items: {
    data: Array<{
      price: {
        id: string;
      };
    }>;
  };
}

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const supabase = getSupabaseServerClient();

  // Always return 200 to prevent retries, even on errors
  const successResponse = () => NextResponse.json({ received: true });

  if (!stripe || !supabase) {
    console.warn('Stripe or Supabase not configured, webhook ignored');
    return successResponse();
  }

  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    let event: Stripe.Event;

    // Verify webhook signature if secret is configured
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (webhookSecret && signature) {
      try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      } catch (err) {
        console.error('Webhook signature verification failed:', err);
        return successResponse();
      }
    } else {
      // Parse event without verification (development mode)
      event = JSON.parse(body);
    }

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;

        // Check if this is for our app
        if (session.metadata?.app_name !== 'rise-studio-collab') {
          console.log('Webhook for different app, ignoring');
          return successResponse();
        }

        const userId = session.metadata?.user_id;
        if (!userId) {
          console.error('No user_id in session metadata');
          return successResponse();
        }

        // Get subscription details
        const subscriptionId = session.subscription as string;
        if (subscriptionId) {
          const subscriptionResponse = await stripe.subscriptions.retrieve(subscriptionId);
          const subscription = subscriptionResponse as unknown as SubscriptionData;

          await supabase.from('subscriptions').upsert({
            user_id: userId,
            stripe_customer_id: session.customer as string,
            stripe_subscription_id: subscriptionId,
            status: subscription.status,
            price_id: subscription.items.data[0]?.price.id,
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id',
          });
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as unknown as SubscriptionData;

        // Check if this is for our app
        if (subscription.metadata?.app_name !== 'rise-studio-collab') {
          console.log('Webhook for different app, ignoring');
          return successResponse();
        }

        const userId = subscription.metadata?.user_id;
        if (!userId) {
          // Try to find by stripe_subscription_id
          const { data: existingSub } = await supabase
            .from('subscriptions')
            .select('user_id')
            .eq('stripe_subscription_id', subscription.id)
            .single();

          if (existingSub) {
            await supabase.from('subscriptions').update({
              status: subscription.status,
              price_id: subscription.items.data[0]?.price.id,
              current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
              updated_at: new Date().toISOString(),
            }).eq('user_id', existingSub.user_id);
          }
        } else {
          await supabase.from('subscriptions').upsert({
            user_id: userId,
            stripe_customer_id: subscription.customer as string,
            stripe_subscription_id: subscription.id,
            status: subscription.status,
            price_id: subscription.items.data[0]?.price.id,
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id',
          });
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as unknown as SubscriptionData;

        // Find and update subscription by stripe_subscription_id
        await supabase.from('subscriptions').update({
          status: 'canceled',
          updated_at: new Date().toISOString(),
        }).eq('stripe_subscription_id', subscription.id);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return successResponse();
  } catch (error) {
    console.error('Webhook error:', error);
    // Always return 200 to prevent retries
    return successResponse();
  }
}
