import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";

const schema = z.object({ action: z.enum(["accept", "reject", "withdraw"]) });

/**
 * accept/reject: client who owns the project only.
 * withdraw: freelancer who owns the proposal only.
 * Not-yours is answered with 404 so ids cannot be probed.
 */
export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const g = await requireRole("CLIENT", "FREELANCER");
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  const { action } = parsed.data;
  const clientAction = action === "accept" || action === "reject";
  if (clientAction && g.user.role !== "CLIENT") return NextResponse.json({ error: "Only the project's client can accept or reject proposals." }, { status: 403 });
  if (!clientAction && g.user.role !== "FREELANCER") return NextResponse.json({ error: "Only the freelancer can withdraw a proposal." }, { status: 403 });

  const proposal = await prisma.proposal.findUnique({ where: { id }, select: { id: true, status: true, freelancerId: true, projectId: true, project: { select: { clientId: true, status: true } } } });
  const owns = proposal && (clientAction ? proposal.project.clientId === g.user.id : proposal.freelancerId === g.user.id);
  if (!proposal || !owns) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  if (proposal.status !== "PENDING") return NextResponse.json({ error: `This proposal is already ${proposal.status.toLowerCase()}.` }, { status: 409 });

  if (action === "accept") {
    if (proposal.project.status !== "OPEN") return NextResponse.json({ error: "Only open projects can hire a freelancer." }, { status: 409 });
    // Atomic: guard on current states so concurrent accepts cannot both win.
    const ok = await prisma.$transaction(async tx => {
      const claimed = await tx.project.updateMany({ where: { id: proposal.projectId, status: "OPEN" }, data: { status: "HIRED" } });
      if (claimed.count !== 1) return false;
      const acc = await tx.proposal.updateMany({ where: { id, status: "PENDING" }, data: { status: "ACCEPTED" } });
      if (acc.count !== 1) throw new Error("conflict");
      await tx.proposal.updateMany({ where: { projectId: proposal.projectId, status: "PENDING", id: { not: id } }, data: { status: "REJECTED" } });
      return true;
    }).catch(() => false);
    if (!ok) return NextResponse.json({ error: "This proposal could not be accepted; refresh and try again." }, { status: 409 });
    return NextResponse.json({ ok: true, status: "ACCEPTED" });
  }
  const status = action === "reject" ? "REJECTED" : "WITHDRAWN";
  const r = await prisma.proposal.updateMany({ where: { id, status: "PENDING" }, data: { status } });
  if (r.count !== 1) return NextResponse.json({ error: "Proposal changed; refresh and try again." }, { status: 409 });
  return NextResponse.json({ ok: true, status });
}
