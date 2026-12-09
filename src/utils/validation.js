const COMMON_PASSWORDS = new Set([
  '12345678',
  'admin123',
  'iloveyou',
  'letmein',
  'passw0rd',
  'password',
  'password1',
  'password123',
  'password123!',
  'qwerty123',
  'welcome123',
]);

const PASSWORD_MESSAGES = {
  length: 'Password must be 8 to 15 characters.',
  uppercase: 'Password must include an uppercase letter.',
  lowercase: 'Password must include a lowercase letter.',
  number: 'Password must include a number.',
  special: 'Password must include a special character.',
  spaces: 'Password must not contain spaces.',
  common: 'Choose a password that is not commonly used.',
  identity: 'Password must not contain your name or email username.',
};

export function validateName(value) {
  const name = typeof value === 'string' ? value.trim() : '';
  const length = Array.from(name).length;

  if (!name) return { valid: false, message: 'Name is required.' };
  if (length < 2 || length > 50) {
    return { valid: false, message: 'Name must be 2 to 50 characters.' };
  }
  if (!/^[\p{L} .'-]+$/u.test(name)) {
    return { valid: false, message: 'Use letters, spaces, hyphens, apostrophes, or full stops only.' };
  }
  return { valid: true, message: '' };
}

export function validateEmail(value) {
  const email = typeof value === 'string' ? value.trim() : '';
  if (!email) return { valid: false, message: 'Email is required.' };
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    return { valid: false, message: 'Enter a full email like name@example.com.' };
  }
  return { valid: true, message: '' };
}

export function getPasswordChecks(password = '', { name = '', email = '' } = {}) {
  const value = typeof password === 'string' ? password : '';
  const foldedPassword = value.toLowerCase();
  const namePart = typeof name === 'string' ? name.trim().toLowerCase() : '';
  const emailName = typeof email === 'string' ? email.trim().split('@')[0].toLowerCase() : '';
  const identityParts = [namePart, emailName].filter(Boolean);

  return [
    { id: 'length', label: '8 to 15 characters', met: Array.from(value).length >= 8 && Array.from(value).length <= 15 },
    { id: 'uppercase', label: 'One uppercase letter', met: /[A-Z]/.test(value) },
    { id: 'lowercase', label: 'One lowercase letter', met: /[a-z]/.test(value) },
    { id: 'number', label: 'One number', met: /\d/.test(value) },
    { id: 'special', label: 'One special character', met: /[^A-Za-z0-9\s]/.test(value) },
    { id: 'spaces', label: 'No spaces', met: !/\s/.test(value) },
    { id: 'common', label: 'Not a common password', met: !COMMON_PASSWORDS.has(foldedPassword) },
    {
      id: 'identity',
      label: 'Does not contain your name or email',
      met: !identityParts.some((part) => foldedPassword.includes(part)),
    },
  ];
}

export function validatePassword(password, { name, email } = {}) {
  const failedCheck = getPasswordChecks(password, { name, email }).find((check) => !check.met);
  return failedCheck
    ? { valid: false, message: PASSWORD_MESSAGES[failedCheck.id] }
    : { valid: true, message: '' };
}
