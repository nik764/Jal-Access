import { createClient, type User } from "@supabase/supabase-js";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { execute, query } from "./db.js";
import type { RowDataPacket } from "mysql2/promise";

export type AppRole = "farmer" | "owner" | "administrator";

export type UserProfile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: AppRole;
  is_suspended: boolean;
  language: "hi" | "en";
  village: string | null;
};

export type AuthContext = {
  user: User;
  profile: UserProfile;
};

type ProfileRow = RowDataPacket & UserProfile;

declare global {
  namespace Express {
    interface Locals {
      auth: AuthContext;
    }
  }
}

export function hasSupabaseConfig(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

function createAuthClient(accessToken: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase authentication is not configured.");
  return createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function requireAuth(allowedRoles?: AppRole[]): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    void (async () => {
      if (!hasSupabaseConfig()) {
        res.status(503).json({ error: "Authentication is not configured." });
        return;
      }

      const authorization = req.header("authorization") || "";
      const match = /^Bearer\s+(.+)$/i.exec(authorization);
      if (!match) {
        res.status(401).json({ error: "Authentication required." });
        return;
      }

      const authClient = createAuthClient(match[1]);
      const { data: { user }, error: authError } = await authClient.auth.getUser(match[1]);
      if (authError || !user) {
        res.status(401).json({ error: "Authentication required." });
        return;
      }

      let profiles = await query<ProfileRow[]>(
        "SELECT id,full_name,phone,role,is_suspended,language,village FROM profiles WHERE id=? LIMIT 1",
        [user.id],
      );
      if (!profiles[0]) {
        const requestedRole = user.user_metadata?.role;
        const role: AppRole = requestedRole === "owner" ? "owner" : "farmer";
        const fullName = typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
          ? user.user_metadata.full_name.trim().slice(0, 100)
          : "Jal Access User";
        const phone = typeof user.phone === "string" ? user.phone : null;
        const village = typeof user.user_metadata?.village === "string"
          ? user.user_metadata.village.trim().slice(0, 100) : null;
        const language = user.user_metadata?.language === "en" ? "en" : "hi";
        await execute(
          "INSERT IGNORE INTO profiles (id,full_name,phone,role,language,village) VALUES (?,?,?,?,?,?)",
          [user.id, fullName, phone, role, language, village],
        );
        profiles = await query<ProfileRow[]>(
          "SELECT id,full_name,phone,role,is_suspended,language,village FROM profiles WHERE id=? LIMIT 1",
          [user.id],
        );
      }
      const profile = profiles[0];
      if (!profile) {
        res.status(403).json({ error: "User profile is unavailable." });
        return;
      }
      if (profile.is_suspended) {
        res.status(403).json({ error: "This account is suspended." });
        return;
      }
      if (allowedRoles && !allowedRoles.includes(profile.role as AppRole)) {
        res.status(403).json({ error: "You are not allowed to perform this action." });
        return;
      }

      res.locals.auth = { user, profile };
      next();
    })().catch(next);
  };
}
