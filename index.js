/**
 * @format
 */

import { AppRegistry } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import notifee, { AndroidImportance, AndroidStyle } from '@notifee/react-native';
import App from './App';
import { name as appName } from './app.json';
import { ENV } from './src/config/env';

const messageText = (value, fallback = '') =>
  typeof value === 'string' ? value : fallback;

function getReachableImageUrl(value) {
  if (typeof value !== 'string' || !value) {
    return undefined;
  }

  try {
    const imageUrl = new URL(value, ENV.API_BASE_URL);
    if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(imageUrl.hostname)) {
      const apiOrigin = new URL(ENV.API_BASE_URL).origin;
      return `${apiOrigin}${imageUrl.pathname}${imageUrl.search}${imageUrl.hash}`;
    }
    return imageUrl.toString();
  } catch {
    return undefined;
  }
}

// Must be registered before React mounts. Android displays notification-payload
// messages itself while the app is in the background or has been quit.
setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  console.info('[FCM] Background message received.', remoteMessage.messageId);

  // Notification payloads are already shown by Android in background/killed
  // states. Only synthesize a local alert for data-only messages to avoid dupes.
  if (remoteMessage.notification) {
    return;
  }

  const data = remoteMessage.data ?? {};
  const title = messageText(data.title, 'YYJCPL');
  const body = messageText(data.body ?? data.message);
  if (!body) {
    console.warn('[FCM] Data-only message had no displayable body.');
    return;
  }

  const channelId = await notifee.createChannel({
    id: 'default',
    name: 'Notifications',
    importance: AndroidImportance.HIGH,
  });
  const imageUrl = getReachableImageUrl(data.imageUrl ?? data.image);

  await notifee.displayNotification({
    title,
    body,
    data,
    android: {
      channelId,
      smallIcon: 'ic_notification',
      pressAction: { id: 'default' },
      ...(imageUrl
        ? { style: { type: AndroidStyle.BIGPICTURE, picture: imageUrl } }
        : {}),
    },
  });
});

AppRegistry.registerComponent(appName, () => App);
