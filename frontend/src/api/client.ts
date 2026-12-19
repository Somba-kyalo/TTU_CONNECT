const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || "/api/v1";

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown> | null;

  constructor(
    message: string,
    status: number,
    data: Record<string, unknown> | null = null,
  ) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export function extractErrorMessage(
  err: unknown,
  fallback = "Something went wrong.",
): string {
  if (err instanceof ApiError && err.data) {
    if (typeof err.data.detail === "string") return err.data.detail;
    const firstKey = Object.keys(err.data)[0];
    if (firstKey) {
      const val = err.data[firstKey];
      if (Array.isArray(val) && typeof val[0] === "string") return val[0];
      if (typeof val === "string") return val;
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh/`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        inMemoryAccessToken = null;
        return null;
      }

      const data = (await res.json()) as { access?: string };
      inMemoryAccessToken = data.access ?? null;
      return inMemoryAccessToken;
    } catch {
      inMemoryAccessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions extends RequestInit {
  skipAuthRefresh?: boolean;
  skipAuthorization?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    skipAuthRefresh = false,
    skipAuthorization = false,
    headers: customHeaders,
    body,
    ...rest
  } = options;

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(customHeaders as Record<string, string> | undefined),
  };

  if (inMemoryAccessToken && !skipAuthorization) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  let response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    body,
    headers,
    credentials: "include",
  });

  if (response.status === 401 && !skipAuthRefresh) {
    const nextToken = await refreshAccessToken();

    if (nextToken) {
      headers.Authorization = `Bearer ${nextToken}`;

      response = await fetch(`${API_BASE}${path}`, {
        ...rest,
        body,
        headers,
        credentials: "include",
      });
    }
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const message =
      (data && typeof data.detail === "string" && data.detail) ||
      `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, data);
  }

  return data as T;
}
