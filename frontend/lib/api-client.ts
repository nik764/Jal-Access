"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type UserProfile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: "farmer" | "owner" | "administrator";
  is_suspended: boolean;
  language: "hi" | "en";
  village: string | null;
};

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  if (!path.startsWith("/api/")) throw new Error("API requests must use an /api/ path.");

  const configuredUrl = process.env.NEXT_PUBLIC_API_URL;
  const apiUrl = configuredUrl || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");
  if (!apiUrl) throw new Error("The backend URL is not configured.");

  const headers = new Headers(init.headers);
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (session?.access_token) headers.set("Authorization", `Bearer ${session.access_token}`);
  }

  return fetch(`${apiUrl.replace(/\/+$/, "")}${path}`, {
    ...init,
    headers,
    credentials: "omit",
  });
}
