import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CATEGORIES, money } from "@/lib/marketplace";
import { ArrowLeft, BriefcaseBusiness, Clock3 } from "lucide-react";
export const dynamic = "force-dynamic";

type SP = { q?: string; category?: string; min?: string; max?: string; skills?: string };
const num = (v?: string) => { const n = Number(v); return v && Number.isFinite(n) && n >= 0 ? n : undefined; };

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  const q = sp.q?.trim().slice(0, 100); const min = num(sp.min); const max = num(sp.max);
  const skills = (sp.skills ?? "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 10);
  const and: Prisma.ProjectWhereInput[] = [];
  if (q) and.push({ OR: [{ title: { contains: q, mode: "insensitive" } }, { brief: { contains: q, mode: "insensitive" } }] });
  // budget range overlap: project's max >= wanted min, project's min <= wanted max (unset bounds are treated as open)
  if (min !== undefined) and.push({ OR: [{ budgetMax: { gte: min } }, { budgetMax: null }] });
  if (max !== undefined) and.push({ OR: [{ budgetMin: { lte: max } }, { budgetMin: null }] });
  if (skills.length) and.push({ OR: skills.map(s => ({ skills: { has: s } })) });
  const where: Prisma.ProjectWhereInput = { status: "OPEN", AND: and, ...(sp.category && (CATEGORIES as readonly string[]).includes(sp.category) ? { category: sp.category } : {}) };
  const projects = await prisma.project.findMany({ where, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, title: true, brief: true, skills: true, category: true, currency: true, budgetMin: true, budgetMax: true, engagementType: true, createdAt: true } });
  const input = "rounded-xl border border-white/10 bg-black/20 p-2.5 text-sm";
  return <main className="mx-auto min-h-screen max-w-6xl px-6 py-10">
    <Link href={user ? "/dashboard" : "/"} className="text-sm text-slate-400"><ArrowLeft className="mr-2 inline" size={15}/>{user ? "Dashboard" : "Home"}</Link>
    <div className="mt-8"><div className="text-xs uppercase tracking-[.2em] text-blue-200">Open projects</div><h1 className="mt-3 text-4xl font-semibold">Find projects</h1><p className="mt-2 text-slate-400">Browse open client briefs. {user ? "" : <><Link href="/login" className="text-blue-200">Log in</Link> as a freelancer to send proposals.</>}</p></div>
    <form className="mt-8 grid gap-3 rounded-2xl border border-white/10 bg-white/[.025] p-4 sm:grid-cols-2 lg:grid-cols-6">
      <input name="q" defaultValue={q} placeholder="Search keywords" className={input + " lg:col-span-2"}/>
      <select name="category" defaultValue={sp.category ?? ""} className={input}><option value="">All categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
      <input name="skills" defaultValue={sp.skills} placeholder="Skills: React, SEO" className={input}/>
      <input name="min" type="number" min="0" defaultValue={sp.min} placeholder="Min budget" className={input}/>
      <input name="max" type="number" min="0" defaultValue={sp.max} placeholder="Max budget" className={input}/>
      <div className="flex gap-3 sm:col-span-2 lg:col-span-6"><button className="rounded-full bg-blue-300 px-5 py-2 text-sm font-semibold text-slate-950">Apply filters</button><Link href="/projects" className="px-3 py-2 text-sm text-slate-400">Reset</Link></div>
    </form>
    <div className="mt-8 space-y-4">{projects.length ? projects.map(p => <Link key={p.id} href={`/projects/${p.id}`} className="block rounded-2xl border border-white/10 bg-white/[.025] p-6 hover:border-blue-300/30">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">{p.title}</h2><div className="mt-2 flex items-center gap-2 text-xs text-slate-500"><Clock3 size={13}/>{new Date(p.createdAt).toLocaleDateString()} · {p.engagementType.toLowerCase()}{p.category ? ` · ${p.category}` : ""}</div></div><div className="rounded-xl bg-emerald-300/10 px-3 py-2 text-sm text-emerald-200">{p.currency} {money(p.budgetMin)} – {money(p.budgetMax)}</div></div>
      <p className="mt-4 line-clamp-3 text-sm leading-7 text-slate-400">{p.brief}</p>
      <div className="mt-4 flex flex-wrap gap-2">{p.skills.map(s => <span key={s} className="rounded-full bg-white/[.06] px-3 py-1 text-xs text-slate-300">{s}</span>)}</div></Link>)
      : <div className="rounded-2xl border border-dashed border-white/15 p-12 text-center"><BriefcaseBusiness className="mx-auto text-slate-500" size={28}/><h2 className="mt-4 text-lg font-semibold">No matching open projects</h2><p className="mt-2 text-sm text-slate-500">Try different filters.</p></div>}</div>
  </main>;
}
