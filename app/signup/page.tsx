'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { error, data } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        setError(error.message);
        setLoading(false);
      } else if (data?.user) {
        // Automatically sign in if auto-confirmed
        await supabase.auth.signInWithPassword({ email, password });
        router.push('/workspaces');
      } else {
        setError('Signup complete. Please check your email for confirmation link.');
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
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
        <h2 className="text-lg font-semibold text-textprimary mb-1">Create an account</h2>
        <p className="text-xs text-textmuted mb-6">Start managing your projects cleanly</p>

        {error && (
          <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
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

          <div>
            <label className="block text-[11px] font-semibold text-textmuted uppercase tracking-wider mb-1.5">
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-9 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98] mt-2"
          >
            {loading ? 'Registering...' : 'Sign up'}
          </button>
        </form>

        <p className="text-center text-xs text-textmuted mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-textprimary hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
