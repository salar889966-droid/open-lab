import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    const data = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    await createSession(user);
    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email, role: user.role } });
  } catch {
    return NextResponse.json({ error: process.env.DATABASE_URL ? "Please check your login details." : "Database is not connected yet. Add DATABASE_URL to enable login." }, { status: process.env.DATABASE_URL ? 400 : 503 });
  }
}