/**
 * Prints API responses to the console in debug builds.
 * They appear in the Metro terminal (`npm start`), in React Native DevTools
 * (press "j" in Metro) and in `npm run logs`.
 */
export function logApi(label: string, status: number | string | undefined, body: unknown) {
  if (!__DEV__) {
    return;
  }

  // A live reverse proxy may send the web app's index.html for an /api URL.
  // Never dump that full page into the terminal; report the routing problem.
  if (typeof body === 'string' && /^\s*(?:<!doctype\s+html|<html\b)/i.test(body)) {
    console.error(
      `[API] ${label} → HTTP ${status ?? '?'} — received HTML instead of an API response. Check the live /api proxy or API host.`,
    );
    return;
  }

  console.log(`[API] ${label} → ${status ?? '?'}\n${JSON.stringify(body, null, 2)}`);
}
