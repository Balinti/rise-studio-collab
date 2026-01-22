'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import GoogleAuth from './GoogleAuth';
import { useAuth } from './AuthProvider';

export default function Header() {
  const pathname = usePathname();
  const { setUser } = useAuth();

  // Don't show header on public review pages (cleaner experience)
  const isReviewPage = pathname?.startsWith('/v/');

  const navItems = [
    { href: '/app', label: 'Workspace' },
    { href: '/projects', label: 'Projects' },
    { href: '/pricing', label: 'Pricing' },
  ];

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <span className="font-semibold text-gray-900 hidden sm:inline">Session Handoff</span>
          </Link>

          {!isReviewPage && (
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    pathname === item.href
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-4">
          {isReviewPage && (
            <span className="text-sm text-gray-500">Review Mode</span>
          )}
          <GoogleAuth onAuthChange={setUser} />
        </div>
      </div>
    </header>
  );
}
