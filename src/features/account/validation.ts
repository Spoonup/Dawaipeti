export function emailError(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? '' : 'Enter a valid email address.';
}

export function newPasswordError(password: string) {
  return password.length >= 8 && /[^A-Za-z\s]/.test(password)
    ? ''
    : 'Use at least 8 characters, with one number or symbol.';
}

/** A Google-only account has not been through the sign-up ticks; a password one has. */
export function needsConsent(providerIds: string[]) {
  return providerIds.includes('google.com') && !providerIds.includes('password');
}

export function authErrorMessage(code: string) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email and password don’t match. Try again or reset it.';
    case 'auth/email-already-in-use':
      return 'That email already has an account. Log in instead.';
    case 'auth/too-many-requests':
      return 'Too many tries. Please wait a few minutes.';
    case 'auth/network-request-failed':
      return 'You’re offline. Check your internet and try again.';
    case 'auth/user-mismatch':
      return 'That’s a different Google account. Choose the one you signed up with.';
    case 'auth/account-exists-with-different-credential':
      return 'That email already has an account. Log in with your email and password.';
    case 'PLAY_SERVICES_NOT_AVAILABLE':
      return 'Update Google Play services on this phone, then try again.';
    case 'DEVELOPER_ERROR':
      return 'Google sign-in isn’t set up correctly yet. Please use your email.';
    case 'SIGN_IN_CANCELLED':
      return '';
    default:
      return 'Something went wrong on our side. Please try again.';
  }
}
