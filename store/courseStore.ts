import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Course, fetchCourses } from "@/services/courses";
import { maybeFireBookmarkMilestone } from "@/services/notifications";

const BOOKMARKS_KEY = "lms_bookmarks";
const ENROLLED_KEY = "lms_enrolled";
const PROGRESS_KEY = "lms_progress";
const COURSES_CACHE_KEY = "lms_courses_cache";

interface CourseState {
  courses: Course[];
  bookmarks: Record<string, Course>;
  enrolled: Record<string, boolean>;
  progress: Record<string, number>;
  loading: boolean;
  refreshing: boolean;
  hydrated: boolean;
  error: string | null;
  searchQuery: string;

  hydrate: () => Promise<void>;
  load: (opts?: { refresh?: boolean }) => Promise<void>;
  setSearch: (q: string) => void;
  toggleBookmark: (course: Course) => Promise<void>;
  isBookmarked: (id: string) => boolean;
  enroll: (id: string) => Promise<void>;
  isEnrolled: (id: string) => boolean;
  getProgress: (id: string) => number;
  setProgress: (id: string, value: number) => Promise<void>;
  getById: (id: string) => Course | undefined;
}

export const useCourseStore = create<CourseState>((set, get) => ({
  courses: [],
  bookmarks: {},
  enrolled: {},
  progress: {},
  loading: false,
  refreshing: false,
  hydrated: false,
  error: null,
  searchQuery: "",

  hydrate: async () => {
    try {
      const [bookmarksRaw, enrolledRaw, progressRaw, cacheRaw] =
        await Promise.all([
          AsyncStorage.getItem(BOOKMARKS_KEY),
          AsyncStorage.getItem(ENROLLED_KEY),
          AsyncStorage.getItem(PROGRESS_KEY),
          AsyncStorage.getItem(COURSES_CACHE_KEY),
        ]);
      set({
        bookmarks: bookmarksRaw ? JSON.parse(bookmarksRaw) : {},
        enrolled: enrolledRaw ? JSON.parse(enrolledRaw) : {},
        progress: progressRaw ? JSON.parse(progressRaw) : {},
        courses: cacheRaw ? JSON.parse(cacheRaw) : [],
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  load: async (opts = {}) => {
    const { refresh = false } = opts;
    if (refresh) set({ refreshing: true, error: null });
    else set({ loading: true, error: null });

    const res = await fetchCourses();
    if (res.success) {
      set({
        courses: res.courses,
        loading: false,
        refreshing: false,
        error: null,
      });
      await AsyncStorage.setItem(
        COURSES_CACHE_KEY,
        JSON.stringify(res.courses),
      );
    } else {
      set({
        loading: false,
        refreshing: false,
        error: res.error ?? "Failed to load courses",
      });
    }
  },

  setSearch: (q) => set({ searchQuery: q }),

  toggleBookmark: async (course) => {
    const current = { ...get().bookmarks };
    if (current[course.id]) {
      delete current[course.id];
    } else {
      current[course.id] = course;
    }
    set({ bookmarks: current });
    await AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(current));
    await maybeFireBookmarkMilestone(Object.keys(current).length);
  },

  isBookmarked: (id) => Boolean(get().bookmarks[id]),

  enroll: async (id) => {
    const enrolled = { ...get().enrolled, [id]: true };
    set({ enrolled });
    await AsyncStorage.setItem(ENROLLED_KEY, JSON.stringify(enrolled));
  },

  isEnrolled: (id) => Boolean(get().enrolled[id]),

  getProgress: (id) => get().progress[id] ?? 0,

  setProgress: async (id, value) => {
    const progress = { ...get().progress, [id]: value };
    set({ progress });
    await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  },

  getById: (id) => get().courses.find((c) => c.id === id),
}));
