import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ArrowLeft } from "lucide-react";
export const dynamic = "force-dynamic";

/** A client may only view freelancers who sent a proposal to one of their projects. Email and legal name are never shown. */
export default async function FreelancerProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "CLIENT" && user.role !== "ADMIN") redirect("/dashboard");
  if (user.role === "CLIENT") {
    const linked = await prisma.proposal.findFirst({ where: { freelancerId: id, project: { clientId: user.id } }, select: { id: true } });
    if (!linked) notFound();
  }
  const f = await prisma.user.findFirst({ where: { id, role: "FREELANCER" }, select: { displayName: true, legalName: true, country: true, timezone: true, freelancerProfile: true } });
  if (!f) notFound();
  const p = f.freelancerProfile;
  return <main className="mx-auto min-h-screen max-w-3xl px-6 py-10">
    <Link href="/dashboard" className="text-sm text-slate-400"><ArrowLeft className="mr-2 inline" size={15}/>Dashboard</Link>
    <article className="mt-8 rounded-2xl border border-white/10 bg-white/[.025] p-7">
      <h1 className="text-3xl font-semibold">{f.displayName || f.legalName.split(" ")[0]}</h1>
      <p className="mt-1 text-slate-400">{p?.headline || "No headline yet"}</p>
      <p className="mt-2 text-xs text-slate-500">{[f.country, f.timezone].filter(Boolean).join(" · ")}{p?.hourlyRate ? ` · ${p.currency} ${p.hourlyRate.toString()}/hr` : ""}</p>
      <p className="mt-6 whitespace-pre-line text-sm leading-7 text-slate-300">{p?.bio || "This freelancer has not written a bio yet."}</p>
      <div className="mt-5 flex flex-wrap gap-2">{(p?.skills ?? []).map(s => <span key={s} className="rounded-full bg-blue-300/10 px-3 py-1 text-xs text-blue-100">{s}</span>)}</div>
    </article>
  </main>;
}
