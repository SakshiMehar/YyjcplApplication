import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useLazyGetMeQuery } from '../api/authApi';
import { useBlockedAccountLogout } from '../hooks/useBlockedAccountLogout';
import { useAppSelector } from '../../../store/hooks';

const ACCOUNT_CHECK_INTERVAL_MS = 30_000;

/**
 * Detects a status change even when the user is idle. FCM handles immediate
 * foreground delivery; this is the fallback for devices without notifications.
 */
export default function AccountSessionMonitor() {
  const isAuthenticated = useAppSelector(state => Boolean(state.auth.token));
  const [getMe] = useLazyGetMeQuery();
  const endBlockedSession = useBlockedAccountLogout();

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    let active = true;
    const checkAccount = async () => {
      try {
        const user = await getMe().unwrap();
        if (active && user.isBlocked) {
          await endBlockedSession();
        }
      } catch {
        // 401 and a blocked-account response are handled by baseApi.
      }
    };

    checkAccount().catch(() => {});
    const interval = setInterval(() => {
      checkAccount().catch(() => {});
    }, ACCOUNT_CHECK_INTERVAL_MS);
    const appStateSubscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        checkAccount().catch(() => {});
      }
    });

    return () => {
      active = false;
      clearInterval(interval);
      appStateSubscription.remove();
    };
  }, [endBlockedSession, getMe, isAuthenticated]);

  return null;
}
