import {
  AuthorizationStatus,
  getMessaging,
  getInitialNotification,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  requestPermission,
} from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { PermissionsAndroid, Platform } from 'react-native';
import { isAccountBlockedNotification } from '../../modules/auth/utils/accountStatus';

type FcmTokenRegistration = {
  token: string;
  platform: 'ANDROID' | 'IOS';
};

export async function getDeviceFcmToken(): Promise<string> {
  const token = await getToken(getMessaging());
  if (!token.trim()) {
    throw new Error('Firebase Messaging returned an empty device token.');
  }
  return token;
}

export function getFcmPlatform(): FcmTokenRegistration['platform'] {
  return Platform.OS === 'ios' ? 'IOS' : 'ANDROID';
}

async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    if (Number(Platform.Version) < 33) {
      return true;
    }

    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }

  if (Platform.OS === 'ios') {
    const status = await requestPermission(getMessaging());
    return (
      status === AuthorizationStatus.AUTHORIZED ||
      status === AuthorizationStatus.PROVISIONAL ||
      status === AuthorizationStatus.EPHEMERAL
    );
  }

  return false;
}

export async function getFcmLoginFields(): Promise<{
  fcmToken?: string;
  platform?: FcmTokenRegistration['platform'];
}> {
  try {
    if (!(await requestNotificationPermission())) {
      return {};
    }

    return {
      fcmToken: await getDeviceFcmToken(),
      platform: getFcmPlatform(),
    };
  } catch (error) {
    console.warn('[FCM] Could not get a device token for the login request.', error);
    return {};
  }
}

/** FCM data values may be strings or objects; only strings are usable as text. */
function dataText(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/**
 * Displays incoming FCM notifications while the app is open. Android does not
 * show an FCM notification payload automatically in the foreground.
 */
export function subscribeToForegroundNotifications(onAccountBlocked?: () => void): () => void {
  return onMessage(getMessaging(), remoteMessage => {
    (async () => {
      if (isAccountBlockedNotification(remoteMessage.data)) {
        onAccountBlocked?.();
        return;
      }
      const channelId = await notifee.createChannel({
        id: 'default',
        name: 'Notifications',
        importance: AndroidImportance.HIGH,
      });

      await notifee.displayNotification({
        title: remoteMessage.notification?.title ?? dataText(remoteMessage.data?.title) ?? 'YYJCPL',
        body: remoteMessage.notification?.body ?? dataText(remoteMessage.data?.body) ?? '',
        data: remoteMessage.data,
        android: {
          channelId,
          smallIcon: 'ic_notification',
          pressAction: { id: 'default' },
        },
      });
    })().catch(error => {
      console.warn('[FCM] Could not display a foreground notification.', error);
    });
  });
}

/** Subscribes the signed-in user's device when Firebase rotates its FCM token. */
export function subscribeToFcmTokenRefresh(
  onRefresh: (registration: FcmTokenRegistration) => void,
): () => void {
  return onTokenRefresh(getMessaging(), token => {
    onRefresh({ token, platform: getFcmPlatform() });
  });
}

/** Delivers taps from a backgrounded app and from an app launched by a tap. */
export function subscribeToNotificationOpens(
  onOpen: (data: Record<string, string>) => void,
): () => void {
  const getData = (data: unknown): Record<string, string> => {
    const values: Record<string, string> = {};
    if (data && typeof data === 'object') {
      for (const [key, value] of Object.entries(data)) {
        if (typeof value === 'string') {
          values[key] = value;
        }
      }
    }
    return values;
  };

  const unsubscribe = onNotificationOpenedApp(getMessaging(), message => {
    onOpen(getData(message.data));
  });
  let active = true;
  getInitialNotification(getMessaging())
    .then(message => {
      if (active && message) {
        onOpen(getData(message.data));
      }
    })
    .catch(error => {
      console.warn('[FCM] Could not read the notification that opened the app.', error);
    });

  return () => {
    active = false;
    unsubscribe();
  };
}
