import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money } from "@/lib/marketplace";
import { ProposalActions, ProjectStatusControl } from "@/components/forms";
import { ArrowLeft } from "lucide-react";
export const dynamic = "force-dynamic";

export default async function ManageProject({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "CLIENT") redirect("/dashboard");
  const p = await prisma.project.findUnique({ where: { id }, include: { proposals: { orderBy: { createdAt: "desc" }, include: { freelancer: { select: { id: true, displayName: true, legalName: true, freelancerProfile: { select: { headline: true, skills: true, hourlyRate: true } } } } } } } });
  if (!p || p.clientId !== user.id) notFound(); // ownership enforced server-side
  return <main className="mx-auto min-h-screen max-w-4xl px-6 py-10">
    <Link href="/dashboard" className="text-sm text-slate-400"><ArrowLeft className="mr-2 inline" size={15}/>Dashboard</Link>
    <div className="mt-8 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-semibold">{p.title}</h1><p className="mt-2 text-sm text-slate-400">Status: <b data-testid="project-status">{p.status}</b> · {p.currency} {money(p.budgetMin)} – {money(p.budgetMax)} · <Link href={`/projects/${p.id}`} className="text-blue-200">public page</Link></p></div><ProjectStatusControl id={p.id} status={p.status}/></div>
    <h2 className="mt-10 text-xl font-semibold">Proposals ({p.proposals.length})</h2>
    <div className="mt-4 space-y-4">{p.proposals.length ? p.proposals.map(x => { const name = x.freelancer.displayName || x.freelancer.legalName; return <article key={x.id} className="rounded-2xl border border-white/10 bg-white/[.025] p-6">
      <div className="flex flex-wrap justify-between gap-3"><div><Link href={`/freelancers/${x.freelancer.id}`} className="text-lg font-semibold hover:text-blue-200">{name}</Link><p className="text-xs text-slate-500">{x.freelancer.freelancerProfile?.headline || "No headline"}</p></div><span className="h-fit rounded-full bg-blue-300/10 px-3 py-1 text-xs text-blue-100">{x.status}</span></div>
      <p className="mt-3 text-sm text-slate-400">{x.currency} {money(x.price)} · delivers in {x.deliveryDays} day{x.deliveryDays === 1 ? "" : "s"}</p>
      <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-300">{x.coverLetter}</p>
      {x.status === "PENDING" && p.status === "OPEN" && <ProposalActions id={x.id} actions={["accept", "reject"]}/>}
    </article>; }) : <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">No proposals yet.</div>}</div>
  </main>;
}
