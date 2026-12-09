import { describe, expect, it } from 'vitest';
import { getPasswordChecks, validateEmail, validateName, validatePassword } from '../utils/validation';

describe('registration validation', () => {
  it.each([
    ['Jane Reader', true],
    ["Mary-Jane O'Neil.", true],
    ['A', false],
    ['A'.repeat(51), false],
    ['1212', false],
    ['Jane2 Reader', false],
    ['', false],
  ])('validates name %j', (name, valid) => {
    expect(validateName(name).valid).toBe(valid);
  });

  it.each([
    ['name@example.com', true],
    ['name@example.co.uk', true],
    ['1212@gmail', false],
    ['name @example.com', false],
    ['', false],
  ])('validates email %j', (email, valid) => {
    expect(validateEmail(email).valid).toBe(valid);
  });

  it('reports several failed requirements for a common password', () => {
    const checks = getPasswordChecks('password');
    expect(checks.filter((check) => !check.met).map((check) => check.id)).toEqual(
      expect.arrayContaining(['uppercase', 'number', 'special', 'common']),
    );
    expect(validatePassword('password').valid).toBe(false);
  });

  it.each([
    ['length', 'Sun#42'],
    ['uppercase', 'sun#rise42'],
    ['lowercase', 'SUN#RISE42'],
    ['number', 'Sun#risexx'],
    ['special', 'Sunrise42'],
    ['spaces', 'Sun #rise42'],
    ['common', 'password'],
    ['identity', 'Jane#Rise42'],
  ])('toggles the %s password check as its condition changes', (id, failingPassword) => {
    const context = { name: 'Jane Reader', email: 'jane@example.com' };
    const failingCheck = getPasswordChecks(failingPassword, context).find((check) => check.id === id);
    const passingCheck = getPasswordChecks('Sun#rise42', context).find((check) => check.id === id);

    expect(failingCheck.met).toBe(false);
    expect(passingCheck.met).toBe(true);
  });

  it('accepts a compliant password that does not contain the user identity', () => {
    expect(validatePassword('Sun#rise42', { name: 'Jane Reader', email: 'jane@example.com' }))
      .toEqual({ valid: true, message: '' });
    expect(validatePassword('jane#rise42', { name: 'Jane Reader', email: 'jane@example.com' }).valid).toBe(false);
    expect(validatePassword('Sun#rise42123456', { name: 'Jane Reader', email: 'jane@example.com' }).valid).toBe(false);
  });
});
