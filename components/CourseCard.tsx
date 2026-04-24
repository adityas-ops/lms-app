import React, { memo } from "react";
import { Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Course } from "@/services/courses";

interface Props {
  course: Course;
  bookmarked: boolean;
  onToggleBookmark: (course: Course) => void;
}

function CourseCardBase({ course, bookmarked, onToggleBookmark }: Props) {
  const router = useRouter();

  return (
    <View
      className="mx-4 mb-4 overflow-visible rounded-2xl bg-white"
      style={{
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 2,
      }}
    >
      <Pressable
        onPress={() => router.push(`/course/${course.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`Open course ${course.title}`}
        className="overflow-hidden rounded-2xl"
        android_ripple={{ color: "rgba(79,70,229,0.08)" }}
      >
        <View className="relative">
          <Image
            source={{ uri: course.thumbnail }}
            style={{ width: "100%", height: 160 }}
            contentFit="cover"
            transition={200}
            placeholder={{ blurhash: "L6Pj0^jE.AyE_3t7t7R**0o#DgR4" }}
          />
          <View className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1">
            <Text className="font-inter-medium text-xs text-white">
              {course.category}
            </Text>
          </View>
        </View>

        <View className="p-4">
          <Text
            className="font-display text-base text-ink-900"
            numberOfLines={2}
          >
            {course.title}
          </Text>
          <Text
            className="mt-1 font-inter text-sm text-ink-500"
            numberOfLines={2}
          >
            {course.description}
          </Text>

          <View className="mt-3 flex-row items-center justify-between">
            <View className="flex-row items-center">
              {course.instructor.avatar ? (
                <Image
                  source={{ uri: course.instructor.avatar }}
                  style={{ width: 28, height: 28, borderRadius: 14 }}
                  contentFit="cover"
                />
              ) : (
                <View className="h-7 w-7 items-center justify-center rounded-full bg-primary-100">
                  <Ionicons name="person" size={14} color="#4F46E5" />
                </View>
              )}
              <Text
                className="ml-2 font-inter-medium text-xs text-ink-700"
                numberOfLines={1}
              >
                {course.instructor.name}
              </Text>
            </View>
            <View className="flex-row items-center">
              <Ionicons name="star" size={13} color="#F59E0B" />
              <Text className="ml-1 font-inter-semibold text-xs text-ink-700">
                {course.rating.toFixed(1)}
              </Text>
              <Text className="ml-3 font-inter-bold text-sm text-primary-600">
                ${course.price}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>

      <Pressable
        hitSlop={12}
        onPress={() => onToggleBookmark(course)}
        accessibilityRole="button"
        accessibilityLabel={
          bookmarked
            ? `Remove ${course.title} from bookmarks`
            : `Save ${course.title} to bookmarks`
        }
        accessibilityState={{ selected: bookmarked }}
        className="absolute right-3 top-3 h-10 w-10 items-center justify-center rounded-full bg-white/95"
        style={{
          shadowColor: "#0F172A",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.12,
          shadowRadius: 4,
          elevation: 3,
        }}
      >
        <Ionicons
          name={bookmarked ? "bookmark" : "bookmark-outline"}
          size={18}
          color={bookmarked ? "#4F46E5" : "#0F172A"}
        />
      </Pressable>
    </View>
  );
}

export const CourseCard = memo(
  CourseCardBase,
  (a, b) =>
    a.course.id === b.course.id &&
    a.bookmarked === b.bookmarked &&
    a.course.title === b.course.title,
);
