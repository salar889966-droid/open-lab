import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money } from "@/lib/marketplace";
import { ProposalActions } from "@/components/forms";
import { ArrowLeft } from "lucide-react";
export const dynamic = "force-dynamic";

export default async function MyProposals() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "FREELANCER") redirect("/dashboard");
  const proposals = await prisma.proposal.findMany({ where: { freelancerId: user.id }, orderBy: { createdAt: "desc" }, include: { project: { select: { id: true, title: true, status: true } } } });
  return <main className="mx-auto min-h-screen max-w-4xl px-6 py-10">
    <Link href="/dashboard" className="text-sm text-slate-400"><ArrowLeft className="mr-2 inline" size={15}/>Dashboard</Link>
    <h1 className="mt-8 text-4xl font-semibold">My proposals</h1>
    <div className="mt-8 space-y-4">{proposals.length ? proposals.map(p => <article key={p.id} className="rounded-2xl border border-white/10 bg-white/[.025] p-6">
      <div className="flex flex-wrap justify-between gap-3"><Link href={`/projects/${p.project.id}`} className="text-lg font-semibold hover:text-blue-200">{p.project.title}</Link><span className="rounded-full bg-blue-300/10 px-3 py-1 text-xs text-blue-100" data-testid="status">{p.status}</span></div>
      <p className="mt-2 text-sm text-slate-400">{p.currency} {money(p.price)} · {p.deliveryDays} day{p.deliveryDays === 1 ? "" : "s"} · sent {new Date(p.createdAt).toLocaleDateString()}</p>
      <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-300">{p.coverLetter}</p>
      {p.status === "PENDING" && <ProposalActions id={p.id} actions={["withdraw"]}/>}
    </article>) : <div className="rounded-2xl border border-dashed border-white/15 p-12 text-center text-sm text-slate-400">No proposals yet. <Link href="/projects" className="text-blue-200">Browse open projects</Link>.</div>}</div>
  </main>;
}
