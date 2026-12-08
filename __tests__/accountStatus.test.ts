import {
  isAccountBlockedNotification,
  isAdminBlockedAccount,
} from '../src/modules/auth/utils/accountStatus';

describe('admin account-block status detection', () => {
  test.each([
    { isBlocked: true },
    { accountStatus: 'BLOCKED' },
    { data: { user: { status: 'suspended' } } },
    { message: 'This account has been blocked by an administrator.' },
    'Account banned by the administrator',
  ])('recognizes a blocked account response: %p', value => {
    expect(isAdminBlockedAccount(value)).toBe(true);
  });

  test('does not mistake a self-deactivated account for an admin block', () => {
    expect(isAdminBlockedAccount({ accountStatus: 'inactive', deactivated: true })).toBe(false);
  });

  test('recognizes the account-blocked FCM event', () => {
    expect(isAccountBlockedNotification({ type: 'ACCOUNT_BLOCKED' })).toBe(true);
    expect(isAccountBlockedNotification({ event: 'new_application' })).toBe(false);
  });
});
