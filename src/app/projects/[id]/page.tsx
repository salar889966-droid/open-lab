import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money } from "@/lib/marketplace";
import { ProposalForm } from "@/components/forms";
import { ArrowLeft } from "lucide-react";
export const dynamic = "force-dynamic";

export default async function ProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  const p = await prisma.project.findUnique({ where: { id }, select: { id: true, title: true, brief: true, skills: true, category: true, status: true, currency: true, budgetMin: true, budgetMax: true, engagementType: true, createdAt: true, clientId: true, _count: { select: { proposals: true } } } });
  // Public only while OPEN; the owning client may always view.
  if (!p || (p.status !== "OPEN" && p.clientId !== user?.id)) notFound();
  const mine = user?.role === "FREELANCER" ? await prisma.proposal.findUnique({ where: { projectId_freelancerId: { projectId: p.id, freelancerId: user.id } }, select: { status: true } }) : null;
  return <main className="mx-auto min-h-screen max-w-4xl px-6 py-10">
    <Link href="/projects" className="text-sm text-slate-400"><ArrowLeft className="mr-2 inline" size={15}/>All projects</Link>
    <article className="mt-8 rounded-2xl border border-white/10 bg-white/[.025] p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-3xl font-semibold">{p.title}</h1><div className="mt-2 text-xs text-slate-500">Posted {new Date(p.createdAt).toLocaleDateString()} · {p.engagementType.toLowerCase()}{p.category ? ` · ${p.category}` : ""} · {p._count.proposals} proposal{p._count.proposals === 1 ? "" : "s"} · {p.status}</div></div><div className="rounded-xl bg-emerald-300/10 px-3 py-2 text-sm text-emerald-200">{p.currency} {money(p.budgetMin)} – {money(p.budgetMax)}</div></div>
      <p className="mt-6 whitespace-pre-line text-sm leading-7 text-slate-300">{p.brief}</p>
      <div className="mt-5 flex flex-wrap gap-2">{p.skills.map(s => <span key={s} className="rounded-full bg-white/[.06] px-3 py-1 text-xs text-slate-300">{s}</span>)}</div>
    </article>
    <section className="mt-6 rounded-2xl border border-white/10 p-7">
      {!user ? <p className="text-sm text-slate-400"><Link href="/login" className="text-blue-200">Log in</Link> or <Link href="/signup" className="text-blue-200">register</Link> as a freelancer to send a proposal.</p>
        : user.id === p.clientId ? <Link href={`/dashboard/projects/${p.id}`} className="text-blue-200">Manage this project and review proposals</Link>
        : user.role !== "FREELANCER" ? <p className="text-sm text-slate-400">Only freelancer accounts can send proposals.</p>
        : mine ? <p className="text-sm text-slate-300">You have already submitted a proposal ({mine.status.toLowerCase()}). <Link href="/proposals" className="text-blue-200">View my proposals</Link></p>
        : <><h2 className="text-lg font-semibold">Send a proposal</h2><ProposalForm projectId={p.id} currency={p.currency}/></>}
    </section>
  </main>;
}
