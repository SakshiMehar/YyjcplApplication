import { useCallback, useEffect } from 'react';
import {
  subscribeToFcmTokenRefresh,
  subscribeToForegroundNotifications,
} from './messaging';
import { useRegisterFcmTokenMutation } from '../../modules/auth/api/authApi';
import { useAppSelector } from '../../store/hooks';
import { useBlockedAccountLogout } from '../../modules/auth/hooks/useBlockedAccountLogout';

/** Starts push listeners only for an authenticated app session. */
export default function PushNotificationManager() {
  const isAuthenticated = useAppSelector(state => Boolean(state.auth.token));
  const [registerFcmToken] = useRegisterFcmTokenMutation();
  const endBlockedSession = useBlockedAccountLogout();
  const handleAccountBlocked = useCallback(() => {
    endBlockedSession().catch(error => {
      console.warn('[Auth] Could not end the blocked session.', error);
    });
  }, [endBlockedSession]);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    return subscribeToForegroundNotifications(handleAccountBlocked);
  }, [handleAccountBlocked, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    return subscribeToFcmTokenRefresh(({ token, platform }) => {
      registerFcmToken({ token, platform }).unwrap().catch(error => {
        console.warn('[FCM] Could not register a refreshed device token.', error);
      });
    });
  }, [isAuthenticated, registerFcmToken]);

  return null;
}
