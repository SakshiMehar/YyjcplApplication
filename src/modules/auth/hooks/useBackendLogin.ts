import { ApiRole } from '../../../constants/roles';
import { signOutFirebase } from '../../../services/firebase/auth';
import { saveAuthSession } from '../../../services/secureStorage';
import { getFcmLoginFields } from '../../../services/firebase/messaging';
import { setCredentials } from '../../../store/slices/authSlice';
import { useAppDispatch } from '../../../store/hooks';
import { useFirebaseLoginMutation } from '../api/authApi';
import { ADMIN_BLOCKED_ACCOUNT_MESSAGE } from '../utils/accountStatus';

type BackendError = {
  status?: number | string;
  data?: unknown;
};

function responseMessage(data: unknown, depth = 0): string | undefined {
  if (depth > 3 || data == null) return undefined;
  if (typeof data === 'string') {
    const message = data.trim();
    return message && message.length <= 500 ? message : undefined;
  }
  if (typeof data !== 'object' || Array.isArray(data)) return undefined;

  const record = data as Record<string, unknown>;
  for (const key of ['message', 'detail', 'error', 'title']) {
    const candidate = record[key];
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
  }
  for (const key of ['data', 'errors', 'cause']) {
    const nested = responseMessage(record[key], depth + 1);
    if (nested) return nested;
  }
  return undefined;
}

/** Readable message from an RTK Query error returned by our backend. */
export function backendErrorMessage(error: unknown): string {
  const e = error as BackendError;
  if (e?.status === 'FETCH_ERROR' || e?.status === 'TIMEOUT_ERROR') {
    return e.status === 'TIMEOUT_ERROR'
      ? 'The server took too long to respond. Please try again.'
      : "Can't reach the server. Check your internet connection and try again.";
  }
  if (e?.status === 'PARSING_ERROR') {
    return 'The server returned an unexpected response. Please contact support if this continues.';
  }

  const message = responseMessage(e?.data);
  if (message) return message;

  if (typeof e?.status === 'number') {
    if (e.status === 401) return 'Incorrect email or password, or this account is not authorized to sign in.';
    if (e.status === 403) return 'The server refused this sign-in. Check the account status or contact support.';
    if (e.status === 404) return 'The login service was not found on the live server. Please contact support.';
    if (e.status === 429) return 'Too many sign-in attempts. Wait a few minutes and try again.';
    if (e.status >= 500) return 'The live server could not complete sign-in. Please try again later.';
    return `The server rejected sign-in (HTTP ${e.status}). Please check the details and try again.`;
  }
  return 'Login failed. Please try again.';
}

/**
 * Last step of every login / sign-up:
 * Firebase ID token → POST /api/auth/login → save backend token → user is logged in.
 * If the backend rejects the login, Firebase is signed out again so both stay in sync.
 */
export function useBackendLogin() {
  const dispatch = useAppDispatch();
  const [firebaseLogin, { isLoading }] = useFirebaseLoginMutation();

  const login = async (idToken: string, role: ApiRole, fullName?: string) => {
    try {
      const fcmFields = await getFcmLoginFields();
      const { token, user, accountBlocked } = await firebaseLogin({
        idToken,
        role,
        ...(fullName ? { fullName: fullName.trim() } : {}),
        ...fcmFields,
      }).unwrap();
      if (accountBlocked || user.isBlocked) {
        throw { data: { message: ADMIN_BLOCKED_ACCOUNT_MESSAGE } };
      }
      if (!token) {
        throw { data: { message: 'Login failed: the server did not return a session token.' } };
      }
      if (__DEV__) {
        console.log('[Auth] Login token:', token);
      }
      await saveAuthSession(token, user);
      dispatch(setCredentials({ token, user }));
    } catch (error) {
      await signOutFirebase().catch(() => {});
      throw error;
    }
  };

  return { login, isLoading };
}
