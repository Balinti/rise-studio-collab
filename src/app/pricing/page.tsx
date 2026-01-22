'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';

// Check for price IDs at runtime
const hasMonthlyPrice = typeof window !== 'undefined'
  ? !!process.env.NEXT_PUBLIC_STRIPE_CREATOR_MONTHLY_PRICE_ID
  : false;
const hasAnnualPrice = typeof window !== 'undefined'
  ? !!process.env.NEXT_PUBLIC_STRIPE_CREATOR_ANNUAL_PRICE_ID
  : false;
const hasPricing = hasMonthlyPrice || hasAnnualPrice;

function PricingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  const cancelled = searchParams?.get('checkout') === 'cancelled';

  const handleUpgrade = async () => {
    if (!isAuthenticated || !user) {
      // Trigger sign in
      alert('Please sign in first to upgrade');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email,
          planType: billingCycle,
        }),
      });

      const data = await res.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to start checkout');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-16">
      <div className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Simple, transparent pricing
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Start free with local projects. Upgrade to sync, share, and collaborate with your team.
          </p>
        </div>

        {cancelled && (
          <div className="mb-8 p-4 bg-amber-50 border border-amber-200 rounded-xl text-center">
            <p className="text-amber-800">Checkout was cancelled. Feel free to try again when you&apos;re ready.</p>
          </div>
        )}

        {/* Billing Toggle */}
        {hasPricing && hasMonthlyPrice && hasAnnualPrice && (
          <div className="flex justify-center mb-8">
            <div className="bg-gray-100 p-1 rounded-xl inline-flex">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  billingCycle === 'annual'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Annual
                <span className="ml-1 text-xs text-green-600">(Save 20%)</span>
              </button>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Free Plan */}
          <div className="bg-white border border-gray-200 rounded-2xl p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Free</h2>
            <p className="text-gray-600 mb-6">Perfect for trying out Session Handoff</p>

            <div className="mb-6">
              <span className="text-4xl font-bold text-gray-900">$0</span>
              <span className="text-gray-500">/month</span>
            </div>

            <ul className="space-y-3 mb-8">
              <PricingFeature included>1 active project</PricingFeature>
              <PricingFeature included>2 review links per month</PricingFeature>
              <PricingFeature included>2GB storage</PricingFeature>
              <PricingFeature included>Waveform review</PricingFeature>
              <PricingFeature included>Timecoded comments</PricingFeature>
              <PricingFeature included>Revision tasks</PricingFeature>
              <PricingFeature>Remove branding</PricingFeature>
              <PricingFeature>Unlimited projects</PricingFeature>
            </ul>

            <button
              onClick={() => router.push('/app')}
              className="w-full py-3 px-4 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
            >
              Get Started Free
            </button>
          </div>

          {/* Creator Plan */}
          <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl p-8 text-white relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-medium">
              Popular
            </div>

            <h2 className="text-xl font-semibold mb-2">Creator</h2>
            <p className="text-indigo-100 mb-6">For professionals and teams</p>

            <div className="mb-6">
              <span className="text-4xl font-bold">
                {billingCycle === 'annual' ? '$8' : '$10'}
              </span>
              <span className="text-indigo-200">/month</span>
              {billingCycle === 'annual' && (
                <span className="block text-sm text-indigo-200 mt-1">
                  Billed annually ($96/year)
                </span>
              )}
            </div>

            <ul className="space-y-3 mb-8">
              <PricingFeature included light>Unlimited active projects</PricingFeature>
              <PricingFeature included light>Unlimited review links</PricingFeature>
              <PricingFeature included light>50GB storage</PricingFeature>
              <PricingFeature included light>Waveform review</PricingFeature>
              <PricingFeature included light>Timecoded comments</PricingFeature>
              <PricingFeature included light>Revision tasks</PricingFeature>
              <PricingFeature included light>Remove branding</PricingFeature>
              <PricingFeature included light>Priority support</PricingFeature>
            </ul>

            {hasPricing ? (
              <button
                onClick={handleUpgrade}
                disabled={loading}
                className="w-full py-3 px-4 bg-white text-indigo-600 rounded-xl font-medium hover:bg-indigo-50 transition-colors disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Upgrade to Creator'}
              </button>
            ) : (
              <div className="w-full py-3 px-4 bg-white/20 rounded-xl text-center text-sm">
                Pricing coming soon
              </div>
            )}
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-16 max-w-2xl mx-auto">
          <h3 className="text-xl font-semibold text-gray-900 mb-6 text-center">
            Frequently Asked Questions
          </h3>

          <div className="space-y-4">
            <FAQItem question="Can I use Session Handoff without an account?">
              Yes! You can create local projects, add versions, comments, and tasks without signing up.
              Your data is stored in your browser. Sign in to sync to the cloud and access from anywhere.
            </FAQItem>

            <FAQItem question="What happens when I hit my free plan limits?">
              You can continue using local projects without limits. Cloud features like hosting bundles,
              creating review links, and syncing across devices are limited on the free plan.
            </FAQItem>

            <FAQItem question="Can I cancel my subscription anytime?">
              Yes, you can cancel anytime from your account settings. You&apos;ll keep access to Creator
              features until the end of your billing period.
            </FAQItem>

            <FAQItem question="What audio formats are supported?">
              We support MP3, WAV, FLAC, and OGG files. The waveform player works best with MP3 and WAV.
            </FAQItem>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <PricingContent />
    </Suspense>
  );
}

function PricingFeature({
  children,
  included = false,
  light = false,
}: {
  children: React.ReactNode;
  included?: boolean;
  light?: boolean;
}) {
  return (
    <li className="flex items-center gap-2">
      {included ? (
        <svg className={`w-5 h-5 ${light ? 'text-indigo-200' : 'text-green-500'}`} fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
      ) : (
        <svg className="w-5 h-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      )}
      <span className={light ? 'text-white' : included ? 'text-gray-900' : 'text-gray-400'}>
        {children}
      </span>
    </li>
  );
}

function FAQItem({ question, children }: { question: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <h4 className="font-medium text-gray-900 mb-2">{question}</h4>
      <p className="text-gray-600 text-sm">{children}</p>
    </div>
  );
}
