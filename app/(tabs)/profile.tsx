import React, { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuthStore } from "@/store/authStore";
import { useCourseStore } from "@/store/courseStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { useToast } from "@/components/Toast";

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateUser = useAuthStore((s) => s.updateUser);

  const bookmarks = useCourseStore((s) => s.bookmarks);
  const enrolled = useCourseStore((s) => s.enrolled);
  const progress = useCourseStore((s) => s.progress);

  const notificationsEnabled = usePreferencesStore(
    (s) => s.notificationsEnabled,
  );
  const updatePrefs = usePreferencesStore((s) => s.update);
  const toast = useToast();

  const [uploading, setUploading] = useState(false);

  const stats = useMemo(() => {
    const bookmarkCount = Object.keys(bookmarks).length;
    const enrolledCount = Object.values(enrolled).filter(Boolean).length;
    const progressValues = Object.values(progress);
    const avgProgress =
      progressValues.length > 0
        ? Math.round(
            progressValues.reduce((a, b) => a + b, 0) / progressValues.length,
          )
        : 0;
    return { bookmarkCount, enrolledCount, avgProgress };
  }, [bookmarks, enrolled, progress]);

  const avatarUrl =
    typeof user?.avatar === "string"
      ? user.avatar
      : user?.avatar?.url ?? undefined;

  const applyImage = async (uri: string) => {
    setUploading(true);
    try {
      await updateUser({ avatar: { url: uri } });
      toast.success("Profile picture updated");
    } catch {
      toast.error("Failed to update profile picture");
    } finally {
      setUploading(false);
    }
  };

  const pickFromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.error("Photo permission denied");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    await applyImage(result.assets[0].uri);
  };

  const pickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      toast.error("Camera permission denied");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    await applyImage(result.assets[0].uri);
  };

  const handlePickImage = () => {
    Alert.alert("Update profile picture", "Choose an option", [
      { text: "Take photo", onPress: pickFromCamera },
      { text: "Choose from library", onPress: pickFromLibrary },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleLogout = () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await logout();
          toast.info("You've been logged out");
        },
      },
    ]);
  };

  const handleNotificationsToggle = async (v: boolean) => {
    await updatePrefs({ notificationsEnabled: v });
    toast.success(
      v ? "Notifications enabled" : "Notifications disabled",
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-5 pb-4 pt-2">
          <Text className="font-display-bold text-2xl text-ink-900">
            Profile
          </Text>
        </View>

        <View className="mx-5 rounded-3xl bg-white p-5">
          <View className="items-center">
            <Pressable
              onPress={handlePickImage}
              accessibilityRole="button"
              accessibilityLabel="Update profile picture"
              className="relative"
            >
              {avatarUrl ? (
                <Image
                  source={avatarUrl}
                  style={{ width: 96, height: 96, borderRadius: 48 }}
                  contentFit="cover"
                />
              ) : (
                <View className="h-24 w-24 items-center justify-center rounded-full bg-primary-100">
                  <Ionicons name="person" size={40} color="#4F46E5" />
                </View>
              )}
              <View className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-primary-600">
                <Ionicons
                  name={uploading ? "hourglass" : "camera"}
                  size={14}
                  color="#fff"
                />
              </View>
            </Pressable>
            <Text className="mt-3 font-display-bold text-lg text-ink-900">
              {user?.username ?? "Guest"}
            </Text>
            <Text className="mt-1 font-inter text-sm text-ink-500">
              {user?.email ?? ""}
            </Text>
          </View>

          <View className="mt-6 flex-row">
            <StatBox
              icon="school-outline"
              label="Enrolled"
              value={stats.enrolledCount}
            />
            <StatBox
              icon="bookmark-outline"
              label="Bookmarks"
              value={stats.bookmarkCount}
            />
            <StatBox
              icon="trending-up-outline"
              label="Avg progress"
              value={`${stats.avgProgress}%`}
            />
          </View>
        </View>

        <View className="mx-5 mt-4 rounded-3xl bg-white">
          <SectionRow
            icon="notifications-outline"
            label="Push notifications"
            right={
              <Switch
                value={notificationsEnabled}
                onValueChange={handleNotificationsToggle}
                trackColor={{ false: "#E2E8F0", true: "#C7D2FE" }}
                thumbColor={notificationsEnabled ? "#4F46E5" : "#f4f3f4"}
              />
            }
          />
          <SectionRow
            icon="shield-checkmark-outline"
            label="Account security"
            onPress={() =>
              Alert.alert("Coming soon", "Account security settings.")
            }
          />
          <SectionRow
            icon="help-circle-outline"
            label="Help & support"
            onPress={() => Alert.alert("Support", "support@lmsapp.example")}
          />
          <SectionRow
            icon="information-circle-outline"
            label="About"
            subtitle="v1.0.0"
            onPress={() =>
              Alert.alert("LMS App", "Built with Expo & NativeWind.")
            }
            isLast
          />
        </View>

        <Pressable
          onPress={handleLogout}
          className="mx-5 mt-4 h-14 flex-row items-center justify-center rounded-2xl border border-red-200 bg-white active:bg-red-50"
        >
          <Ionicons name="log-out-outline" size={18} color="#DC2626" />
          <Text className="ml-2 font-inter-semibold text-sm text-red-600">
            Log out
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatBox({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | number;
}) {
  return (
    <View className="mx-1 flex-1 items-center rounded-2xl bg-ink-50 p-3">
      <Ionicons name={icon} size={18} color="#4F46E5" />
      <Text className="mt-1 font-display-bold text-base text-ink-900">
        {value}
      </Text>
      <Text className="font-inter text-xs text-ink-500">{label}</Text>
    </View>
  );
}

function SectionRow({
  icon,
  label,
  subtitle,
  right,
  onPress,
  isLast,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  isLast?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className={`flex-row items-center px-5 py-4 ${
        isLast ? "" : "border-b border-ink-100"
      } active:bg-ink-50`}
    >
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-50">
        <Ionicons name={icon} size={18} color="#4F46E5" />
      </View>
      <View className="ml-3 flex-1">
        <Text className="font-inter-medium text-sm text-ink-900">{label}</Text>
        {subtitle && (
          <Text className="mt-0.5 font-inter text-xs text-ink-500">
            {subtitle}
          </Text>
        )}
      </View>
      {right ?? <Ionicons name="chevron-forward" size={18} color="#94A3B8" />}
    </Pressable>
  );
}
