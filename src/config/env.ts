/**
 * Environment config.
 *
 * Use the stable public backend in both development and release builds so FCM
 * token registration and notification API calls do not depend on a temporary
 * ngrok tunnel being active.
 */
const DEV_API_URL = 'https://job.yyjcpl.com';
const PROD_API_URL = 'https://job.yyjcpl.com';

export const ENV = {
  API_BASE_URL: `${__DEV__ ? DEV_API_URL : PROD_API_URL}/api`,
  REQUEST_TIMEOUT_MS: 20000,
} as const;
