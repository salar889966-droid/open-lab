import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { requireRole } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";

const schema = z.object({
  projectId: z.string().min(1),
  coverLetter: z.string().trim().min(30, "Describe your approach in at least 30 characters.").max(5000),
  price: z.number().positive().max(100000000),
  deliveryDays: z.number().int().min(1).max(730)
});

/** Freelancer: list own proposals. */
export async function GET() {
  const g = await requireRole("FREELANCER");
  if (g.error) return g.error;
  const proposals = await prisma.proposal.findMany({
    where: { freelancerId: g.user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, coverLetter: true, price: true, currency: true, deliveryDays: true, status: true, createdAt: true, project: { select: { id: true, title: true, status: true } } }
  });
  return NextResponse.json({ proposals });
}

/** Freelancer: submit a proposal to an open project. */
export async function POST(request: NextRequest) {
  const g = await requireRole("FREELANCER");
  if (g.error) return g.error;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid proposal." }, { status: 400 });
  const d = parsed.data;
  const project = await prisma.project.findUnique({ where: { id: d.projectId }, select: { id: true, status: true, currency: true, clientId: true } });
  if (!project || project.status !== "OPEN") return NextResponse.json({ error: "This project is not open for proposals." }, { status: 404 });
  if (project.clientId === g.user.id) return NextResponse.json({ error: "You cannot bid on your own project." }, { status: 403 });
  try {
    const proposal = await prisma.proposal.create({
      data: { projectId: project.id, freelancerId: g.user.id, coverLetter: d.coverLetter, price: d.price, currency: project.currency, deliveryDays: d.deliveryDays },
      select: { id: true, status: true }
    });
    return NextResponse.json({ ok: true, proposal }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return NextResponse.json({ error: "You have already submitted a proposal to this project." }, { status: 409 });
    console.error("Proposal create failed", e);
    return NextResponse.json({ error: "Could not submit the proposal. Please try again." }, { status: 503 });
  }
}
