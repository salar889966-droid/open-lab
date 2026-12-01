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
  const status = parsed.data.status;

  // The conditional update is the concurrency guard: proposal acceptance can
  // move OPEN -> HIRED, and this update cannot overwrite that terminal state.
  const result = await prisma.$transaction(async tx => {
    const changed = await tx.project.updateMany({
      where: { id, clientId: g.user.id, status: { in: ["DRAFT", "OPEN", "CLOSED"] } },
      data: { status }
    });
    if (changed.count !== 1) return false;

    // Closing a project resolves pending bids in the same transaction.
    if (status === "CLOSED") {
      await tx.proposal.updateMany({
        where: { projectId: id, status: "PENDING" },
        data: { status: "REJECTED" }
      });
    }
    return true;
  });

  if (!result) {
    const project = await prisma.project.findUnique({ where: { id }, select: { clientId: true, status: true } });
    if (!project || project.clientId !== g.user.id)
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json({ error: "This project has already been hired or its status changed. Refresh and try again." }, { status: 409 });
  }

  return NextResponse.json({ ok: true, status });
}
