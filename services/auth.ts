import { apiCall, clearTokens, saveTokens } from "./api";

export interface User {
  _id?: string;
  username: string;
  email: string;
  avatar?: { url: string } | string;
  role?: string;
  isEmailVerified?: boolean;
  createdAt?: string;
}

export async function loginUser(username: string, password: string) {
  const res = await apiCall<any>({
    url: "/api/v1/users/login",
    method: "POST",
    body: { username, password },
    useAuth: false,
  });
  if (res.success) {
    const payload = res.data?.data ?? res.data;
    const accessToken = payload?.accessToken;
    const refreshToken = payload?.refreshToken;
    const user: User | undefined = payload?.user;
    if (accessToken) {
      await saveTokens(accessToken, refreshToken);
    }
    return { success: true as const, user, error: null };
  }
  return { success: false as const, user: null, error: res.error };
}

export async function registerUser(params: {
  username: string;
  email: string;
  password: string;
  role?: string;
}) {
  const res = await apiCall<any>({
    url: "/api/v1/users/register",
    method: "POST",
    body: {
      username: params.username,
      email: params.email,
      password: params.password,
      role: params.role ?? "USER",
    },
    useAuth: false,
  });
  if (res.success) {
    const payload = res.data?.data ?? res.data;
    return { success: true as const, user: payload?.user as User, error: null };
  }
  return { success: false as const, user: null, error: res.error };
}

export async function fetchCurrentUser() {
  const res = await apiCall<any>({
    url: "/api/v1/users/current-user",
    method: "GET",
  });
  if (res.success) {
    const payload = res.data?.data ?? res.data;
    return { success: true as const, user: payload as User, error: null };
  }
  return { success: false as const, user: null, error: res.error };
}

export async function logoutUser() {
  try {
    await apiCall({
      url: "/api/v1/users/logout",
      method: "POST",
      retries: 0,
    });
  } catch {
    // ignore — we still clear locally
  }
  await clearTokens();
}
