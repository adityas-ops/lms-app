# LMS App — React Native Expo Assignment

A Mini LMS mobile app built with **React Native Expo (SDK 54)** and **TypeScript (strict)** covering authentication, a course catalog backed by FreeAPI, embedded WebView content with bidirectional communication, local notifications, offline handling, and persisted state.

## 0.0 Live Android Application Link

https://expo.dev/accounts/adityaops/projects/lms-app/builds/c7d3d747-8d47-4ffa-9252-eda1a0f8d33c

## 0.1 ----Screenshots ----

<p align="center">
  <img src="assets/screenshots/1.png" width="19%" />
  <img src="assets/screenshots/2.png" width="19%" />
  <img src="assets/screenshots/3.png" width="19%" />
  <img src="assets/screenshots/4.png" width="19%" />
  <img src="assets/screenshots/5.png" width="19%" />
</p>

## 0.2 ---- Demo Video -----

<video src="https://github.com/adityas-ops/lms-app/raw/main/assets/demo.mov" width="100%" controls></video>

*If the video does not play in your browser (some browsers do not support .mov files), please [download it here](https://github.com/adityas-ops/lms-app/raw/main/assets/demo.mov).*

---

## 1. Quick start

```bash
# 1. Install
npm install

# 2. Start Metro
npm start        # or: npx expo start

# 3. Run a platform
npm run ios      # iOS simulator
npm run android  # Android emulator
npm run web      # Web (partial; notifications/webview limited)
```

Requires **Node 18+**, **Xcode 15+** (iOS) and/or **Android Studio + an Android 34 image**.

---

## 2. Environment

The API base URL is a single constant in [`services/api.ts`](./services/api.ts):

```ts
export const API_BASE_URL = "https://api.freeapi.app";
```

No `.env` file is required. The endpoints consumed are:

| Endpoint                             | Purpose                                          |
| ------------------------------------ | ------------------------------------------------ |
| `POST /api/v1/users/register`        | Create account                                   |
| `POST /api/v1/users/login`           | Exchange credentials for access + refresh tokens |
| `GET  /api/v1/users/current-user`    | Hydrate the user profile on launch               |
| `POST /api/v1/users/logout`          | Invalidate server session                        |
| `POST /api/v1/users/refresh-token`   | Silent refresh on 401                            |
| `GET  /api/v1/public/randomproducts` | Courses (treated as products)                    |
| `GET  /api/v1/public/randomusers`    | Instructors (treated as users)                   |

---

## 3. Building a dev APK

The project ships with an [`eas.json`](./eas.json) configured for three profiles. To build a shareable APK:

```bash
# Install the CLI once
npm install -g eas-cli

# Log in
eas login

# Dev client APK (hot-reload + devtools)
eas build --platform android --profile development

# Internal preview APK (production bundle, APK format)
eas build --platform android --profile preview
```

The finished `.apk` is downloadable from the build detail page on expo.dev. Attach it to a GitHub Release when submitting.

---

## 4. Folder structure

```
app/                  Expo Router routes
  _layout.tsx         Root: fonts, stores, auth gate, error boundary, toasts
  index.tsx           Redirects to /(tabs) or /auth/login
  auth/               login.tsx, register.tsx
  (tabs)/             index.tsx (courses), bookmarks.tsx, profile.tsx
  course/[id].tsx     Course details (native)
  webview/[id].tsx    Course preview (WebView with postMessage bridge)

components/
  CourseCard.tsx      Memoized list item
  ErrorBoundary.tsx   Root-level JS error boundary
  OfflineBanner.tsx   NetInfo-driven connectivity banner
  Toast.tsx           In-app toast provider + hook

services/
  api.ts              Axios instance + interceptors + apiCall() wrapper
  auth.ts             login / register / current-user / logout
  courses.ts          Normalizes products+users into Course objects
  notifications.ts    Permission, 5+ bookmark milestone, 24h reminder

store/
  authStore.ts        Zustand + SecureStore (tokens, user cache, local avatar)
  courseStore.ts      Zustand + AsyncStorage (list cache, bookmarks, enrolled, progress)
  preferencesStore.ts Zustand + AsyncStorage (notification toggle, theme)
```

---

## 5. Key architectural decisions

### 5.1 One small `apiCall` wrapper on top of a shared axios instance

`services/api.ts` exports both a configured `axios` instance (with request/response **interceptors**) and a higher-level `apiCall({ url, method, body, headers, retries, timeout, useAuth })`.

- **Request interceptor** injects the `Authorization: Bearer <token>` header from SecureStore unless the caller opts out (`useAuth: false`) or the request is the refresh call itself.
- **Response interceptor** handles `401` by triggering a single shared `refreshPromise` so parallel requests don't stampede the refresh endpoint, then retries the original request once.
- **`apiCall`** adds retry + exponential backoff for 5xx/timeouts/network errors, converts axios failures into a uniform `{ success, data, error, status }` shape, and maps errors to human-readable messages.

### 5.2 Three stores split by persistence backend

Zustand is used for global state, but each store is paired with the right persistence backend per the PDF:

| Store              | Backend          | Reason                                                            |
| ------------------ | ---------------- | ----------------------------------------------------------------- |
| `authStore`        | Expo SecureStore | Access + refresh tokens and cached user are sensitive             |
| `courseStore`      | AsyncStorage     | Bookmarks, enrolled courses, progress, list cache — non-sensitive |
| `preferencesStore` | AsyncStorage     | User prefs (notifications, theme)                                 |

Each store exposes a `hydrate()` called once on app launch from `app/_layout.tsx`.

### 5.3 Auto-login & offline-first hydration

On launch `authStore.hydrate()`:

1. Reads the token from SecureStore. No token → route to `/auth/login`.
2. Reads the cached user object from SecureStore so the UI can render **immediately** offline.
3. Fires `fetchCurrentUser()` to refresh the profile in the background.
4. Applies a locally-persisted avatar URI (AsyncStorage `lms_local_avatar_uri`) on top of the server response so the user's custom avatar survives restarts even when the API doesn't support avatar upload.

### 5.4 WebView bridge (both directions)

The WebView screen demonstrates all three mechanisms:

1. **Native → WebView (headers)** — `X-User-Name`, `X-User-Email`, `X-Course-Id`, `X-App-Source` go on the HTTP request.
2. **Native → WebView (JS injection)** — `injectedJavaScriptBeforeContentLoaded` sets `window.__LMS_USER__` so the HTML can render a personalized greeting.
3. **WebView → Native (postMessage)** — lesson clicks call `window.ReactNativeWebView.postMessage({ type: 'progress', value: N })`; native persists to `courseStore.setProgress(id, value)` so progress survives reloads and navigations. Reopening the WebView re-seeds the initial progress bar.

Both `onError` and `onHttpError` switch to a retry UI.

### 5.5 LegendList + render perf

- `CourseCard` is wrapped in `React.memo` with a custom equality that only re-renders when id/bookmark/title change.
- `renderItem` and `keyExtractor` are stable (`useCallback`), `estimatedItemSize`, and `recycleItems` are enabled.
- Images go through `expo-image` (memory + disk caching, blurhash placeholder).

### 5.6 Error resilience

- A root-level `ErrorBoundary` catches JS rendering errors and shows a recovery screen.
- `OfflineBanner` is driven by `@react-native-community/netinfo` and sits above the Stack.
- `apiCall` has retry, timeout, and user-friendly error strings.
- Both critical list screens (courses, bookmarks) render empty-state and error-state UIs.

### 5.7 Notifications

Handled in `services/notifications.ts`:

- Requests permission on first launch.
- Fires a one-time notification when the bookmark count hits 5 (resets if the user drops back to 0 bookmarks).
- Schedules a 24-hour inactivity reminder every time the app is opened; the previous schedule is cancelled so we don't stack reminders.

---

## 6. Known issues / limitations

- **Profile picture is stored locally only.** The FreeAPI endpoint doesn't accept avatar uploads, so the picked image URI is persisted in AsyncStorage and re-applied on every hydrate. If the chosen image is deleted from the device, the avatar falls back to the API value.
- **Token refresh depends on the API** returning `accessToken` + `refreshToken` on `/api/v1/users/refresh-token`. On failure, the user is logged out.
- **WebView progress is per-course only** and resets if the user clears app storage. There is no server sync.
- **Dark mode** is not implemented yet — the `preferencesStore` exposes a `theme` field wired for future use.
- **Tests** — the project is set up to run `tsc --noEmit` and `expo-doctor` cleanly, but Jest is not configured here.

---

## 7. Scripts

```bash
npm start           # Expo dev server
npm run ios         # iOS simulator
npm run android     # Android emulator
npm run web         # Web
npm run lint        # expo lint
npx tsc --noEmit    # TypeScript strict check
npx expo-doctor     # Config + dependency validation
```

---
