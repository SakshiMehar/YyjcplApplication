import {
  getLoginChannel,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../src/modules/auth/schemas/auth.schema';

const login = (identifier: string, password?: string) =>
  loginSchema.safeParse({ identifier, password }).success;

describe('login: (mobile or email) + password', () => {
  test('mobile number + password', () => {
    expect(login('9876543210', 'secret123')).toBe(true);
    expect(login('9876543210')).toBe(false);
    expect(getLoginChannel('9876543210')).toBe('phone');
  });

  test('email + password', () => {
    expect(login('name@company.com', 'secret123')).toBe(true);
    expect(login('name@company.com')).toBe(false);
    expect(getLoginChannel('name@company.com')).toBe('email');
  });

  test('rejects bad input', () => {
    expect(login('', 'secret123')).toBe(false);
    expect(login('12345', 'secret123')).toBe(false); // too short
    expect(login('1234567890', 'secret123')).toBe(false); // mobile must start with 6-9
    expect(login('name@', 'secret123')).toBe(false);
  });
});

describe('registration', () => {
  const base = {
    fullName: 'Asha Rao',
    phone: '9876543210',
    email: 'asha@mail.com',
    password: 'Secret@123',
    companyName: '',
  };

  test('email is required (Firebase email/password account)', () => {
    expect(registerSchema.safeParse(base).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, email: '' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, email: 'asha@' }).success).toBe(false);
  });

  test('password must be 8+ chars with capital, small letter, number and special character', () => {
    expect(registerSchema.safeParse({ ...base, password: 'Sh@rt1' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: 'onlyletters' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: '12345678' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: 'secret@123' }).success).toBe(false); // no capital
    expect(registerSchema.safeParse({ ...base, password: 'SECRET@123' }).success).toBe(false); // no small letter
    expect(registerSchema.safeParse({ ...base, password: 'Secret1234' }).success).toBe(false); // no special char
  });
});

test('reset password: email + 6-digit code, passwords must match', () => {
  const reset = { email: 'asha@mail.com', otp: '123456', newPassword: 'Secret@123' };
  expect(resetPasswordSchema.safeParse({ ...reset, confirmPassword: 'Secret@123' }).success).toBe(true);
  expect(resetPasswordSchema.safeParse({ ...reset, confirmPassword: 'Secret@124' }).success).toBe(false);
  expect(
    resetPasswordSchema.safeParse({ ...reset, otp: '12345', confirmPassword: 'Secret@123' }).success,
  ).toBe(false);
});
