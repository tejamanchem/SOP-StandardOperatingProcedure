import { Capacitor } from '@capacitor/core';

/**
 * Returns true when running inside the native Android/iOS APK (Capacitor),
 * or when explicitly previewed in a browser via `?mode=mobile`.
 * Desktop web browsers continue rendering the unchanged sidebar dashboard.
 */
export function isMobileApp(): boolean {
  if (Capacitor.isNativePlatform()) {
    return true;
  }
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'mobile') {
      return true;
    }
  }
  return false;
}
