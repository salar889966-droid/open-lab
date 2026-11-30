"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ProfileValues = {
  displayName: string;
  country: string;
  timezone: string;
  headline: string;
  bio: string;
  skills: string[];
  hourlyRate: string;
  currency: string;
};

export default function ProfileForm({ initial }: { initial: ProfileValues }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...initial, skills: initial.skills.join(", ") });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const field = "mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none focus:border-blue-300";
  function update(name: string, value: string) {
    setForm(current => ({ ...current, [name]: value }));
    setSaved(false);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setSaved(false);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          skills: form.skills.split(",").map(skill => skill.trim()).filter(Boolean),
          hourlyRate: Number(form.hourlyRate)
        })
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save profile.");
      setSaved(true);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save profile.");
    } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-8 space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm">Display name<input className={field} value={form.displayName} onChange={e=>update("displayName",e.target.value)} required minLength={2} maxLength={100}/></label>
      <label className="block text-sm">Country<input className={field} value={form.country} onChange={e=>update("country",e.target.value)} placeholder="e.g. Pakistan"/></label>
      <label className="block text-sm">Timezone<input className={field} value={form.timezone} onChange={e=>update("timezone",e.target.value)} placeholder="e.g. Asia/Karachi"/></label>
      <label className="block text-sm">Hourly rate (USD)<input className={field} type="number" min="1" max="100000" step="0.01" value={form.hourlyRate} onChange={e=>update("hourlyRate",e.target.value)} required/></label>
    </div>
    <label className="block text-sm">Professional headline<input className={field} value={form.headline} onChange={e=>update("headline",e.target.value)} required minLength={5} maxLength={120} placeholder="What do you help clients achieve?"/></label>
    <label className="block text-sm">Skills (comma separated)<input className={field} value={form.skills} onChange={e=>update("skills",e.target.value)} placeholder="React, Python, AI automation"/></label>
    <label className="block text-sm">Professional summary<textarea className={field} rows={6} value={form.bio} onChange={e=>update("bio",e.target.value)} required minLength={30} maxLength={2000} placeholder="Describe your experience, strengths and results."/></label>
    {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
    {saved && <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">Your profile has been saved.</p>}
    <button disabled={busy} className="rounded-full bg-blue-300 px-7 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy ? "Saving…" : "Save profile changes"}</button>
  </form>;
}