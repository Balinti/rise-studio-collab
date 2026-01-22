'use client';

import { useRouter } from 'next/navigation';

interface UpgradeCTAProps {
  message?: string;
  compact?: boolean;
}

export default function UpgradeCTA({
  message = 'Upgrade to unlock unlimited projects, review links, and storage.',
  compact = false
}: UpgradeCTAProps) {
  const router = useRouter();

  if (compact) {
    return (
      <button
        onClick={() => router.push('/pricing')}
        className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
      >
        Upgrade →
      </button>
    );
  }

  return (
    <div className="p-4 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl text-white">
      <p className="text-sm mb-3">{message}</p>
      <button
        onClick={() => router.push('/pricing')}
        className="px-4 py-2 bg-white text-indigo-600 rounded-lg font-medium text-sm hover:bg-indigo-50 transition-colors"
      >
        View Plans
      </button>
    </div>
  );
}
