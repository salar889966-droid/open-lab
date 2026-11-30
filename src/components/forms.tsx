"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

async function call(url: string, method: string, body: unknown) {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Request failed.");
}

export function ProposalForm({ projectId, currency }: { projectId: string; currency: string }) {
  const router = useRouter();
  const [f, setF] = useState({ coverLetter: "", price: "", deliveryDays: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const field = "mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3";
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      await call("/api/proposals", "POST", { projectId, coverLetter: f.coverLetter, price: Number(f.price), deliveryDays: Number(f.deliveryDays) });
      router.push("/proposals");
    } catch (x) { setErr(x instanceof Error ? x.message : "Failed."); setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-4 space-y-4">
    <label className="block text-sm">Proposal description<textarea required minLength={30} maxLength={5000} rows={6} value={f.coverLetter} onChange={e => setF({ ...f, coverLetter: e.target.value })} className={field} placeholder="How you will deliver this project and why you are a fit."/></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm">Your price ({currency})<input required type="number" min="1" step="any" value={f.price} onChange={e => setF({ ...f, price: e.target.value })} className={field}/></label>
      <label className="block text-sm">Estimated delivery (days)<input required type="number" min="1" max="730" step="1" value={f.deliveryDays} onChange={e => setF({ ...f, deliveryDays: e.target.value })} className={field}/></label>
    </div>
    {err && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{err}</p>}
    <button disabled={busy} className="rounded-full bg-blue-300 px-6 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy ? "Submitting…" : "Submit proposal"}</button>
  </form>;
}

export function ProposalActions({ id, actions }: { id: string; actions: ("accept" | "reject" | "withdraw")[] }) {
  const router = useRouter(); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function go(action: string) {
    setBusy(true); setErr("");
    try { await call(`/api/proposals/${id}`, "PATCH", { action }); router.refresh(); }
    catch (x) { setErr(x instanceof Error ? x.message : "Failed."); } finally { setBusy(false); }
  }
  const style: Record<string, string> = { accept: "bg-emerald-300 text-slate-950", reject: "border border-white/15 text-slate-300", withdraw: "border border-white/15 text-slate-300" };
  return <div className="mt-4 flex flex-wrap items-center gap-3">
    {actions.map(a => <button key={a} disabled={busy} onClick={() => go(a)} className={`rounded-full px-5 py-2 text-sm font-semibold capitalize disabled:opacity-50 ${style[a]}`}>{a}</button>)}
    {err && <span role="alert" className="text-sm text-red-300">{err}</span>}
  </div>;
}

export function ProjectStatusControl({ id, status }: { id: string; status: string }) {
  const router = useRouter(); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function set(s: string) {
    setBusy(true); setErr("");
    try { await call(`/api/projects/${id}`, "PATCH", { status: s }); router.refresh(); }
    catch (x) { setErr(x instanceof Error ? x.message : "Failed."); } finally { setBusy(false); }
  }
  if (status === "HIRED") return <span className="text-sm text-slate-400">Freelancer hired</span>;
  return <div className="flex flex-wrap items-center gap-2">
    {(["DRAFT", "OPEN", "CLOSED"] as const).filter(s => s !== status).map(s => <button key={s} disabled={busy} onClick={() => set(s)} className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-slate-300 disabled:opacity-50">{s === "OPEN" ? "Reopen / publish" : s === "CLOSED" ? "Close project" : "Move to draft"}</button>)}
    {err && <span role="alert" className="text-sm text-red-300">{err}</span>}
  </div>;
}
