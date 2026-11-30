import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ArrowLeft, UserRound } from "lucide-react";
import ProfileForm from "./profile-form";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "FREELANCER") redirect("/dashboard");
  const profile = user.freelancerProfile;
  return <main className="mx-auto min-h-screen max-w-4xl px-6 py-10">
    <Link href="/dashboard" className="text-sm text-slate-400"><ArrowLeft className="mr-2 inline" size={15}/>Dashboard</Link>
    <div className="mt-8 rounded-3xl border border-white/10 bg-[#101727] p-8">
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-blue-300/15 text-2xl font-semibold text-blue-200"><UserRound/></div>
        <div><div className="text-xs uppercase tracking-[.2em] text-blue-200">Freelancer profile</div><h1 className="mt-1 text-3xl font-semibold">Edit your professional profile</h1><p className="mt-1 text-sm text-slate-400">Keep your skills, rate and experience current for client discovery.</p></div>
      </div>
      <ProfileForm initial={{
        displayName: user.displayName || user.legalName,
        country: user.country || "",
        timezone: user.timezone || "",
        headline: profile?.headline || "",
        bio: profile?.bio || "",
        skills: profile?.skills || [],
        hourlyRate: profile?.hourlyRate?.toString() || "",
        currency: profile?.currency || "USD"
      }}/>
    </div>
  </main>;
}