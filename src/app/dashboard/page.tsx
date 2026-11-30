import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const projects = user.role === "CLIENT" || user.role === "ADMIN"
    ? await prisma.project.findMany({ where: user.role === "ADMIN" ? {} : { clientId: user.id }, orderBy: { createdAt: "desc" }, take: 20 })
    : [];
  return <main className="mx-auto min-h-screen max-w-5xl px-6 py-12">
    <header className="flex flex-wrap items-center justify-between gap-4"><Link href="/" className="text-sm text-slate-400">← Job Station</Link><form action="/api/auth/logout" method="post"><button className="rounded-full border border-white/15 px-4 py-2 text-sm">Log out</button></form></header>
    <div className="mt-10 rounded-3xl border border-white/10 bg-[#101727] p-7"><p className="text-xs uppercase tracking-widest text-blue-300">{user.role} workspace</p><h1 className="mt-3 text-3xl font-semibold">Welcome, {user.displayName || user.legalName}</h1><p className="mt-2 text-slate-400">{user.email} · {user.membership} plan</p></div>
    {user.role === "CLIENT" || user.role === "ADMIN" ? <section className="mt-8"><div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-semibold">Your submitted projects</h2><Link href="/projects/new" className="rounded-full bg-blue-300 px-5 py-2.5 text-sm font-semibold text-slate-950">+ New project</Link></div>
      {projects.length ? <div className="mt-5 space-y-3">{projects.map(p=><article key={p.id} className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{p.title}</h3><span className="text-xs text-emerald-300">{p.status}</span></div><p className="mt-2 line-clamp-2 text-sm text-slate-400">{p.brief}</p><p className="mt-3 text-xs text-slate-500">{p.currency} · {p.budgetMin?.toString() ?? "—"} to {p.budgetMax?.toString() ?? "—"} · {new Date(p.createdAt).toLocaleString()}</p></article>)}</div> : <div className="mt-5 rounded-2xl border border-dashed border-white/15 p-8 text-center text-slate-400">No projects submitted yet. Create your first project to test the client journey.</div>}
    </section> : <section className="mt-8 rounded-2xl border border-white/10 p-6"><h2 className="text-xl font-semibold">Freelancer profile</h2><p className="mt-2 text-slate-400">{user.freelancerProfile?.headline || "Add a professional headline to help clients understand what you do."}</p><p className="mt-4 text-sm text-slate-300">Skills: {user.freelancerProfile?.skills?.join(", ") || "Not added yet"}</p><p className="mt-2 text-sm text-slate-300">Hourly rate: {user.freelancerProfile?.hourlyRate?.toString() || "Not specified"} {user.freelancerProfile?.currency || "USD"}</p><p className="mt-4 text-xs text-slate-500">Your account and profile have been saved. Profile editing and public discovery are the next development step.</p></section>}
  </main>;
}