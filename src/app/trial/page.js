'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import styles from './page.module.css';

export default function TrialSignupPage() {
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [isMnpRef, setIsMnpRef] = useState(false);
  const [waiverAccepted, setWaiverAccepted] = useState(false);
  const [showFullWaiver, setShowFullWaiver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Capture partner/facility referral code from QR code URL (e.g., /trial?ref=mnp)
    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = (params.get('ref') || params.get('partner') || '').trim().toUpperCase();
      if (refParam) {
        setReferralCode(refParam);
        localStorage.setItem('sfl_referral_source', refParam);
        if (refParam === 'MNP' || refParam.startsWith('MNP')) {
          setIsMnpRef(true);
        }
      } else {
        const savedRef = localStorage.getItem('sfl_referral_source');
        if (savedRef) {
          setReferralCode(savedRef);
          if (savedRef.toUpperCase().startsWith('MNP')) {
            setIsMnpRef(true);
          }
        }
      }
    } catch {
      // ignore
    }

    const checkSession = async () => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        window.location.href = '/dashboard';
      }
    };
    checkSession();
  }, []);

  const handleStartTrial = async (e) => {
    e.preventDefault();
    if (!waiverAccepted) {
      setError('Please review and accept the Health Clearance & Liability Waiver to start your free trial.');
      return;
    }

    setLoading(true);
    setError(null);

    const normalizedRef = referralCode.trim().toUpperCase();

    try {
      const res = await fetch('/api/trial-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          email,
          password,
          waiverAccepted,
          referralSource: normalizedRef || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not start trial.');
        setLoading(false);
        return;
      }

      // Immediately sign in with the newly created credentials
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      window.location.href = '/dashboard?trial=started';
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleBuyFullProgramNow = async () => {
    setCheckoutLoading(true);
    const normalizedRef = referralCode.trim().toUpperCase();
    try {
      const res = await fetch('/api/checkout-program', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referralSource: normalizedRef || null }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        window.location.href =
          'https://www.drrosannewoods.com/get-started';
      }
    } catch {
      window.location.href =
        'https://www.drrosannewoods.com/get-started';
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.container}>
        <div className={styles.brandHeader}>
          <span className={styles.trialBadge}>7-DAY FREE APP TRIAL • NO CARD REQUIRED</span>
          {isMnpRef && (
            <div className={styles.partnerBanner}>
              🏋️ Welcome, MNP Member! Includes our Gym Machines &amp; Free Weights tracks. Use code <strong>MNP</strong> at upgrade checkout if applicable.
            </div>
          )}
          <h1>Experience Strength for Life Free for 7 Days</h1>
          <p>
            Test-drive Week 1 of the Strength for Life protocol, log your workouts, and use the Daily Readiness Audit—completely free for 7 days.
          </p>
        </div>

        <form onSubmit={handleStartTrial} className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="firstName">Your First Name</label>
            <input
              id="firstName"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g., Alex"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="password">Create a Password (6+ characters)</label>
            <input
              id="password"
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create your password"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="referralCode">
              Gym / Partner Referral Code <span style={{ fontWeight: 400, opacity: 0.75 }}>(Optional)</span>
            </label>
            <input
              id="referralCode"
              type="text"
              value={referralCode}
              onChange={(e) => {
                const val = e.target.value;
                setReferralCode(val);
                setIsMnpRef(val.trim().toUpperCase().startsWith('MNP'));
              }}
              placeholder="e.g., MNP"
            />
          </div>

          {/* Mandatory Health Clearance & Liability Waiver */}
          <div className={styles.waiverBox}>
            <label className={styles.waiverLabel}>
              <input
                type="checkbox"
                checked={waiverAccepted}
                onChange={(e) => setWaiverAccepted(e.target.checked)}
                required
                className={styles.waiverCheckbox}
              />
              <span>
                <strong>Health Clearance &amp; Liability Waiver (Required):</strong>{' '}
                I confirm that I am medically cleared to participate in physical exercise, assume full responsibility for my workouts, and understand that <em>Strength for Life</em> is an independent digital program operated by Dr. Rosanne Woods (not affiliated with, operated, or supervised by any gym or recreation facility where I choose to train).{' '}
                <button
                  type="button"
                  className={styles.waiverToggleLink}
                  onClick={() => setShowFullWaiver((prev) => !prev)}
                >
                  {showFullWaiver ? 'Hide full waiver' : 'Read full waiver'}
                </button>
              </span>
            </label>

            {showFullWaiver && (
              <div className={styles.fullWaiverText}>
                <p>
                  <strong>1. Independent Digital Program:</strong> Strength for Life is an independent online fitness and educational coaching platform operated solely by Dr. Rosanne Woods Professional Corporation. It is not owned, operated, supervised, or guaranteed by MNP Community &amp; Sport Centre or any other fitness facility where you may perform these workouts.
                </p>
                <p>
                  <strong>2. Medical Clearance &amp; Physical Readiness (PAR-Q+):</strong> You affirm that you are in suitable physical condition to engage in resistance and cardiovascular training, or that you have obtained clearance from a qualified healthcare professional. You agree to listen to your body, modify movements as needed, and stop exercising immediately if you experience sharp pain, dizziness, chest pain, or shortness of breath.
                </p>
                <p>
                  <strong>3. Voluntary Assumption of Risk &amp; Release of Liability:</strong> Physical exercise carries inherent risks of injury. By checking this box and accessing this program, you voluntarily assume all risks associated with your participation and release and hold harmless Dr. Rosanne Woods Professional Corporation, its representatives, and any third-party gym or facility where you perform these exercises from any claims, injuries, or damages arising out of your self-directed use of this app.
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={loading || !waiverAccepted}
          >
            {loading ? 'Creating Your Free Trial...' : 'Start My 7-Day Free Trial →'}
          </button>

          <ul className={styles.perksList}>
            <li>✓ Instant access to Week 1 Workouts, Exercise Demos &amp; Weight Tracking</li>
            <li>✓ Full Daily Readiness &amp; Recovery Audit</li>
            <li>✓ No credit card required today — upgrade anytime for $297 CAD</li>
          </ul>

          {error && <div className={styles.errorMessage}>{error}</div>}
        </form>

        <div className={styles.divider}>
          <span>OR</span>
        </div>

        <div className={styles.secondaryBox}>
          <p className={styles.secondaryText}>
            Want immediate access to all 12 Weeks, Cardiorespiratory Training, Flexibility/Mobility Training &amp; the Recovery Vault?
          </p>
          <button
            type="button"
            onClick={handleBuyFullProgramNow}
            disabled={checkoutLoading}
            className={styles.secondaryButton}
          >
            {checkoutLoading
              ? 'Opening Secure Checkout...'
              : 'Unlock Full 12-Week Program Right Away ($297 CAD)'}
          </button>
        </div>

        <div className={styles.footerLinks}>
          Already have an account? <Link href="/login">Member Login</Link>
        </div>
        <p className={styles.independentDisclaimer}>
          Strength for Life is an independent digital training platform operated by Dr. Rosanne Woods Professional Corporation.
        </p>
      </div>
    </div>
  );
}
