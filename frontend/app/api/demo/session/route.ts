import { NextRequest, NextResponse } from "next/server";
import { createDemoSession, demoSessionCookie, type DemoRole } from "@/lib/demo-auth";

const accounts: Record<DemoRole, { phone: string; password: string; name: string; userId: string }> = {
  farmer: { phone: "9999999991", password: "Farmer@123", name: "Ramesh Kumar", userId: "farmer-1" },
  owner: { phone: "9999999992", password: "Owner@123", name: "Suresh Malik", userId: "owner-1" },
  administrator: { phone: "9999999993", password: "Admin@123", name: "Jal Access Admin", userId: "admin-1" },
};

export async function POST(request: NextRequest) {
  if (process.env.DEMO_MODE !== "true") {
    return NextResponse.json({ error: "Demo mode is disabled." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter a valid demo account." }, { status: 400 });
  }

  if (!body || typeof body !== "object") return NextResponse.json({ error: "Enter a valid demo account." }, { status: 400 });
  const { role, phone, password } = body as { role?: unknown; phone?: unknown; password?: unknown };
  if (typeof role !== "string" || !Object.hasOwn(accounts, role) || typeof phone !== "string" || typeof password !== "string") {
    return NextResponse.json({ error: "Enter a valid demo account." }, { status: 400 });
  }

  const account = accounts[role as DemoRole];
  if (account.phone !== phone.trim() || account.password !== password) {
    return NextResponse.json({ error: "The selected role and demo credentials do not match." }, { status: 401 });
  }

  try {
    const token = await createDemoSession({ role: role as DemoRole, userId: account.userId, name: account.name, phone: account.phone });
    const response = NextResponse.json({ role });
    response.cookies.set(demoSessionCookie(token));
    for (const cookie of request.cookies.getAll().filter(item => item.name.startsWith("sb-"))) {
      response.cookies.set({ name: cookie.name, value: "", path: "/", maxAge: 0 });
    }
    return response;
  } catch (error) {
    console.error("Could not create the demo session.", error);
    return NextResponse.json({ error: "Demo authentication is not configured on this server." }, { status: 503 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({ name: "jal-demo-session", value: "", path: "/", maxAge: 0 });
  return response;
}
