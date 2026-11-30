import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

type User = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;
export type Guard = { user: User; error?: undefined } | { user?: undefined; error: NextResponse };

/** Server-side authentication + role check for API routes. */
export async function requireRole(...roles: string[]): Promise<Guard> {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: "Please log in." }, { status: 401 }) };
  if (!roles.includes(user.role)) return { error: NextResponse.json({ error: "Your account type cannot perform this action." }, { status: 403 }) };
  return { user };
}
