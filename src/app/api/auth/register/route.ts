import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
export const runtime = "nodejs";
const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(72),
  role: z.enum(["CLIENT", "FREELANCER"]),
  country: z.string().trim().max(80).optional().default(""),
  timezone: z.string().trim().max(80).optional().default(""),
  headline: z.string().trim().max(120).optional().default(""),
  bio: z.string().trim().max(2000).optional().default(""),
  skills: z.array(z.string().trim().min(1).max(50)).max(20).optional().default([]),
  hourlyRate: z.number().positive().max(100000).optional().nullable(),
  currency: z.string().length(3).optional().default("USD")
});
export async function POST(request: NextRequest) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid registration details." }, { status: 400 });
    const data = parsed.data;
    const email = data.email.toLowerCase();
    const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (exists) return NextResponse.json({ error: "An account with this email already exists. Please log in." }, { status: 409 });
    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: {
        email, passwordHash, legalName: data.name, displayName: data.name,
        role: data.role, country: data.country || null, timezone: data.timezone || null,
        ...(data.role === "FREELANCER" ? { freelancerProfile: { create: {
          headline: data.headline || null, bio: data.bio || null, skills: data.skills,
          hourlyRate: data.hourlyRate ?? undefined, currency: data.currency.toUpperCase()
        } } } : {})
      },
      select: { id: true, email: true, legalName: true, role: true }
    });
    await createSession(user);
    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (error) {
    console.error("Registration failed", error);
    const missingDb = !process.env.DATABASE_URL;
    return NextResponse.json({ error: missingDb ? "Database is not connected yet. Add DATABASE_URL to enable saved accounts." : "Could not create the account. Please try again." }, { status: 503 });
  }
}