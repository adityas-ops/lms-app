import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const BOOKMARK_MILESTONE_KEY = "lms_bookmark_milestone_fired";
const LAST_OPENED_KEY = "lms_last_opened_at";
const REMINDER_ID_KEY = "lms_reminder_notif_id";

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Default",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  return status === "granted";
}

export async function maybeFireBookmarkMilestone(count: number) {
  if (Platform.OS === "web") return;
  if (count < 5) {
    if (count === 0) await AsyncStorage.removeItem(BOOKMARK_MILESTONE_KEY);
    return;
  }
  const already = await AsyncStorage.getItem(BOOKMARK_MILESTONE_KEY);
  if (already) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Bookmark milestone reached! 🎉",
        body: `You've saved ${count} courses. Keep building your learning path.`,
      },
      trigger: null,
    });
    await AsyncStorage.setItem(BOOKMARK_MILESTONE_KEY, "1");
  } catch {
    // ignore
  }
}

export async function scheduleDailyReminder() {
  if (Platform.OS === "web") return;
  try {
    const existingId = await AsyncStorage.getItem(REMINDER_ID_KEY);
    if (existingId) {
      await Notifications.cancelScheduledNotificationAsync(existingId).catch(
        () => undefined,
      );
    }
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "We miss you at LMS App 👋",
        body: "Continue where you left off and keep your learning streak going.",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 60 * 60 * 24,
      },
    });
    await AsyncStorage.setItem(REMINDER_ID_KEY, id);
  } catch {
    // ignore
  }
}

export async function markAppOpened() {
  await AsyncStorage.setItem(LAST_OPENED_KEY, String(Date.now()));
  await scheduleDailyReminder();
}
