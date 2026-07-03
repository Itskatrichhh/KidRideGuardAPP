import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import api from './api';

// Foreground notifications show as a banner even while the app is open —
// otherwise they'd only appear in the tray, which is easy to miss during testing.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Call this once after login. Requests permission, gets an Expo push token,
 * and registers it with the backend against the logged-in user's phone.
 *
 * IMPORTANT: this does nothing useful inside Expo Go on Android (SDK 53+
 * removed push support there) — it needs an EAS development build to
 * actually receive a token. It will fail quietly (returns null) rather
 * than crash if push isn't available in the current environment.
 */
export async function registerForPushNotifications() {
  if (!Device.isDevice) {
    console.warn('Push notifications require a physical device.');
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Push notification permission not granted.');
    return null;
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenData.data;

    await api.post('/api/user/push-token', { token });
    return token;
  } catch (err) {
    // Expected to fail in Expo Go on Android (SDK 53+) — not a crash-worthy error.
    console.warn('Could not get push token (expected in Expo Go on Android):', err.message);
    return null;
  }
}

// Called when the user turns push notifications off in Settings.
export async function clearPushToken() {
  try {
    await api.post('/api/user/push-token', { token: null });
  } catch (err) {
    console.warn('Failed to clear push token:', err.message);
  }
}
