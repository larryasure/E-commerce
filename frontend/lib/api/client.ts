import axios from "axios";
import Cookies from "js-cookie";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const TOKEN_KEY = process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || "auth_token";
const REFRESH_TOKEN_KEY = "refresh_token";

const cookieOptions = {
  expires: 7,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
};

export const axiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },

});

axiosInstance.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = Cookies.get(TOKEN_KEY);

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

function clearSession() {
  Cookies.remove(TOKEN_KEY);
  Cookies.remove(REFRESH_TOKEN_KEY);
}

/*
 * Only one refresh request may run at a time. With refresh-token rotation
 * every refresh token works once, so if several requests expire together
 * and each tried to refresh, all but the first would fail.
 */
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = Cookies.get(REFRESH_TOKEN_KEY);

  if (!refreshToken) {
    throw new Error("No refresh token available");
  }

  const response = await axios.post(
    `${API_URL}/token/refresh/`,
    { refresh: refreshToken },
    { headers: { "Content-Type": "application/json" } },
  );

  const newAccessToken: string | undefined = response.data.access;
  const newRefreshToken: string | undefined = response.data.refresh;

  if (!newAccessToken) {
    throw new Error("No access token returned");
  }

  Cookies.set(TOKEN_KEY, newAccessToken, cookieOptions);

  // The backend rotates refresh tokens: the old one is now blacklisted.
  if (newRefreshToken) {
    Cookies.set(REFRESH_TOKEN_KEY, newRefreshToken, cookieOptions);
  }

  return newAccessToken;
}

// Refresh expired access token, then retry the failed request once
axiosInstance.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url === "/token/" ||
      originalRequest.url === "/token/refresh/"
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newAccessToken = await refreshPromise;

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      return axiosInstance(originalRequest);
    } catch (refreshError) {
      clearSession();

      return Promise.reject(refreshError);
    }
  },
);
