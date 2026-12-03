'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { 
  Repeat, 
  Lock, 
  User as UserIcon, 
  Eye, 
  EyeOff, 
  ArrowRight,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  X
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { authenticateUser, resetAccountPassword } from '@/lib/auth';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export default function SignInPage() {
  const router = useRouter();
  const { setCurrentUser } = useAppStore();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const emailParam = params.get('email');
      if (emailParam) {
        setIdentifier(emailParam);
      }
    }
  }, []);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleSendResetLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    const trimmed = forgotEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setResetError('Please enter a valid registered email address.');
      return;
    }

    setIsSendingReset(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResetSent(true);
      } else {
        setResetError(data.error || 'Failed to send password reset email. Please try again.');
      }
    } catch {
      setResetError('Network error while sending reset link. Please check your connection.');
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    let user = authenticateUser(identifier, password);

    // Cross-device password reset sync: if user reset password on another browser/device,
    // verify against the server reset store and sync into this browser's account store.
    if (!user && identifier.includes('@')) {
      try {
        const res = await fetch('/api/auth/verify-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: identifier.trim(), password }),
        });
        const data = await res.json();
        if (res.ok && data.valid) {
          resetAccountPassword(identifier.trim(), password);
          user = authenticateUser(identifier, password);
        }
      } catch {
        // fallback to normal invalid credentials message
      }
    }

    if (!user) {
      setErrorMessage('Invalid username/email or password. Only registered users who have created an account can sign in.');
      setIsSubmitting(false);
      return;
    }

    setCurrentUser(user);
    setIsSubmitting(false);
    router.push('/');
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center bg-background relative overflow-hidden">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-accent-sage/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-primary-soft rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full bg-surface rounded-2xl border border-border p-8 shadow-elevated space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <Link href="/" className="inline-flex flex-col items-center group">
            <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-soft border border-border bg-surface-secondary p-1 mb-1 group-hover:scale-105 transition">
              <Image
                src="/logo.png"
                alt="PunarNova Logo"
                width={56}
                height={56}
                className="w-full h-full object-contain rounded-xl"
                priority
              />
            </div>
            <div className="leading-tight">
              <span className="text-xl font-bold font-heading tracking-tight text-heading">
                Punar<span className="text-primary ml-0.5">Nova</span>
              </span>
              <span className="text-[10px] block text-muted font-medium tracking-wider uppercase">
                Reuse More. Waste Less.
              </span>
            </div>
          </Link>
          <h1 className="text-2xl font-bold font-heading text-heading">Sign In to Your Account</h1>
          <p className="text-xs text-muted">
            Enter the credentials created during registration.
          </p>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="p-3.5 bg-red-500/10 border border-error/30 text-error text-xs rounded-xl font-medium">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSignIn} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-heading mb-1">
              Email Address or Username
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="e.g. yourname@iitb.ac.in or admin@punarnova.in"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-background text-heading focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
              <UserIcon className="w-4 h-4 text-muted absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="font-semibold text-heading">Password</label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-[11px] text-primary hover:underline font-semibold"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Enter your account password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-border bg-background text-heading focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
              <Lock className="w-4 h-4 text-muted absolute left-3 top-3" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-muted hover:text-heading"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center space-x-2 text-[11px] text-body cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded accent-primary"
              />
              <span>Remember me on this browser</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold rounded-xl text-sm transition shadow-soft flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <span>Verifying Credentials...</span>
            ) : (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Administrator Credentials Card */}
        <div className="p-4 bg-surface-secondary border border-border rounded-2xl text-[11px] text-body space-y-1.5">
          <p className="font-semibold text-primary flex items-center">
            <ShieldCheck className="w-4 h-4 mr-1" />
            Administrator Demo Credentials:
          </p>
          <div className="font-mono text-[10px] bg-surface p-2.5 rounded-xl border border-border space-y-0.5">
            <div><span className="text-muted">Email:</span> <span className="text-heading font-semibold select-all">admin@punarnova.in</span></div>
            <div><span className="text-muted">Password:</span> <span className="text-heading font-semibold select-all">Admin@PunarNova2026</span></div>
          </div>
          <p className="text-[10px] text-muted pt-0.5">
            Students: Please sign up with your college email to create your personal account.
          </p>
        </div>

        <div className="text-center text-xs text-muted pt-1">
          New student on campus?{' '}
          <Link href="/auth/signup" className="text-primary font-semibold hover:underline ml-1">
            Create an Account with Email OTP
          </Link>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-surface rounded-2xl max-w-sm w-full p-6 shadow-elevated relative text-xs space-y-4 border border-border">
            <button
              onClick={() => {
                setShowForgotModal(false);
                setResetSent(false);
                setResetError('');
              }}
              className="absolute top-4 right-4 text-muted hover:text-heading"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-semibold font-heading text-heading text-base">Reset Account Password</h3>
            {resetSent ? (
              <div className="space-y-3 text-center py-2">
                <p className="text-primary font-semibold bg-primary-soft p-3.5 rounded-xl border border-primary/25 leading-relaxed">
                  A password reset link has been sent to <strong>{forgotEmail}</strong>. Please check your inbox and click the link to set a new password.
                </p>
                <button
                  onClick={() => {
                    setShowForgotModal(false);
                    setResetSent(false);
                    setForgotEmail('');
                  }}
                  className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary-hover transition"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendResetLink} className="space-y-3">
                <p className="text-muted">
                  Enter your registered email address to receive a secure password reset link.
                </p>
                {resetError && (
                  <div className="p-2.5 bg-red-500/10 border border-error/30 text-error rounded-xl text-[11px] font-medium">
                    {resetError}
                  </div>
                )}
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Enter your registered email..."
                  className="w-full p-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-heading"
                />
                <button
                  type="submit"
                  disabled={isSendingReset}
                  className="w-full py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl font-semibold transition shadow-soft disabled:opacity-50"
                >
                  {isSendingReset ? 'Sending Reset Link...' : 'Send Reset Link'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
