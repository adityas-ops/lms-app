import React, { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCourseStore } from "@/store/courseStore";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/components/Toast";

function buildHtml(params: {
  title: string;
  description: string;
  instructor: string;
  rating: number;
  price: number;
  category: string;
  thumbnail: string;
  initialProgress: number;
}) {
  const {
    title,
    description,
    instructor,
    rating,
    price,
    category,
    thumbnail,
    initialProgress,
  } = params;

  const safe = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
    <title>${safe(title)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@600;700&display=swap" rel="stylesheet">
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; padding: 0; font-family: 'Inter', -apple-system, system-ui, sans-serif; background: #F8FAFC; color: #0F172A; }
      .hero { position: relative; height: 220px; background: linear-gradient(135deg, #4F46E5, #6366F1); overflow: hidden; }
      .hero img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.85; }
      .hero .overlay { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.65) 100%); }
      .hero .pill { position: absolute; top: 20px; left: 20px; background: rgba(255,255,255,0.92); color: #4F46E5; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
      .hero h1 { position: absolute; bottom: 18px; left: 20px; right: 20px; color: white; font-family: 'Poppins', sans-serif; font-size: 22px; font-weight: 700; margin: 0; line-height: 1.25; }
      .container { padding: 20px; }
      .meta-row { display: flex; gap: 12px; margin-bottom: 16px; }
      .meta { flex: 1; background: white; padding: 14px; border-radius: 16px; text-align: center; border: 1px solid #E2E8F0; }
      .meta .label { font-size: 11px; color: #64748B; }
      .meta .value { font-family: 'Poppins', sans-serif; font-size: 16px; font-weight: 600; color: #0F172A; margin-top: 4px; }
      .card { background: white; padding: 18px; border-radius: 16px; border: 1px solid #E2E8F0; margin-bottom: 14px; }
      .card h2 { font-family: 'Poppins', sans-serif; font-size: 15px; font-weight: 600; margin: 0 0 12px 0; color: #0F172A; }
      .card p { margin: 0; font-size: 14px; line-height: 1.6; color: #334155; }
      .lesson { display: flex; align-items: center; padding: 12px 0; border-bottom: 1px solid #F1F5F9; cursor: pointer; }
      .lesson:last-child { border-bottom: none; }
      .lesson .num { width: 28px; height: 28px; border-radius: 50%; background: #EEF2FF; color: #4F46E5; font-weight: 600; font-size: 12px; display: flex; align-items: center; justify-content: center; margin-right: 12px; }
      .lesson.done .num { background: #10B981; color: white; }
      .lesson .title { flex: 1; font-size: 14px; font-weight: 500; }
      .lesson.done .title { text-decoration: line-through; color: #94A3B8; }
      .lesson .dur { font-size: 12px; color: #64748B; }
      .greet { background: linear-gradient(135deg, #EEF2FF, #E0E7FF); border-radius: 16px; padding: 14px 18px; margin-bottom: 14px; font-size: 13px; color: #3730A3; }
      .greet strong { color: #312E81; }
      .progress { height: 8px; background: #E2E8F0; border-radius: 999px; overflow: hidden; margin: 8px 0 16px; }
      .progress-bar { height: 100%; background: linear-gradient(90deg, #4F46E5, #6366F1); transition: width 0.3s ease; }
      .progress-label { display: flex; justify-content: space-between; font-size: 12px; color: #64748B; margin-bottom: 4px; }
    </style>
  </head>
  <body>
    <div class="hero">
      <img src="${safe(thumbnail)}" onerror="this.style.display='none'" />
      <div class="overlay"></div>
      <div class="pill">${safe(category)}</div>
      <h1>${safe(title)}</h1>
    </div>

    <div class="container">
      <div id="greeting" class="greet" style="display:none;">
        👋 Welcome back, <strong id="user-name"></strong>! Tap a lesson to mark it complete.
      </div>

      <div class="meta-row">
        <div class="meta"><div class="label">Instructor</div><div class="value">${safe(instructor)}</div></div>
        <div class="meta"><div class="label">Rating</div><div class="value">⭐ ${rating.toFixed(1)}</div></div>
        <div class="meta"><div class="label">Price</div><div class="value">$${price}</div></div>
      </div>

      <div class="card">
        <h2>Course progress</h2>
        <div class="progress-label"><span id="progress-text">0% complete</span><span id="progress-count">0 / 4 lessons</span></div>
        <div class="progress"><div id="progress-bar" class="progress-bar" style="width: 0%"></div></div>
      </div>

      <div class="card">
        <h2>About this course</h2>
        <p>${safe(description)}</p>
      </div>

      <div class="card">
        <h2>What you&apos;ll learn</h2>
        <div class="lesson" data-id="1"><div class="num">1</div><div class="title">Introduction &amp; setup</div><div class="dur">12m</div></div>
        <div class="lesson" data-id="2"><div class="num">2</div><div class="title">Core concepts</div><div class="dur">28m</div></div>
        <div class="lesson" data-id="3"><div class="num">3</div><div class="title">Hands-on practice</div><div class="dur">45m</div></div>
        <div class="lesson" data-id="4"><div class="num">4</div><div class="title">Final project</div><div class="dur">1h 10m</div></div>
      </div>
    </div>

    <script>
      (function () {
        var TOTAL = 4;
        var completed = new Set();
        var initial = ${Math.round(initialProgress)};
        var initialDone = Math.round((initial / 100) * TOTAL);
        for (var i = 1; i <= initialDone; i++) completed.add(String(i));

        function post(msg) {
          try {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify(msg));
            }
          } catch (e) {}
        }

        function render() {
          var lessons = document.querySelectorAll('.lesson');
          lessons.forEach(function (el) {
            var id = el.getAttribute('data-id');
            if (completed.has(id)) el.classList.add('done');
            else el.classList.remove('done');
          });
          var pct = Math.round((completed.size / TOTAL) * 100);
          document.getElementById('progress-bar').style.width = pct + '%';
          document.getElementById('progress-text').textContent = pct + '% complete';
          document.getElementById('progress-count').textContent = completed.size + ' / ' + TOTAL + ' lessons';
          post({ type: 'progress', value: pct, completed: completed.size, total: TOTAL });
        }

        document.querySelectorAll('.lesson').forEach(function (el) {
          el.addEventListener('click', function () {
            var id = el.getAttribute('data-id');
            if (completed.has(id)) completed.delete(id);
            else {
              completed.add(id);
              post({ type: 'lesson_completed', lessonId: id });
            }
            render();
          });
        });

        try {
          var name = window.__LMS_USER__ || '';
          if (name) {
            var box = document.getElementById('greeting');
            var label = document.getElementById('user-name');
            label.textContent = name;
            box.style.display = 'block';
          }
        } catch (e) {}

        render();
        post({ type: 'ready' });
      })();
    </script>
  </body>
</html>`;
}

export default function CourseWebViewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const course = useCourseStore((s) => s.getById(id!));
  const savedProgress = useCourseStore((s) => s.getProgress(id!));
  const setProgress = useCourseStore((s) => s.setProgress);
  const user = useAuthStore((s) => s.user);
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const webViewRef = useRef<WebView>(null);

  const html = useMemo(() => {
    if (!course) return "";
    return buildHtml({
      title: course.title,
      description: course.description,
      instructor: course.instructor.name,
      rating: course.rating,
      price: course.price,
      category: course.category,
      thumbnail: course.thumbnail,
      initialProgress: savedProgress,
    });
  }, [course, savedProgress]);

  const injectedJS = useMemo(() => {
    const name = user?.username ?? "";
    return `
      window.__LMS_USER__ = ${JSON.stringify(name)};
      true;
    `;
  }, [user?.username]);

  const handleMessage = async (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "progress" && typeof msg.value === "number" && id) {
        await setProgress(id, msg.value);
      } else if (msg.type === "lesson_completed") {
        toast.success(`Lesson ${msg.lessonId} completed`);
      }
    } catch {
      // ignore malformed messages
    }
  };

  if (!course) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <Text className="font-display text-base text-ink-900">
          Course not found
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <View className="flex-row items-center border-b border-ink-100 px-3 py-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-10 w-10 items-center justify-center rounded-full active:bg-ink-100"
        >
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
        </Pressable>
        <Text
          className="ml-1 flex-1 font-display text-base text-ink-900"
          numberOfLines={1}
        >
          {course.title}
        </Text>
        <Pressable
          onPress={() => webViewRef.current?.reload()}
          accessibilityRole="button"
          accessibilityLabel="Reload content"
          className="h-10 w-10 items-center justify-center rounded-full active:bg-ink-100"
        >
          <Ionicons name="refresh" size={18} color="#0F172A" />
        </Pressable>
      </View>

      <View className="flex-1">
        {error ? (
          <View className="flex-1 items-center justify-center px-8">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-red-50">
              <Ionicons name="warning-outline" size={28} color="#EF4444" />
            </View>
            <Text className="mt-4 font-display text-base text-ink-900">
              Failed to load content
            </Text>
            <Text className="mt-2 text-center font-inter text-sm text-ink-500">
              {error}
            </Text>
            <Pressable
              onPress={() => {
                setError(null);
                setLoading(true);
                webViewRef.current?.reload();
              }}
              accessibilityRole="button"
              accessibilityLabel="Retry loading content"
              className="mt-6 rounded-2xl bg-primary-600 px-6 py-3 active:bg-primary-700"
            >
              <Text className="font-inter-semibold text-sm text-white">
                Retry
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <WebView
              ref={webViewRef}
              originWhitelist={["*"]}
              source={{
                html,
                baseUrl: "https://lms.app",
                headers: {
                  "X-User-Name": user?.username ?? "",
                  "X-User-Email": user?.email ?? "",
                  "X-Course-Id": course.id,
                  "X-App-Source": "lms-native",
                },
              }}
              injectedJavaScriptBeforeContentLoaded={injectedJS}
              onMessage={handleMessage}
              onLoadEnd={() => setLoading(false)}
              onError={(e) => {
                setError(
                  e.nativeEvent.description ?? "Unable to display content.",
                );
                setLoading(false);
              }}
              onHttpError={(e) => {
                setError(
                  `Content request failed (${e.nativeEvent.statusCode}).`,
                );
                setLoading(false);
              }}
              startInLoadingState
              renderLoading={() => (
                <View className="absolute inset-0 items-center justify-center bg-white">
                  <ActivityIndicator size="large" color="#4F46E5" />
                </View>
              )}
            />
            {loading && (
              <View className="absolute inset-0 items-center justify-center bg-white/70">
                <ActivityIndicator size="large" color="#4F46E5" />
              </View>
            )}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
