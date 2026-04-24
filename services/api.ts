import axios, {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
  Method,
} from "axios";
import * as SecureStore from "expo-secure-store";

export const API_BASE_URL = "https://api.freeapi.app";
export const TOKEN_KEY = "lms_access_token";
export const REFRESH_TOKEN_KEY = "lms_refresh_token";

export interface ApiOptions {
  url: string;
  method?: Method;
  body?: any;
  headers?: Record<string, string>;
  retries?: number;
  timeout?: number;
  useAuth?: boolean;
  params?: Record<string, any>;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data: T | null;
  error: string | null;
  status: number;
}

type ExtendedConfig = InternalAxiosRequestConfig & {
  __isRefreshCall?: boolean;
  __retried?: boolean;
  __useAuth?: boolean;
};

export const instance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

instance.interceptors.request.use(async (config) => {
  const cfg = config as ExtendedConfig;
  cfg.headers = cfg.headers ?? ({} as any);
  if (!cfg.headers["Content-Type"]) {
    cfg.headers["Content-Type"] = "application/json";
  }
  cfg.headers["Accept"] = "application/json";

  if (cfg.__useAuth !== false && !cfg.__isRefreshCall) {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (token) cfg.headers["Authorization"] = `Bearer ${token}`;
  }
  return cfg;
});

let refreshPromise: Promise<boolean> | null = null;

instance.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as ExtendedConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      original &&
      !original.__retried &&
      !original.__isRefreshCall &&
      original.__useAuth !== false
    ) {
      original.__retried = true;
      if (!refreshPromise) refreshPromise = performRefresh();
      const ok = await refreshPromise;
      refreshPromise = null;
      if (ok) {
        const newToken = await SecureStore.getItemAsync(TOKEN_KEY);
        if (newToken) {
          original.headers = original.headers ?? ({} as any);
          original.headers["Authorization"] = `Bearer ${newToken}`;
        }
        return instance.request(original);
      }
    }
    return Promise.reject(error);
  },
);

async function performRefresh(): Promise<boolean> {
  try {
    const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    if (!refreshToken) return false;
    const res = await instance.request<any>({
      url: "/api/v1/users/refresh-token",
      method: "POST",
      data: { refreshToken },
      __isRefreshCall: true,
      __useAuth: false,
    } as ExtendedConfig);
    const payload = res.data?.data ?? res.data;
    if (payload?.accessToken) {
      await saveTokens(payload.accessToken, payload.refreshToken);
      return true;
    }
    return false;
  } catch {
    await clearTokens();
    return false;
  }
}

function friendlyError(err: AxiosError): string {
  if (err.code === "ECONNABORTED") return "Request timed out. Please try again.";
  if (err.message === "Network Error")
    return "Network error. Check your internet connection.";
  const data: any = err.response?.data;
  if (data?.message) return String(data.message);
  if (data?.error) return String(data.error);
  if (err.response?.status === 401) return "Session expired. Please log in again.";
  if (err.response?.status === 404) return "Resource not found.";
  if (err.response && err.response.status >= 500)
    return "Server error. Please try again later.";
  return err.message || "Something went wrong.";
}

export async function apiCall<T = any>(opts: ApiOptions): Promise<ApiResponse<T>> {
  const {
    url,
    method = "GET",
    body,
    headers = {},
    retries = 2,
    timeout = 15000,
    useAuth = true,
    params,
  } = opts;

  const config: AxiosRequestConfig & { __useAuth?: boolean } = {
    url,
    method,
    data: body,
    params,
    timeout,
    headers,
    __useAuth: useAuth,
  };

  let lastError: AxiosError | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await instance.request<T>(config);
      return {
        success: true,
        data: res.data,
        error: null,
        status: res.status,
      };
    } catch (err) {
      const axErr = err as AxiosError;
      lastError = axErr;
      const status = axErr.response?.status ?? 0;

      const shouldRetry =
        attempt < retries &&
        (status === 0 || status >= 500 || axErr.code === "ECONNABORTED");

      if (!shouldRetry) break;
      await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
    }
  }

  return {
    success: false,
    data: null,
    error: friendlyError(lastError!),
    status: lastError?.response?.status ?? 0,
  };
}

export async function saveTokens(accessToken: string, refreshToken?: string) {
  await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
  if (refreshToken) {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export async function clearTokens() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}

export async function refreshAuthToken(): Promise<boolean> {
  return performRefresh();
}
