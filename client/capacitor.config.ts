import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.avani.sop',
  appName: 'AVANI SOP',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Required for testing against a local HTTP backend (e.g. http://192.168.1.3:5000).
    // Set to false before releasing a production APK that uses HTTPS only.
    cleartext: true,
  },
};

export default config;
