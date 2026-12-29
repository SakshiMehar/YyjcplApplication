/**
 * Environment config.
 *
 * Production backend origin used by development and release builds.
 */
const API_URL = 'https://job.yyjcpl.com';

export const ENV = {
  API_BASE_URL: `${API_URL}/api`,
  REQUEST_TIMEOUT_MS: 20000,
} as const;
