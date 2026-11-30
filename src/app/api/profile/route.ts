import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const schema = z.object({
  displayName: z.string().trim().min(2).max(100),
  country: z.string().trim().max(80).optional().default(""),
  timezone: z.string().trim().max(80).optional().default(""),
  headline: z.string().trim().min(5).max(120),
  bio: z.string().trim().min(30).max(2000),
  skills: z.array(z.string().trim().min(1).max(50)).max(20),
  hourlyRate: z.number().positive().max(100000),
  currency: z.string().length(3).default("USD")
});

export async function PATCH(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (user.role !== "FREELANCER") return NextResponse.json({ error: "Only freelancer accounts can edit this profile." }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid profile details." }, { status: 400 });
  const data = parsed.data;
  try {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { displayName: data.displayName, country: data.country || null, timezone: data.timezone || null }
      }),
      prisma.freelancerProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, headline: data.headline, bio: data.bio, skills: data.skills, hourlyRate: data.hourlyRate, currency: data.currency.toUpperCase() },
        update: { headline: data.headline, bio: data.bio, skills: data.skills, hourlyRate: data.hourlyRate, currency: data.currency.toUpperCase() }
      })
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Profile update failed", error);
    return NextResponse.json({ error: "Could not save your profile. Please try again." }, { status: 503 });
  }
}