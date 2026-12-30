import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { api } from '../api';
import { NotificationItem } from '../types';

const CHANNEL_ID = 'avani_sop_alerts_v2';
const CALL_CHANNEL_ID = 'avani_sop_calls_v1';
const LEGACY_CHANNEL_ID = 'avani_sop_alerts';
const SEEN_KEY_PREFIX = 'avani_seen_notifs_';
const FCM_TOKEN_KEY = 'avani_fcm_token';

function getSeenSet(userId: string): Set<string> {
  try {
    const raw = localStorage.getItem(`${SEEN_KEY_PREFIX}${userId}`);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveSeenSet(userId: string, seen: Set<string>) {
  try {
    const trimmed = Array.from(seen).slice(-100);
    localStorage.setItem(`${SEEN_KEY_PREFIX}${userId}`, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

function hashToInt(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2147483000 || 1;
}

let initialized = false;

/**
 * Sets up the Android notification channel & requests OS permission.
 * Works immediately on Android without requiring Firebase.
 */
export async function initNativeNotifications(
  onOpenTaskId?: (taskId: string) => void
): Promise<void> {
  if (initialized) return;
  initialized = true;

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
      // Delete old silent channel where passing sound:'default' pointed to a missing raw file
      try {
        await LocalNotifications.deleteChannel({ id: LEGACY_CHANNEL_ID });
      } catch {
        // Ignore if legacy channel doesn't exist
      }
      // Omit `sound` so Android uses the device's real default notification ringtone
      // (same ring sound as WhatsApp/Gmail/other apps).
      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'AVANI SOP Alerts',
        description: 'Task assignments, messages, SLA reminders, and approval updates',
        importance: 5, // High importance (heads-up banner + ringtone)
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#F5C451',
      });
      await LocalNotifications.createChannel({
        id: CALL_CHANNEL_ID,
        name: 'AVANI Incoming Calls',
        description: 'High-priority incoming team voice call alerts',
        importance: 5, // Maximum attention heads-up banner + ringtone
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#10B981',
      });
      if (onOpenTaskId) {
        LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
          const taskId = event.notification?.extra?.taskId;
          if (taskId) onOpenTaskId(String(taskId));
        });
      }

      // Firebase Cloud Messaging (FCM) — wakes the app even when completely closed
      try {
        await PushNotifications.addListener('registration', async (token) => {
          if (!token?.value) return;
          try {
            localStorage.setItem(FCM_TOKEN_KEY, token.value);
          } catch {}
          if (localStorage.getItem('avani_token')) {
            api.registerPushToken(token.value).catch((err) => {
              console.warn('[FCM] Token sync failed:', err);
            });
          }
        });

        await PushNotifications.addListener('registrationError', (err) => {
          console.warn('[FCM] Registration error:', err);
        });

        await PushNotifications.addListener('pushNotificationReceived', async (notification) => {
          // App is open in foreground: display a heads-up banner with sound
          const data: any = notification.data || {};
          const isCall = data.type === 'INCOMING_CALL';
          try {
            await LocalNotifications.schedule({
              notifications: [
                {
                  id: hashToInt(String(data.notificationId || notification.id || Date.now())),
                  title: notification.title || 'AVANI SOP',
                  body: notification.body || '',
                  channelId: isCall ? CALL_CHANNEL_ID : CHANNEL_ID,
                  extra: data,
                  schedule: { at: new Date(Date.now() + 100) },
                },
              ],
            });
          } catch {}
        });

        if (onOpenTaskId) {
          await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
            const data: any = action.notification?.data || {};
            const taskId = data.taskId;
            if (taskId) onOpenTaskId(String(taskId));
          });
        }

        const pushPerm = await PushNotifications.checkPermissions();
        if (pushPerm.receive !== 'granted') {
          const req = await PushNotifications.requestPermissions();
          if (req.receive === 'granted') {
            await PushNotifications.register();
          }
        } else {
          await PushNotifications.register();
        }
      } catch (fcmErr) {
        console.warn('[FCM] Push init skipped/failed:', fcmErr);
      }
    } catch (err) {
      console.warn('[Notifications] Native init warning:', err);
    }
  } else if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }
}

/**
 * Fires native Android system notification banners (or Web Notification API
 * in browser preview) for newly arrived unread notifications.
 * Seeds existing notifications on the very first run to avoid spamming old alerts.
 */
