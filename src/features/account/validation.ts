export function emailError(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? '' : 'Enter a valid email address.';
}

export function newPasswordError(password: string) {
  return password.length >= 8 && /[^A-Za-z\s]/.test(password)
    ? ''
    : 'Use at least 8 characters, with one number or symbol.';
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
    default:
      return 'Something went wrong on our side. Please try again.';
  }
}
