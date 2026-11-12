import { motion } from 'framer-motion';

/*
  SimulatedMessage — demo-mode only. When the Supabase project keys are
  not connected yet, OTP codes cannot really be emailed or texted, so the
  code is shown in this clearly labelled simulation of the message the
  citizen would receive. Nothing here pretends to be a real SMS or email.
*/

interface SimulatedMessageProps {
  channel: 'sms' | 'email';
  destination: string;
  code: string;
}

export default function SimulatedMessage({
  channel,
  destination,
  code,
}: SimulatedMessageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className="rounded-xl border border-dashed border-brand/50 bg-brand-tint p-4"
      role="status"
    >
      <p className="eyebrow text-brand-dark">
        Demo mode · simulated {channel === 'sms' ? 'SMS' : 'email'}
      </p>
      <p className="mt-2 text-sm text-ink">
        {channel === 'sms' ? 'Text message to' : 'Email to'}{' '}
        <span className="font-semibold">{destination}</span>:
      </p>
      <p className="mt-1 text-sm text-muted">
        Your CivicTrace verification code is{' '}
        <span className="text-base font-bold tracking-widest text-ink">
          {code}
        </span>
        . It expires in 10 minutes. Do not share it with anyone.
      </p>
    </motion.div>
  );
}
