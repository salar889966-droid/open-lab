import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/marketplace";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
const schema = z.object({
  title: z.string().trim().min(5).max(140),
  brief: z.string().trim().min(30).max(10000),
  budgetMin: z.number().positive().optional().nullable(),
  budgetMax: z.number().positive().optional().nullable(),
  currency: z.string().length(3).default("USD"),
  engagementType: z.enum(["FIXED", "HOURLY", "RETAINER"]).default("FIXED"),
  category: z.enum(CATEGORIES).optional().nullable(),
  skills: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  desiredInterviewCount: z.number().int().min(1).max(20).default(5),
  interviewStartAt: z.string().optional().nullable(),
  interviewTimezone: z.string().max(80).optional().nullable()
}).refine(v => !v.budgetMin || !v.budgetMax || v.budgetMax >= v.budgetMin, { message: "Maximum budget must be at least the minimum budget." });
export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please register or log in as a client before submitting a project." }, { status: 401 });
  if (user.role !== "CLIENT" && user.role !== "ADMIN") return NextResponse.json({ error: "Only client accounts can submit projects." }, { status: 403 });
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid project details." }, { status: 400 });
    const d = parsed.data;
    const project = await prisma.project.create({ data: {
      clientId: user.id, title: d.title, brief: d.brief,
      budgetMin: d.budgetMin ?? undefined, budgetMax: d.budgetMax ?? undefined,
      currency: d.currency.toUpperCase(), engagementType: d.engagementType,
      category: d.category ?? undefined, skills: d.skills, desiredInterviewCount: d.desiredInterviewCount,
      interviewStartAt: d.interviewStartAt ? new Date(d.interviewStartAt) : undefined,
      interviewTimezone: d.interviewTimezone || undefined, status: "OPEN"
    }, select: { id: true, title: true, status: true, createdAt: true } });
    return NextResponse.json({ ok: true, project }, { status: 201 });
  } catch (error) {
    console.error("Project submission failed", error);
    return NextResponse.json({ error: process.env.DATABASE_URL ? "Could not save the project. Please try again." : "Database is not connected yet. Add DATABASE_URL to save projects." }, { status: 503 });
  }
}
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (user.role !== "CLIENT" && user.role !== "ADMIN") return NextResponse.json({ error: "Only clients can view submitted projects." }, { status: 403 });
  const projects = await prisma.project.findMany({
    where: user.role === "ADMIN" ? {} : { clientId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, brief: true, status: true, currency: true, budgetMin: true, budgetMax: true, skills: true, createdAt: true }
  });
  return NextResponse.json({ projects });
}