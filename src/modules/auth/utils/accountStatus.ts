/** Message shown whenever an administrator has blocked an account. */
export const ADMIN_BLOCKED_ACCOUNT_MESSAGE =
  'Your account has been blocked by the admin. Please contact support for assistance.';

type StatusRecord = Record<string, unknown>;

function asRecord(value: unknown): StatusRecord | null {
  return typeof value === 'object' && value !== null ? (value as StatusRecord) : null;
}

function normalized(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase().replace(/[\s-]+/g, '_') : '';
}

/**
 * Supports the status fields returned by current and older API versions.  The
 * server remains the authority: it must reject blocked users' tokens as well.
 */
export function isAdminBlockedAccount(value: unknown): boolean {
  if (typeof value === 'string') {
    return /\b(blocked|banned|suspended)\b/i.test(value);
  }
  const record = asRecord(value);
  if (!record) {
    return false;
  }

  const account = asRecord(record.data)?.user ?? record.user ?? record.data ?? record;
  const accountRecord = asRecord(account);
  if (!accountRecord) {
    return false;
  }

  if (
    record.blocked === true ||
    record.code === 'ACCOUNT_BLOCKED_BY_ADMIN' ||
    accountRecord.isBlocked === true ||
    accountRecord.blocked === true ||
    accountRecord.isAccountBlocked === true ||
    accountRecord.accountBlocked === true
  ) {
    return true;
  }

  const status = normalized(accountRecord.accountStatus ?? accountRecord.status ?? accountRecord.state);
  if (['blocked', 'admin_blocked', 'banned', 'suspended'].includes(status)) {
    return true;
  }

  const message = [
    record.message,
    record.error,
    accountRecord.message,
    accountRecord.error,
  ]
    .filter((item): item is string => typeof item === 'string')
    .join(' ')
    .toLowerCase();

  return /\b(blocked|banned|suspended)\b/.test(message);
}

/** Identifies an FCM data message sent when an admin blocks an account. */
export function isAccountBlockedNotification(data: Record<string, unknown> | undefined): boolean {
  if (!data) {
    return false;
  }
  const event = normalized(data.type ?? data.event ?? data.action ?? data.accountStatus ?? data.status);
  return ['account_blocked', 'blocked', 'admin_blocked', 'account_suspended'].includes(event);
}
