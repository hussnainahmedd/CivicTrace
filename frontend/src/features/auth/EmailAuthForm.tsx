import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { isSupabaseConfigured, supabase } from '../../services/supabase';
import { useAuth } from '../../store/AuthContext';
import { navigateAfterSignIn } from './routeByRole';
import { writeRoleHint } from './roleCache';
import { useCountdown } from '../../hooks/useCountdown';
import OtpInput from '../../components/common/OtpInput';
import SimulatedMessage from '../../components/common/SimulatedMessage';
import {
    PASSWORD_RULES,
    validateEmail,
    validateOtp,
    validatePassword,
} from '../../utils/validators';
import {
    FieldError,
    FieldLabel,
    FormError,
    FormInfo,
    PrimaryButton,
    inputClass,
} from './authUi';

/*
  Email sign-in, both ways the owner chose:
  1) Email + password (sign in, or create an account)
  2) Email + one-time code sent to the inbox (passwordless)
  All fields are controlled components (Week 14) validated in real time
  with regular expressions (Week 6).
*/

type Mode = 'password' | 'otp';

function generateDemoCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function EmailAuthForm() {
  const navigate = useNavigate();
  const { demoMode, startDemoSession } = useAuth();

  const [mode, setMode] = useState<Mode>('password');

  // --- shared email field state ---
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const emailError = emailTouched ? validateEmail(email) : null;

  // --- password flow state ---
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [action, setAction] = useState<'signin' | 'signup'>('signin');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordInfo, setPasswordInfo] = useState<string | null>(null);
  const passwordErrorLive = passwordTouched
    ? action === 'signup'
      ? validatePassword(password)
      : password
        ? null
        : 'Password is required.'
    : null;

  // --- OTP flow state ---
  const [otpStep, setOtpStep] = useState<'email' | 'code'>('email');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [codeShake, setCodeShake] = useState(false);
  const resend = useCountdown(30);

  async function handlePasswordSubmit(event: React.FormEvent) {
    event.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);
    setPasswordError(null);
    setPasswordInfo(null);

    const emailProblem = validateEmail(email);
    const passwordProblem =
      action === 'signup'
        ? validatePassword(password)
        : password
          ? null
          : 'Password is required.';
    if (emailProblem || passwordProblem) return;

    setPasswordBusy(true);
    try {
      if (isSupabaseConfigured && supabase) {
        if (action === 'signup') {
          const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
          });
          if (error) throw error;
          if (!data.session) {
            setPasswordInfo(
              'Account created. Please confirm it from the email we just sent you, then sign in.',
            );
            setAction('signin');
            return;
          }
          // Brand-new accounts are always citizens (migration 001
          // default role), so the citizen dashboard is the right home.
          if (data.session?.user.id) {
            writeRoleHint(data.session.user.id, 'citizen');
          }
          navigate('/dashboard');
          return;
        }
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        // Read the role first — admins and officers land straight on
        // their own home instead of flashing the citizen dashboard.
        await navigateAfterSignIn(
          navigate,
          data.session?.access_token ?? null,
          data.session?.user.id ?? null,
        );
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 700));
      startDemoSession(email.trim(), 'password');
      navigate('/dashboard');
    } catch (err) {
      setPasswordError(
        err instanceof Error
          ? err.message
          : 'Sign-in failed. Please check your details and try again.',
      );
    } finally {
      setPasswordBusy(false);
    }
  }

  async function handleSendCode() {
    setEmailTouched(true);
    setOtpError(null);
    if (validateEmail(email)) return;

    setOtpBusy(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: true },
        });
        if (error) throw error;
        setDemoCode(null);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 600));
        setDemoCode(generateDemoCode());
      }
      setCode('');
      // The send really succeeded — show the checked "Sent" state
      // briefly, then move on to the code step.
      setOtpSent(true);
      resend.start();
      setTimeout(() => {
        setOtpStep('code');
        setOtpSent(false);
      }, 950);
    } catch (err) {
      setOtpError(
        err instanceof Error ? err.message : 'Could not send the code.',
      );
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleVerifyCode(event: React.FormEvent) {
    event.preventDefault();
    setOtpError(null);
    const codeProblem = validateOtp(code);
    if (codeProblem) {
      setOtpError(codeProblem);
      return;
    }

    setOtpBusy(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: code,
          type: 'email',
        });
        if (error) throw error;
        // Read the role first — admins and officers land straight on
        // their own home instead of flashing the citizen dashboard.
        await navigateAfterSignIn(
          navigate,
          data.session?.access_token ?? null,
          data.session?.user.id ?? null,
        );
      } else {
        await new Promise((resolve) => setTimeout(resolve, 600));
        if (code !== demoCode) {
          setCodeShake(true);
          setTimeout(() => setCodeShake(false), 400);
          setOtpError('That code does not match. Check the simulated email above and try again.');
          return;
        }
        startDemoSession(email.trim(), 'email-otp');
        navigate('/dashboard');
      }
    } catch (err) {
      setCodeShake(true);
      setTimeout(() => setCodeShake(false), 400);
      setOtpError(
        err instanceof Error
          ? 'That code is invalid or expired. Request a new one and try again.'
          : 'Verification failed.',
      );
    } finally {
      setOtpBusy(false);
    }
  }

  return (
    <div>
      {/* Password / OTP segmented toggle — spring pill (physics motion) */}
      <div
        className="mb-5 grid grid-cols-2 rounded-lg border border-line bg-white p-1"
        role="tablist"
        aria-label="Email sign-in method"
      >
        {(
          [
            { key: 'password', label: 'Password' },
            { key: 'otp', label: 'One-time code' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            role="tab"
            aria-selected={mode === tab.key}
            onClick={() => setMode(tab.key)}
            className={`relative rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              mode === tab.key ? 'text-white' : 'text-muted hover:text-ink'
            }`}
          >
            {mode === tab.key && (
              <motion.span
                layoutId="email-mode-pill"
                className="absolute inset-0 rounded-md bg-brand"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className={`relative z-10 inline-block ${mode === tab.key ? 'ct-hop' : ''}`}>{tab.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {mode === 'password' ? (
          <motion.form
            key="password"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.18 }}
            onSubmit={handlePasswordSubmit}
            noValidate
            className="space-y-4"
          >
            <div>
              <FieldLabel htmlFor="email-password">Email address</FieldLabel>
              <input
                id="email-password"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                className={inputClass(Boolean(emailError))}
              />
              <FieldError message={emailError} />
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-xs font-medium text-brand hover:text-brand-dark"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={
                  action === 'signup' ? 'new-password' : 'current-password'
                }
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setPasswordTouched(true)}
                className={inputClass(Boolean(passwordErrorLive))}
              />
              <FieldError message={passwordErrorLive} />
              {action === 'signup' && password.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {PASSWORD_RULES.map((rule) => {
                    const ok = rule.test(password);
                    return (
                      <li
                        key={rule.label}
                        className={`flex items-center gap-1.5 text-xs ${
                          ok ? 'text-brand-dark' : 'text-muted'
                        }`}
                      >
                        <span aria-hidden>{ok ? '✓' : '○'}</span>
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <FormError message={passwordError} />
            <FormInfo message={passwordInfo} />

            <PrimaryButton type="submit" loading={passwordBusy}>
              {action === 'signup' ? 'Create account' : 'Sign in'}
            </PrimaryButton>

            <p className="text-center text-sm text-muted">
              {action === 'signin' ? (
                <>
                  New to CivicTrace?{' '}
                  <button
                    type="button"
                    onClick={() => setAction('signup')}
                    className="ct-pen font-semibold text-brand hover:text-brand-dark"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setAction('signin')}
                    className="ct-pen font-semibold text-brand hover:text-brand-dark"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </motion.form>
        ) : (
          <motion.div
            key="otp"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18 }}
          >
            {otpStep === 'email' ? (
              <div className="space-y-4">
                <div>
                  <FieldLabel htmlFor="email-otp">Email address</FieldLabel>
                  <input
                    id="email-otp"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => setEmailTouched(true)}
                    className={inputClass(Boolean(emailError))}
                  />
                  <FieldError message={emailError} />
                  <p className="mt-2 text-xs text-muted">
                    No password needed — we email you a 6-digit code.
                  </p>
                </div>
                <FormError message={otpError} />
                <PrimaryButton
                  type="button"
                  loading={otpBusy}
                  sent={otpSent}
                  onClick={handleSendCode}
                >
                  {otpBusy
                    ? 'Sending…'
                    : otpSent
                      ? 'Sent'
                      : 'Email me a code'}
                </PrimaryButton>
              </div>
            ) : (
              <form onSubmit={handleVerifyCode} className="space-y-4" noValidate>
                <p className="text-sm text-muted">
                  We sent a 6-digit code to{' '}
                  <span className="font-semibold text-ink">
                    {email.trim()}
                  </span>
                  .{' '}
                  <button
                    type="button"
                    onClick={() => setOtpStep('email')}
                    className="ct-pen font-semibold text-brand hover:text-brand-dark"
                  >
                    Change email
                  </button>
                </p>
                {demoMode && demoCode && (
                  <SimulatedMessage
                    channel="email"
                    destination={email.trim()}
                    code={demoCode}
                  />
                )}
                <div>
                  <FieldLabel htmlFor="otp-digit-0">Verification code</FieldLabel>
                  <OtpInput
                    value={code}
                    onChange={setCode}
                    error={codeShake}
                    disabled={otpBusy}
                  />
                </div>
                <FormError message={otpError} />
                <PrimaryButton type="submit" loading={otpBusy}>
                  Verify and sign in
                </PrimaryButton>
                <p className="text-center text-sm text-muted">
                  {resend.isRunning ? (
                    <>Resend code in 0:{String(resend.secondsLeft).padStart(2, '0')}</>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendCode}
                      disabled={otpBusy || otpSent}
                      className="ct-pen font-semibold text-brand hover:text-brand-dark disabled:opacity-70"
                    >
                      {otpBusy ? (
                        'Sending…'
                      ) : otpSent ? (
                        <>
                          <span aria-hidden className="ct-sent-check">
                            ✓
                          </span>{' '}
                          Sent
                        </>
                      ) : (
                        'Resend code'
                      )}
                    </button>
                  )}
                </p>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