export async function notifyNewAlerts(
  userId: string,
  notifications: NotificationItem[],
  isInitialSync: boolean
): Promise<void> {
  const seen = getSeenSet(userId);
  const freshUnread = notifications.filter((n) => !n.isRead && !seen.has(n._id));

  // Mark all current notifications as seen
  notifications.forEach((n) => seen.add(n._id));
  saveSeenSet(userId, seen);

  if (isInitialSync || freshUnread.length === 0) return;

  // Trigger banners for up to 3 newest alerts per poll
  const batch = freshUnread.slice(0, 3);

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') return;

      await LocalNotifications.schedule({
        notifications: batch.map((n) => ({
          id: hashToInt(n._id),
          title: n.title,
          body: n.message,
          channelId: n.type === 'INCOMING_CALL' ? CALL_CHANNEL_ID : CHANNEL_ID,
          extra: {
            notificationId: n._id,
            taskId: n.relatedEntityId || '',
            type: n.type,
          },
          schedule: { at: new Date(Date.now() + 250) },
        })),
      });
    } catch (err) {
      console.warn('[Notifications] Failed to display local notification:', err);
    }
  } else if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    batch.forEach((n) => {
      try {
        new Notification(n.title, { body: n.message, icon: '/avani-logo.jpg' });
      } catch {
        // ignore browser restriction
      }
    });
  }
}

export async function syncFcmTokenForSession(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const cached = localStorage.getItem(FCM_TOKEN_KEY);
    if (cached && localStorage.getItem('avani_token')) {
      await api.registerPushToken(cached);
    }
  } catch {
    // non-fatal
  }
}

export async function unregisterFcmToken(): Promise<void> {
  try {
    const cached = localStorage.getItem(FCM_TOKEN_KEY);
    if (cached && localStorage.getItem('avani_token')) {
      await api.unregisterPushToken(cached);
    }
  } catch {
    // non-fatal
  }
}

/**
 * Fires a test notification immediately so users can verify sound/ring & banner.
 */
export async function sendTestAlertNotification(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Math.random() * 1_000_000) + 1,
          title: 'AVANI SOP — Alert Test',
          body: 'Notification sound and banner alerts are active!',
          channelId: CHANNEL_ID,
          schedule: { at: new Date(Date.now() + 400) },
        },
      ],
    });
  } else if (typeof window !== 'undefined' && 'Notification' in window) {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      new Notification('AVANI SOP — Alert Test', {
        body: 'Notification sound and banner alerts are active!',
        icon: '/avani-logo.jpg',
      });
    }
  }
}

/**
 * Fires a high-priority OS/Android banner immediately when a voice call arrives
 * (works even when the browser tab is hidden or the app is in background).
 */
export async function notifyIncomingCall(callId: string, callerName: string): Promise<void> {
  const title = `Incoming Call: ${callerName}`;
  const body = 'Tap to answer your AVANI SOP voice call.';
  const notifId = hashToInt(`call_${callId}`);

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') return;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: notifId,
            title,
            body,
            channelId: CALL_CHANNEL_ID,
            extra: { type: 'INCOMING_CALL', callId },
            schedule: { at: new Date(Date.now() + 100) },
          },
        ],
      });
    } catch (err) {
      console.warn('[Notifications] Incoming call notification error:', err);
    }
  } else if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      const n = new Notification(title, {
        body,
        icon: '/avani-logo.jpg',
        tag: `call-${callId}`,
        requireInteraction: true,
      });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    } catch {
      // ignore browser restriction
    }
  }
}

export async function cancelCallNotification(callId: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: hashToInt(`call_${callId}`) }] });
    } catch {
      // ignore
    }
  }
}

/**
 * Fires an OS/Android banner for newly arrived team messages when the chat
 * window isn't actively open to that sender.
 */
export async function notifyIncomingMessage(messageId: string, senderName: string, preview: string): Promise<void> {
  const title = `Message from ${senderName}`;
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') return;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: hashToInt(`msg_${messageId}`),
            title,
            body: preview,
            channelId: CHANNEL_ID,
            extra: { type: 'DIRECT_MESSAGE', messageId },
            schedule: { at: new Date(Date.now() + 150) },
          },
        ],
      });
    } catch {}
  } else if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      const n = new Notification(title, { body: preview, icon: '/avani-logo.jpg', tag: `msg-${messageId}` });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    } catch {}
  }
}
