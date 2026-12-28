import assert from 'node:assert/strict';
import { test } from 'node:test';

import { authErrorMessage, emailError, needsConsent, newPasswordError } from './validation.ts';

test('email', () => {
  assert.equal(emailError(' asha@example.com '), '');
  assert.ok(emailError('asha@example'));
});

test('new password needs 8 characters and a number or symbol', () => {
  assert.equal(newPasswordError('medicine1'), '');
  assert.equal(newPasswordError('medicine!'), '');
  assert.ok(newPasswordError('medicines'));
  assert.ok(newPasswordError('med1'));
});

test('wrong password never says whether the account exists', () => {
  assert.equal(authErrorMessage('auth/user-not-found'), authErrorMessage('auth/wrong-password'));
});

test('only a Google-only account is asked for consent after signing in', () => {
  assert.equal(needsConsent(['google.com']), true);
  assert.equal(needsConsent(['password']), false);
  assert.equal(needsConsent(['password', 'google.com']), false);
});
