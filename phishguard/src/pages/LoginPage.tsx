import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock, Mail, Shield, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin Account',
    role: 'Admin · Security Operations',
    email: 'admin@phishguard.demo',
    password: 'Admin@123',
  },
  {
    label: 'CSE Learner (Aarav Sharma)',
    role: 'Learner · CSE Department',
    email: 'aarav.cse@university.example',
    password: 'Learner@123',
  },
  {
    label: 'ECE Learner (Priya Menon)',
    role: 'Learner · ECE Department',
    email: 'priya.ece@university.example',
    password: 'Learner@123',
  },
  {
    label: 'Faculty Learner (Prof. Arvind Sen)',
    role: 'Learner · Faculty',
    email: 'prof.sen@university.example',
    password: 'Learner@123',
  },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleHint = searchParams.get('role');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin/dashboard' : '/inbox', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      showToast(`Signed in as ${loggedIn.full_name}`, 'success');
      navigate(loggedIn.role === 'admin' ? '/admin/dashboard' : '/inbox', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemoCredentials = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-5xl w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to PhishGuard Home</span>
        </Link>
      </div>

      <div className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Login Card */}
        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xl">
          <div className="flex items-center gap-2.5 text-slate-900">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
              <Shield className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold tracking-tight">PhishGuard</span>
          </div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            {roleHint === 'admin'
              ? 'Administrator Sign In'
              : roleHint === 'learner'
              ? 'Learner Portal Sign In'
              : 'Sign in to your account'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Enter your university or organization credentials to continue.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <div className="mt-1.5 relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@phishguard.demo"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="mt-1.5 relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
            <span>Controlled educational simulation environment. Accounts are managed by administrators.</span>
          </div>
        </div>

        {/* Demo Credentials Panel */}
        <div className="lg:col-span-6 rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 text-slate-100">
          <h2 className="text-lg font-bold text-white">Demo Credentials for Evaluation</h2>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Select any seeded account below to populate the sign-in form, or enter the credentials
            manually.
          </p>

          <div className="mt-6 space-y-3">
            {DEMO_ACCOUNTS.map((acct) => (
              <div
                key={acct.email}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">{acct.label}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{acct.role}</div>
                  <div className="mt-2 font-mono text-xs text-slate-200 space-y-0.5">
                    <div>Email: {acct.email}</div>
                    <div>Password: {acct.password}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => applyDemoCredentials(acct.email, acct.password)}
                  aria-label={`Fill credentials for ${acct.label}`}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-blue-300 border border-slate-700 hover:bg-slate-700 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0"
                >
                  Fill Credentials
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-5xl w-full mx-auto text-center text-xs text-slate-500">
        This is a controlled educational phishing simulation. No real credentials are collected.
      </div>
    </div>
  );
}
