import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";

const schema = z.object({ status: z.enum(["DRAFT", "OPEN", "CLOSED"]) });

/** Client (owner) manages project status. HIRED is only reachable by accepting a proposal. */
export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const g = await requireRole("CLIENT");
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  const project = await prisma.project.findUnique({ where: { id }, select: { clientId: true, status: true } });
  if (!project || project.clientId !== g.user.id) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (project.status === "HIRED") return NextResponse.json({ error: "A freelancer has been hired; the status can no longer be changed here." }, { status: 409 });
  const status = parsed.data.status;
  await prisma.$transaction(async tx => {
    await tx.project.update({ where: { id }, data: { status } });
    // Closing a project resolves any pending bids.
    if (status === "CLOSED") await tx.proposal.updateMany({ where: { projectId: id, status: "PENDING" }, data: { status: "REJECTED" } });
  });
  return NextResponse.json({ ok: true, status });
}
