import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LegendList } from "@legendapp/list";
import { useCourseStore } from "@/store/courseStore";
import { useAuthStore } from "@/store/authStore";
import { CourseCard } from "@/components/CourseCard";
import { Course } from "@/services/courses";
import { useToast } from "@/components/Toast";

export default function CoursesScreen() {
  const user = useAuthStore((s) => s.user);
  const courses = useCourseStore((s) => s.courses);
  const loading = useCourseStore((s) => s.loading);
  const refreshing = useCourseStore((s) => s.refreshing);
  const error = useCourseStore((s) => s.error);
  const load = useCourseStore((s) => s.load);
  const toggleBookmark = useCourseStore((s) => s.toggleBookmark);
  const bookmarks = useCourseStore((s) => s.bookmarks);
  const toast = useToast();

  const [query, setQuery] = useState("");

  const handleToggleBookmark = useCallback(
    async (course: Course) => {
      const wasBookmarked = Boolean(bookmarks[course.id]);
      await toggleBookmark(course);
      if (wasBookmarked) {
        toast.info(`Removed "${course.title}" from bookmarks`);
      } else {
        toast.success(`Saved "${course.title}" to bookmarks`);
      }
    },
    [bookmarks, toggleBookmark, toast],
  );

  useEffect(() => {
    if (courses.length === 0) {
      load();
    }
  }, [courses.length, load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.instructor.name.toLowerCase().includes(q),
    );
  }, [courses, query]);

  const handleRefresh = useCallback(async () => {
    await load({ refresh: true });
    const latestError = useCourseStore.getState().error;
    if (latestError) toast.error(latestError);
  }, [load, toast]);

  const renderItem = useCallback(
    ({ item }: { item: Course }) => (
      <CourseCard
        course={item}
        bookmarked={Boolean(bookmarks[item.id])}
        onToggleBookmark={handleToggleBookmark}
      />
    ),
    [bookmarks, handleToggleBookmark],
  );

  const keyExtractor = useCallback((item: Course) => item.id, []);

  const greeting = user?.username ? `Hi, ${user.username} 👋` : "Welcome 👋";

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      <View className="px-5 pb-3 pt-2">
        <Text className="font-inter text-sm text-ink-500">{greeting}</Text>
        <Text className="mt-1 font-display-bold text-2xl text-ink-900">
          Explore courses
        </Text>

        <View className="mt-4 flex-row items-center rounded-2xl border border-ink-200 bg-white px-4">
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search courses, instructors..."
            placeholderTextColor="#94A3B8"
            className="ml-2 flex-1 py-3 font-inter text-sm text-ink-900"
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          )}
        </View>
      </View>

      {loading && courses.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text className="mt-3 font-inter text-sm text-ink-500">
            Loading courses...
          </Text>
        </View>
      ) : error && courses.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-red-50">
            <Ionicons name="cloud-offline-outline" size={28} color="#EF4444" />
          </View>
          <Text className="mt-4 text-center font-display text-base text-ink-900">
            Couldn&apos;t load courses
          </Text>
          <Text className="mt-2 text-center font-inter text-sm text-ink-500">
            {error}
          </Text>
          <Pressable
            onPress={() => load()}
            className="mt-6 rounded-2xl bg-primary-600 px-6 py-3 active:bg-primary-700"
          >
            <Text className="font-inter-semibold text-sm text-white">
              Try again
            </Text>
          </Pressable>
        </View>
      ) : (
        <LegendList
          data={filtered}
          extraData={bookmarks}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          estimatedItemSize={280}
          recycleItems
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#4F46E5"
              colors={["#4F46E5"]}
            />
          }
          ListEmptyComponent={
            <View className="mt-20 items-center px-8">
              <Ionicons name="search-outline" size={48} color="#94A3B8" />
              <Text className="mt-3 font-display text-base text-ink-900">
                No courses found
              </Text>
              <Text className="mt-1 text-center font-inter text-sm text-ink-500">
                Try adjusting your search terms.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
