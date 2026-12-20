import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../../services/supabase';
import { useAuth } from '../../store/AuthContext';
import { navigateAfterSignIn } from './routeByRole';
import { useCountdown } from '../../hooks/useCountdown';
import OtpInput from '../../components/common/OtpInput';
import SimulatedMessage from '../../components/common/SimulatedMessage';
import {
    formatPkPhone,
    toE164Pk,
    validateOtp,
    validatePkPhone,
} from '../../utils/validators';
import {
    FieldError,
    FieldLabel,
    FormError,
    PrimaryButton,
    inputClass,
} from './authUi';

/*
  Phone sign-in — mobile number + SMS one-time code.
  The most citizen-friendly method in Pakistan: the number is validated
  in real time with a regex and formatted as 0300 1234567 while typing
  (Week 6 + Week 14). Real SMS delivery needs an SMS provider connected
  to the Supabase project (e.g. Twilio); until then, demo mode shows a
  clearly labelled simulated SMS.
*/

function generateDemoCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function PhoneAuthForm() {
  const navigate = useNavigate();
  const { demoMode, startDemoSession } = useAuth();

  const [phone, setPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const phoneError = phoneTouched ? validatePkPhone(phone) : null;

  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeShake, setCodeShake] = useState(false);
  const resend = useCountdown(30);

  async function handleSendCode() {
    setPhoneTouched(true);
    setError(null);
    if (validatePkPhone(phone)) return;

    setBusy(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: sendError } = await supabase.auth.signInWithOtp({
          phone: toE164Pk(phone),
        });
        if (sendError) throw sendError;
        setDemoCode(null);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 600));
        setDemoCode(generateDemoCode());
      }
      setCode('');
      // The send really succeeded — checked "Sent" state, then code step.
      setSent(true);
      resend.start();
      setTimeout(() => {
        setStep('code');
        setSent(false);
      }, 950);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not send the SMS code. ${err.message}`
          : 'Could not send the SMS code.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyCode(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const codeProblem = validateOtp(code);
    if (codeProblem) {
      setError(codeProblem);
      return;
    }

    setBusy(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          phone: toE164Pk(phone),
          token: code,
          type: 'sms',
        });
        if (verifyError) throw verifyError;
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
          setError('That code does not match. Check the simulated SMS above and try again.');
          return;
        }
        startDemoSession(toE164Pk(phone), 'phone-otp');
        navigate('/dashboard');
      }
    } catch {
      setCodeShake(true);
      setTimeout(() => setCodeShake(false), 400);
      setError('That code is invalid or expired. Request a new one and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (step === 'phone') {
    return (
      <div className="space-y-4">
        <div>
          <FieldLabel htmlFor="phone">Mobile number</FieldLabel>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="0300 1234567"
            value={phone}
            onChange={(e) => setPhone(formatPkPhone(e.target.value))}
            onBlur={() => setPhoneTouched(true)}
            className={inputClass(Boolean(phoneError))}
          />
          <FieldError message={phoneError} />
          <p className="mt-2 text-xs text-muted">
            We text you a 6-digit code — no password to remember.
          </p>
        </div>
        <FormError message={error} />
        <PrimaryButton
          type="button"
          loading={busy}
          sent={sent}
          onClick={handleSendCode}
        >
          {busy ? 'Sending…' : sent ? 'Sent' : 'Text me a code'}
        </PrimaryButton>
      </div>
    );
  }

  return (
    <form onSubmit={handleVerifyCode} className="space-y-4" noValidate>
      <p className="text-sm text-muted">
        We sent a 6-digit code to{' '}
        <span className="font-semibold text-ink">{formatPkPhone(phone)}</span>.{' '}
        <button
          type="button"
          onClick={() => setStep('phone')}
          className="ct-pen font-semibold text-brand hover:text-brand-dark"
        >
          Change number
        </button>
      </p>
      {demoMode && demoCode && (
        <SimulatedMessage
          channel="sms"
          destination={formatPkPhone(phone)}
          code={demoCode}
        />
      )}
      <div>
        <FieldLabel htmlFor="otp-digit-0">Verification code</FieldLabel>
        <OtpInput
          value={code}
          onChange={setCode}
          error={codeShake}
          disabled={busy}
        />
      </div>
      <FormError message={error} />
      <PrimaryButton type="submit" loading={busy}>
        Verify and sign in
      </PrimaryButton>
      <p className="text-center text-sm text-muted">
        {resend.isRunning ? (
          <>Resend code in 0:{String(resend.secondsLeft).padStart(2, '0')}</>
        ) : (
          <button
            type="button"
            onClick={handleSendCode}
            disabled={busy || sent}
            className="ct-pen font-semibold text-brand hover:text-brand-dark disabled:opacity-70"
          >
            {busy ? (
              'Sending…'
            ) : sent ? (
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
  );
}
