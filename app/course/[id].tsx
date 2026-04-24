import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCourseStore } from "@/store/courseStore";
import { useToast } from "@/components/Toast";

export default function CourseDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const course = useCourseStore((s) => s.getById(id!));
  const bookmarked = useCourseStore((s) => s.isBookmarked(id!));
  const toggleBookmark = useCourseStore((s) => s.toggleBookmark);
  const enroll = useCourseStore((s) => s.enroll);
  const enrolled = useCourseStore((s) => s.isEnrolled(id!));

  const toast = useToast();
  const [justEnrolled, setJustEnrolled] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleToggleBookmark = async () => {
    if (!course) return;
    const wasBookmarked = bookmarked;
    await toggleBookmark(course);
    if (wasBookmarked) {
      toast.info(`Removed "${course.title}" from bookmarks`);
    } else {
      toast.success(`Saved "${course.title}" to bookmarks`);
    }
  };

  const sections = useMemo(
    () => [
      { title: "Introduction", duration: "12m" },
      { title: "Core concepts", duration: "28m" },
      { title: "Hands-on practice", duration: "45m" },
      { title: "Final project", duration: "1h 10m" },
    ],
    [],
  );

  if (!course) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <Text className="font-display text-base text-ink-900">
          Course not found
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-4 rounded-2xl bg-primary-600 px-5 py-3"
        >
          <Text className="font-inter-semibold text-sm text-white">Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const handleEnroll = async () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.96,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }),
    ]).start();
    const wasEnrolled = enrolled;
    await enroll(course.id);
    setJustEnrolled(true);
    setTimeout(() => setJustEnrolled(false), 1600);
    if (!wasEnrolled) {
      toast.success(`You're enrolled in "${course.title}"`);
    }
  };

  return (
    <View className="flex-1 bg-ink-50">
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="relative">
          <Image
            source={course.thumbnail}
            style={{ width: "100%", height: 300 }}
            contentFit="cover"
          />
          <SafeAreaView
            edges={["top"]}
            className="absolute left-0 right-0 top-0"
          >
            <View className="flex-row items-center justify-between px-4 pt-2">
              <Pressable
                onPress={() => router.back()}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                className="h-10 w-10 items-center justify-center rounded-full bg-white/90"
              >
                <Ionicons name="arrow-back" size={20} color="#0F172A" />
              </Pressable>
              <Pressable
                onPress={handleToggleBookmark}
                accessibilityRole="button"
                accessibilityLabel={
                  bookmarked ? "Remove from bookmarks" : "Save to bookmarks"
                }
                accessibilityState={{ selected: bookmarked }}
                className="h-10 w-10 items-center justify-center rounded-full bg-white/90"
              >
                <Ionicons
                  name={bookmarked ? "bookmark" : "bookmark-outline"}
                  size={20}
                  color={bookmarked ? "#4F46E5" : "#0F172A"}
                />
              </Pressable>
            </View>
          </SafeAreaView>
        </View>

        <View className="-mt-8 rounded-t-3xl bg-white px-5 pt-6">
          <View className="flex-row items-center">
            <View className="rounded-full bg-primary-50 px-3 py-1">
              <Text className="font-inter-medium text-xs text-primary-700">
                {course.category}
              </Text>
            </View>
            <View className="ml-3 flex-row items-center">
              <Ionicons name="star" size={14} color="#F59E0B" />
              <Text className="ml-1 font-inter-semibold text-xs text-ink-700">
                {course.rating.toFixed(1)}
              </Text>
            </View>
          </View>

          <Text className="mt-3 font-display-bold text-2xl text-ink-900">
            {course.title}
          </Text>

          <View className="mt-4 flex-row items-center">
            {course.instructor.avatar ? (
              <Image
                source={course.instructor.avatar}
                style={{ width: 44, height: 44, borderRadius: 22 }}
                contentFit="cover"
              />
            ) : (
              <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-100">
                <Ionicons name="person" size={20} color="#4F46E5" />
              </View>
            )}
            <View className="ml-3 flex-1">
              <Text className="font-inter text-xs text-ink-500">
                Instructor
              </Text>
              <Text className="font-inter-semibold text-sm text-ink-900">
                {course.instructor.name}
              </Text>
            </View>
            <View className="items-end">
              <Text className="font-inter text-xs text-ink-500">Price</Text>
              <Text className="font-display-bold text-xl text-primary-600">
                ${course.price}
              </Text>
            </View>
          </View>

          <View className="mt-6 flex-row justify-between rounded-2xl border border-ink-100 bg-ink-50 p-4">
            <Stat icon="time-outline" label="Duration" value="2h 35m" />
            <Stat icon="bar-chart-outline" label="Level" value="Mixed" />
            <Stat icon="people-outline" label="Students" value="1.2k+" />
          </View>

          <Text className="mt-6 font-display text-lg text-ink-900">About</Text>
          <Text className="mt-2 font-inter text-sm leading-6 text-ink-700">
            {course.description}
          </Text>

          <Text className="mt-6 font-display text-lg text-ink-900">
            What you&apos;ll learn
          </Text>
          <View className="mt-3 space-y-2">
            {sections.map((s, idx) => (
              <View
                key={s.title}
                className="flex-row items-center rounded-2xl border border-ink-100 bg-white p-3"
                style={{ marginTop: idx === 0 ? 0 : 8 }}
              >
                <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-50">
                  <Text className="font-inter-semibold text-xs text-primary-700">
                    {idx + 1}
                  </Text>
                </View>
                <Text className="ml-3 flex-1 font-inter-medium text-sm text-ink-900">
                  {s.title}
                </Text>
                <Text className="font-inter text-xs text-ink-500">
                  {s.duration}
                </Text>
              </View>
            ))}
          </View>

          <Pressable
            onPress={() => router.push(`/webview/${course.id}`)}
            className="mt-6 flex-row items-center justify-between rounded-2xl border border-primary-200 bg-primary-50 p-4 active:opacity-80"
          >
            <View className="flex-row items-center">
              <Ionicons name="play-circle" size={22} color="#4F46E5" />
              <Text className="ml-2 font-inter-semibold text-sm text-primary-700">
                Preview course content
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#4F46E5" />
          </Pressable>
        </View>
      </ScrollView>

      <SafeAreaView
        edges={["bottom"]}
        className="absolute bottom-0 left-0 right-0 border-t border-ink-100 bg-white"
      >
        <View className="flex-row items-center px-5 py-3">
          <Pressable
            onPress={handleToggleBookmark}
            accessibilityRole="button"
            accessibilityLabel={
              bookmarked ? "Remove from bookmarks" : "Save to bookmarks"
            }
            accessibilityState={{ selected: bookmarked }}
            className={`mr-3 h-14 w-14 items-center justify-center rounded-2xl border ${
              bookmarked
                ? "border-primary-200 bg-primary-50"
                : "border-ink-200"
            }`}
          >
            <Ionicons
              name={bookmarked ? "bookmark" : "bookmark-outline"}
              size={22}
              color={bookmarked ? "#4F46E5" : "#0F172A"}
            />
          </Pressable>

          <Animated.View
            style={{ flex: 1, transform: [{ scale: scaleAnim }] }}
          >
            <Pressable
              onPress={handleEnroll}
              disabled={enrolled}
              accessibilityRole="button"
              accessibilityLabel={enrolled ? "Already enrolled" : "Enroll in course"}
              accessibilityState={{ disabled: enrolled }}
              className={`h-14 items-center justify-center rounded-2xl ${
                enrolled ? "bg-emerald-500" : "bg-primary-600 active:bg-primary-700"
              }`}
            >
              {enrolled || justEnrolled ? (
                <View className="flex-row items-center">
                  <Ionicons name="checkmark-circle" size={18} color="#fff" />
                  <Text className="ml-2 font-inter-semibold text-base text-white">
                    {justEnrolled ? "Enrolled!" : "Enrolled"}
                  </Text>
                </View>
              ) : (
                <Text className="font-inter-semibold text-base text-white">
                  Enroll Now · ${course.price}
                </Text>
              )}
            </Pressable>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View className="items-center">
      <Ionicons name={icon} size={18} color="#4F46E5" />
      <Text className="mt-1 font-inter-semibold text-sm text-ink-900">
        {value}
      </Text>
      <Text className="font-inter text-xs text-ink-500">{label}</Text>
    </View>
  );
}
