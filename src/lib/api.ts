let currentCsrfToken = "";

export function setCsrfToken(token: string) {
  currentCsrfToken = token || "";
}

export function getCsrfToken(): string {
  return currentCsrfToken;
}

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;

  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipCsrf?: boolean;
}

export async function apiRequest<T = any>(url: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");

  let body: BodyInit | undefined;
  if (options.body !== undefined) {
    if (options.body instanceof FormData) {
      body = options.body;
    } else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(options.body);
    }
  }

  if (!options.skipCsrf && !["GET", "HEAD", "OPTIONS"].includes(method) && currentCsrfToken) {
    headers.set("x-csrf-token", currentCsrfToken);
  }

  const response = await fetch(url, {
    ...options,
    method,
    headers,
    body,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type") || "";
  let data: any = {};
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = {};
    }
  } else {
    const text = await response.text().catch(() => "");
    data = { message: text };
  }

  if (data && typeof data.csrfToken === "string" && data.csrfToken) {
    setCsrfToken(data.csrfToken);
  }

  if (!response.ok) {
    const message = data?.error || data?.message || `Request failed (${response.status})`;
    throw new ApiError(String(message), response.status, data || {});
  }

  return data as T;
}

export const api = {
  get: <T = any>(url: string) => apiRequest<T>(url, { method: "GET" }),
  post: <T = any>(url: string, body?: unknown) => apiRequest<T>(url, { method: "POST", body }),
  patch: <T = any>(url: string, body?: unknown) => apiRequest<T>(url, { method: "PATCH", body }),
  put: <T = any>(url: string, body?: unknown) => apiRequest<T>(url, { method: "PUT", body }),
  delete: <T = any>(url: string, body?: unknown) => apiRequest<T>(url, { method: "DELETE", body }),
};
