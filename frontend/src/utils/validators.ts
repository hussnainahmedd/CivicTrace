/*
  Validators — Week 6 (forms parsing) + Week 14 (controlled form components).
  Every rule here is a regular expression or a small pure function, so the
  forms can validate in real time, on every keystroke, and show the error
  next to the field while the user is still typing.
*/

// Standard email shape: something@domain.tld
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Pakistani mobile numbers: 03XX-XXXXXXX (or the +92 form).
// Mobile ranges in Pakistan start with 03.
export const PK_PHONE_REGEX = /^(\+92|0)?3\d{9}$/;

// One-time passcode: exactly six digits.
export const OTP_REGEX = /^\d{6}$/;

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required.';
  if (!EMAIL_REGEX.test(email.trim()))
    return 'Enter a valid email address, e.g. name@example.com.';
  return null;
}

/** Password rules shown live as a checklist next to the field. */
export const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (pw: string) => pw.length >= 8 },
  { label: 'Contains a lowercase letter', test: (pw: string) => /[a-z]/.test(pw) },
  { label: 'Contains an uppercase letter', test: (pw: string) => /[A-Z]/.test(pw) },
  { label: 'Contains a number', test: (pw: string) => /\d/.test(pw) },
] as const;

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  const failed = PASSWORD_RULES.find((rule) => !rule.test(password));
  return failed ? `Password must satisfy: ${failed.label.toLowerCase()}.` : null;
}

/** Strip spaces/dashes and return the raw digits the user typed. */
export function phoneDigits(value: string): string {
  return value.replace(/[\s-]/g, '');
}

export function validatePkPhone(value: string): string | null {
  const digits = phoneDigits(value);
  if (!digits) return 'Mobile number is required.';
  if (!PK_PHONE_REGEX.test(digits))
    return 'Enter a valid Pakistani mobile number, e.g. 0300 1234567.';
  return null;
}

/** Normalise any accepted Pakistani mobile form to E.164 (+923XXXXXXXXX),
    which is the format Supabase phone auth expects. */
export function toE164Pk(value: string): string {
  const digits = phoneDigits(value);
  if (digits.startsWith('+92')) return digits;
  if (digits.startsWith('0')) return `+92${digits.slice(1)}`;
  return `+92${digits}`;
}

/** Pretty-format a Pakistani mobile number while typing: 0300 1234567. */
export function formatPkPhone(value: string): string {
  const digits = phoneDigits(value).replace(/^\+92/, '0').slice(0, 11);
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)} ${digits.slice(4)}`;
}

export function validateOtp(code: string): string | null {
  if (!code) return 'Enter the 6-digit code.';
  if (!OTP_REGEX.test(code)) return 'The code is exactly 6 digits.';
  return null;
}

/*
  Complaint form rules — these mirror the database checks in
  migration 002 exactly (title 4–120 chars, description ≤ 2000),
  so a form that passes here cannot fail at the table.
*/
export function validateComplaintTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Give the problem a short title.';
  if (trimmed.length < 4) return 'Title needs at least 4 characters.';
  if (trimmed.length > 120) return 'Title can be at most 120 characters.';
  return null;
}

export function validateComplaintDescription(
  description: string,
): string | null {
  if (description.length > 2000)
    return 'Description can be at most 2000 characters.';
  return null;
}
