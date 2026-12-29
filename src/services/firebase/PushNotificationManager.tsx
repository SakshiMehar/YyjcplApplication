import { useCallback, useEffect } from 'react';
import {
  getFcmLoginFields,
  subscribeToNotificationOpens,
  subscribeToFcmTokenRefresh,
  subscribeToForegroundNotifications,
} from './messaging';
import { useRegisterFcmTokenMutation } from '../../modules/auth/api/authApi';
import { useAppSelector } from '../../store/hooks';
import { useBlockedAccountLogout } from '../../modules/auth/hooks/useBlockedAccountLogout';
import { saveFcmTokenId } from '../secureStorage';
import { navigateForNotification } from '../../navigation/notificationNavigation';

/** Starts push listeners only for an authenticated app session. */
export default function PushNotificationManager() {
  const token = useAppSelector(state => state.auth.token);
  const role = useAppSelector(state => state.auth.user?.role);
  const isAuthenticated = Boolean(token);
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
    if (!isAuthenticated || !role) {
      return undefined;
    }

    return subscribeToNotificationOpens(data => {
      navigateForNotification(data, role);
    });
  }, [isAuthenticated, role]);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    let active = true;
    (async () => {
      // This call is intentionally after authentication: the notifications API
      // uses the backend JWT rather than the Firebase authentication token.
      const registration = await getFcmLoginFields();
      if (!active || !registration.fcmToken || !registration.platform) {
        return;
      }
      const tokenId = await registerFcmToken({
        token: registration.fcmToken,
        platform: registration.platform,
      }).unwrap();
      if (active) {
        await saveFcmTokenId(tokenId);
      }
    })().catch(error => {
      console.warn('[FCM] Could not register the device token after login.', error);
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated, registerFcmToken]);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    return subscribeToFcmTokenRefresh(({ token: refreshedToken, platform }) => {
      registerFcmToken({ token: refreshedToken, platform }).unwrap().then(saveFcmTokenId).catch(error => {
        console.warn('[FCM] Could not register a refreshed device token.', error);
      });
    });
  }, [isAuthenticated, registerFcmToken]);

  return null;
}
