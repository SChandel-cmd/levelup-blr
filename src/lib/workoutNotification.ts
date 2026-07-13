import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const NOTIFICATION_ID = 'workout-active';
const CHANNEL_ID = 'workout-active';

export async function setupWorkoutNotificationChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Active Workout',
    // DEFAULT = shows in notification bar, no sound, no heads-up pop-over
    importance: Notifications.AndroidImportance.DEFAULT,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    showBadge: false,
  });
}

export async function requestWorkoutNotificationPermission() {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function showWorkoutNotification({
  routineName,
  setsLogged,
  currentExerciseName,
  startedAt,
}: {
  routineName: string;
  setsLogged: number;
  currentExerciseName: string;
  startedAt: number;
}) {
  const elapsedMin = Math.floor((Date.now() - startedAt) / 60_000);
  const elapsed =
    elapsedMin < 60 ? `${elapsedMin}m` : `${Math.floor(elapsedMin / 60)}h ${elapsedMin % 60}m`;

  try {
    // Cancel any previous instance first so Android treats this as a fresh post
    await Notifications.dismissNotificationAsync(NOTIFICATION_ID);
  } catch {
    // nothing to cancel — that's fine
  }

  try {
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION_ID,
      content: {
        title: routineName || 'Workout in progress',
        body: `${setsLogged} set${setsLogged !== 1 ? 's' : ''} · ${currentExerciseName} · ${elapsed}`,
        data: { screen: '/workout/active' },
        // android channel — not in the public TS types but read by expo-notifications at runtime
        ...(Platform.OS === 'android' && ({ android: { channelId: CHANNEL_ID } } as object)),
      },
      trigger: null,
    });
    console.log('[workout-notif] notification posted');
  } catch (e) {
    console.error('[workout-notif] scheduleNotificationAsync failed:', e);
  }
}

export async function clearWorkoutNotification() {
  try {
    await Notifications.dismissNotificationAsync(NOTIFICATION_ID);
    console.log('[workout-notif] notification cleared');
  } catch {
    // notification may not exist; ignore
  }
}
