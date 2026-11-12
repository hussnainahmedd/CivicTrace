import { useCallback, useEffect, useRef, useState } from 'react';

/*
  useCountdown — a custom hook (Week 13) built on component lifecycle
  effects (Week 12). Powers the "Resend code in 0:30" timer on the OTP
  forms so a user cannot spam code requests.
*/
export function useCountdown(initialSeconds = 30) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const timerRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback(
    (seconds = initialSeconds) => {
      stop();
      setSecondsLeft(seconds);
      timerRef.current = window.setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            stop();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [initialSeconds, stop],
  );

  // Lifecycle cleanup: never leave a timer running after unmount.
  useEffect(() => stop, [stop]);

  return { secondsLeft, isRunning: secondsLeft > 0, start };
}
