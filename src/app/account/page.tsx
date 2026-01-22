'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';

function AccountContent() {
  const searchParams = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const [subscription, setSubscription] = useState<{
    status: string;
    price_id: string;
    current_period_end: string;
  } | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);

  const checkoutSuccess = searchParams?.get('checkout') === 'success';

  useEffect(() => {
    if (isAuthenticated && user) {
      // Fetch subscription status
      fetch(`/api/subscription?userId=${user.id}`)
        .then(res => res.json())
        .then(data => {
          if (data.subscription) {
            setSubscription(data.subscription);
          }
        })
        .catch(console.error);
    }
  }, [isAuthenticated, user]);

  const handleManageBilling = async () => {
    if (!user) return;

    setPortalLoading(true);
    try {
      const res = await fetch('/api/stripe/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });

      const data = await res.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to open billing portal');
      }
    } catch (error) {
      console.error('Billing portal error:', error);
      alert('Failed to open billing portal');
    } finally {
      setPortalLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Sign in required</h1>
          <p className="text-gray-600 mb-4">Please sign in to view your account.</p>
          <Link href="/" className="text-indigo-600 hover:text-indigo-700">
            ← Back to home
          </Link>
        </div>
      </div>
    );
  }

  const isActive = subscription?.status === 'active';
  const periodEnd = subscription?.current_period_end
    ? new Date(subscription.current_period_end).toLocaleDateString()
    : null;

  return (
    <div className="min-h-screen bg-gray-50 py-16">
      <div className="max-w-2xl mx-auto px-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Account</h1>

        {checkoutSuccess && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl">
            <p className="text-green-800">
              Thanks for subscribing! Your account has been upgraded.
            </p>
          </div>
        )}

        {/* Profile */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-sm text-gray-500 mb-1">Email</label>
              <p className="text-gray-900">{user?.email}</p>
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-1">User ID</label>
              <p className="text-gray-600 text-sm font-mono">{user?.id}</p>
            </div>
          </div>
        </div>

        {/* Subscription */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Subscription</h2>

          {isActive ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-sm font-medium">
                  Active
                </span>
                <span className="text-gray-900">Creator Plan</span>
              </div>
              {periodEnd && (
                <p className="text-sm text-gray-600">
                  Your subscription renews on {periodEnd}
                </p>
              )}
              <button
                onClick={handleManageBilling}
                disabled={portalLoading}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 disabled:opacity-50"
              >
                {portalLoading ? 'Loading...' : 'Manage Billing'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-sm font-medium">
                  Free Plan
                </span>
              </div>
              <p className="text-sm text-gray-600">
                Upgrade to Creator for unlimited projects, review links, and more storage.
              </p>
              <Link
                href="/pricing"
                className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
              >
                View Plans
              </Link>
            </div>
          )}
        </div>

        {/* Usage */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Usage</h2>
          <div className="space-y-4">
            <UsageBar
              label="Storage"
              used={0}
              limit={isActive ? 50 * 1024 * 1024 * 1024 : 2 * 1024 * 1024 * 1024}
              unit="GB"
            />
            <UsageBar
              label="Review Links (this month)"
              used={0}
              limit={isActive ? Infinity : 2}
              unit=""
            />
            <UsageBar
              label="Active Projects"
              used={0}
              limit={isActive ? Infinity : 1}
              unit=""
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <AccountContent />
    </Suspense>
  );
}

function UsageBar({
  label,
  used,
  limit,
  unit,
}: {
  label: string;
  used: number;
  limit: number;
  unit: string;
}) {
  const percentage = limit === Infinity ? 0 : Math.min((used / limit) * 100, 100);
  const formatValue = (value: number) => {
    if (unit === 'GB') {
      return `${(value / (1024 * 1024 * 1024)).toFixed(1)} ${unit}`;
    }
    return limit === Infinity ? 'Unlimited' : `${value}`;
  };

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="text-gray-900">
          {unit === 'GB' ? formatValue(used) : used}
          {' / '}
          {limit === Infinity ? 'Unlimited' : (unit === 'GB' ? formatValue(limit) : limit)}
        </span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            percentage > 80 ? 'bg-red-500' : percentage > 50 ? 'bg-amber-500' : 'bg-green-500'
          }`}
          style={{ width: `${Math.max(percentage, 2)}%` }}
        />
      </div>
    </div>
  );
}
