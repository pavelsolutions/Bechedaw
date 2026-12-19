import { API_BASE_URL } from "@/lib/api";

export async function getBackendToken(): Promise<string | null> {
  const response = await fetch("/api/auth/token", {
    credentials: "include",
  });
  if (!response.ok) return null;
  const result = await response.json();
  return typeof result.token === "string" ? result.token : null;
}

export async function apiRequest(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await getBackendToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });
}

export type ApiResult<T> = {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
};

export async function apiJson<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<ApiResult<T>> {
  try {
    const response = await apiRequest(path, init);
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: result?.error?.message || "Something went wrong. Please try again.",
      };
    }
    return {
      ok: true,
      status: response.status,
      data: result?.data as T,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: "Could not reach the server. Please try again.",
    };
  }
}
