import type { ExpoConfig } from 'expo/config';

import { version } from './package.json';

const test = !!process.env.EXPO_PUBLIC_TEST_API;

const config: ExpoConfig = {
  // 시험 빌드가 실제 앱을 덮어 저장된 키를 읽지 못하게 다른 앱으로 만든다.
  name: test ? 'Uncensored Chat TEST' : 'Uncensored Chat',
  slug: 'uncensored-chat',
  version,
  scheme: 'uncensoredchat',
  platforms: ['android'],
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  android: {
    package: test ? 'com.buildershin.uncensoredchat.test' : 'com.buildershin.uncensoredchat',
    versionCode: 2,
    allowBackup: false,
    adaptiveIcon: { foregroundImage: './assets/icon-foreground.png', backgroundColor: '#18181b' },
    blockedPermissions: [
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.VIBRATE',
      'android.permission.USE_BIOMETRIC',
      'android.permission.USE_FINGERPRINT',
    ],
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-status-bar',
    ['expo-secure-store', { configureAndroidBackup: false }],
    ['expo-image-picker', { cameraPermission: false, microphonePermission: false }],
    ['expo-splash-screen', { backgroundColor: '#0b74ee', dark: { backgroundColor: '#18181b' }, image: './assets/icon-foreground.png' }],
    ['./plugins/private-app.cjs', { cleartext: test }],
  ],
};

export default config;
