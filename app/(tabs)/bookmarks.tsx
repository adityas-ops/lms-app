import React, { useCallback, useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LegendList } from "@legendapp/list";
import { useRouter } from "expo-router";
import { useCourseStore } from "@/store/courseStore";
import { CourseCard } from "@/components/CourseCard";
import { Course } from "@/services/courses";
import { useToast } from "@/components/Toast";

export default function BookmarksScreen() {
  const bookmarks = useCourseStore((s) => s.bookmarks);
  const toggleBookmark = useCourseStore((s) => s.toggleBookmark);
  const router = useRouter();
  const toast = useToast();

  const bookmarkedCourses = useMemo(
    () => Object.values(bookmarks),
    [bookmarks],
  );

  const handleToggleBookmark = useCallback(
    async (course: Course) => {
      await toggleBookmark(course);
      toast.info(`Removed "${course.title}" from bookmarks`);
    },
    [toggleBookmark, toast],
  );

  const renderItem = useCallback(
    ({ item }: { item: Course }) => (
      <CourseCard
        course={item}
        bookmarked
        onToggleBookmark={handleToggleBookmark}
      />
    ),
    [handleToggleBookmark],
  );

  const keyExtractor = useCallback((item: Course) => item.id, []);

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      <View className="px-5 pb-3 pt-2">
        <Text className="font-display-bold text-2xl text-ink-900">
          Your bookmarks
        </Text>
        <Text className="mt-1 font-inter text-sm text-ink-500">
          {bookmarkedCourses.length}{" "}
          {bookmarkedCourses.length === 1 ? "course" : "courses"} saved
        </Text>
      </View>

      {bookmarkedCourses.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-50">
            <Ionicons name="bookmark-outline" size={36} color="#4F46E5" />
          </View>
          <Text className="mt-4 font-display text-lg text-ink-900">
            No bookmarks yet
          </Text>
          <Text className="mt-2 text-center font-inter text-sm text-ink-500">
            Tap the bookmark icon on any course to save it for later.
          </Text>
          <Pressable
            onPress={() => router.push("/(tabs)")}
            className="mt-6 rounded-2xl bg-primary-600 px-6 py-3 active:bg-primary-700"
          >
            <Text className="font-inter-semibold text-sm text-white">
              Browse courses
            </Text>
          </Pressable>
        </View>
      ) : (
        <LegendList
          data={bookmarkedCourses}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          estimatedItemSize={280}
          recycleItems
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}
