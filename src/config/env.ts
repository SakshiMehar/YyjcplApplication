/**
 * Environment config.
 *
 * Use the ngrok backend for development and release builds.
 */
const API_URL = 'https://impish-earwig-epiphany.ngrok-free.dev';

export const ENV = {
  API_BASE_URL: `${API_URL}/api`,
  REQUEST_TIMEOUT_MS: 20000,
} as const;
