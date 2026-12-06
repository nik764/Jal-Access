import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { demoSessionCookieName, verifyDemoSession, type DemoRole } from "@/lib/demo-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile } from "@/lib/api-client";

export type AppRole = "farmer" | "owner" | "administrator";

export async function requireRole(role: AppRole) {
  if (process.env.DEMO_MODE === "true") {
    const cookieStore = await cookies();
    const demoSession = await verifyDemoSession(cookieStore.get(demoSessionCookieName)?.value);
    if (demoSession) {
      if (demoSession.role !== role) {
        redirect(`/${demoSession.role === "administrator" ? "admin" : demoSession.role}`);
      }
      return { demo: true as const, profile: { ...demoSession, language: "hi" }, user: { id: demoSession.userId } };
    }
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?reason=setup");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: { session } } = await supabase.auth.getSession();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");
  if (!session?.access_token || !apiUrl) redirect("/login?reason=setup");
  let profile: UserProfile | null = null;
  try {
    const response = await fetch(`${apiUrl.replace(/\/+$/, "")}/api/profile`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });
    if (response.ok) {
      const body = await response.json() as { profile?: UserProfile };
      profile = body.profile || null;
    }
  } catch {
    redirect("/login?reason=backend");
  }
  if (!profile || profile.is_suspended || profile.role !== role) {
    redirect(profile?.role && !profile.is_suspended ? `/${profile.role === "administrator" ? "admin" : profile.role}` : "/login?reason=unauthorized");
  }
  return { demo: false as const, supabase, user, profile };
}
