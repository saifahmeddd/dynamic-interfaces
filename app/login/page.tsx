'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
        setLoading(false);
      } else {
        router.push('/workspaces');
      }
    } catch (err) {
      console.error(err);
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  const handleAutofillDemo = () => {
    setEmail('demo@prism.pm');
    setPassword('prismdemo123');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-12">
      {/* Brand Icon */}
      <div className="mb-8 text-center flex flex-col items-center">
        <div className="flex items-center gap-2 mb-2">
          <LayoutGrid className="h-8 w-8 text-textprimary" />
          <span className="text-xl font-semibold text-textprimary tracking-tight">Prism</span>
        </div>
        <p className="text-xs text-textmuted">Role-Based Project Management</p>
      </div>

      <div className="w-full max-w-sm bg-surface border border-border rounded-xl p-8 flex flex-col">
        <h2 className="text-lg font-semibold text-textprimary mb-1">Welcome back</h2>
        <p className="text-xs text-textmuted mb-6">Sign in to access your workspaces</p>

        {error && (
          <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-textmuted uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              required
              className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-textmuted uppercase tracking-wider mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-9 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="relative flex py-4 items-center">
          <div className="flex-grow border-t border-border"></div>
          <span className="flex-shrink mx-4 text-[10px] text-textmuted uppercase tracking-wider">or</span>
          <div className="flex-grow border-t border-border"></div>
        </div>

        <button
          type="button"
          onClick={handleAutofillDemo}
          className="w-full h-9 border border-border hover:bg-border/30 text-textprimary text-xs font-semibold rounded-lg flex items-center justify-center transition-colors mb-6"
        >
          Autofill Demo Account
        </button>

        <p className="text-center text-xs text-textmuted">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="text-textprimary hover:underline font-medium">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
