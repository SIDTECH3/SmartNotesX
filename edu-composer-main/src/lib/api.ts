export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

const AUTH_TOKEN_KEY = "smartnotesx_auth_token";
const OLD_TOKEN_KEY = "educomposer_auth_token";

// Migrate old token to new key, then clear old key
(function migrateToken() {
  try {
    const old = localStorage.getItem(OLD_TOKEN_KEY);
    if (old) {
      localStorage.setItem(AUTH_TOKEN_KEY, old);
      localStorage.removeItem(OLD_TOKEN_KEY);
    }
  } catch { /* ignore */ }
})();

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

function joinApi(path: string): string {
  const base = API_URL.replace(/\/$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

export async function apiRequest(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (
    init.body &&
    typeof init.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  const token = getAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(joinApi(path), { ...init, headers });
}

export async function apiJson<T = unknown>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await apiRequest(path, init);
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

export function getErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "error" in data) {
    const err = (data as { error: unknown }).error;
    if (typeof err === "string") return err;
  }
  return fallback;
}
