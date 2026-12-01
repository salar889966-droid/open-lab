"use client";

import Script from "next/script";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";

declare global {
  interface Window {
    CheckoutWebComponents?: (options: Record<string, unknown>) => Promise<any>;
  }
}

export default function CheckoutClient({ plan, interval }: { plan: "PRO" | "PREMIUM"; interval: "monthly" | "annual" }) {
  const [scriptReady, setScriptReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!scriptReady || !session || !window.CheckoutWebComponents) return;
    let mounted = true;
    (async () => {
      try {
        const checkout = await window.CheckoutWebComponents!({
          publicKey: session.publicKey,
          environment: session.environment,
          baseUrlPrefix: session.baseUrlPrefix,
          locale: "en-US",
          paymentSession: session.paymentSession,
          onPaymentCompleted: () => {
            if (mounted) setNotice("Payment submitted. We are waiting for Checkout.com to confirm capture before activating your membership.");
          },
          onError: (_component: unknown, err: unknown) => {
            if (mounted) setError(err instanceof Error ? err.message : "Checkout reported a payment error.");
          }
        });
        if (!mounted) return;
        const flow = checkout.create("flow");
        flow.mount("#job-station-checkout-flow");
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Could not initialize Checkout.com Flow.");
      }
    })();
    return () => { mounted = false; };
  }, [scriptReady, session, retry]);

  async function startCheckout() {
    setLoading(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/billing/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, interval })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (response.status === 401 ? "Please log in as a freelancer before purchasing a membership." : "Could not start checkout."));
      setSession(data);
      setRetry(value => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
    } finally { setLoading(false); }
  }

  const price = plan === "PRO"
    ? (interval === "annual" ? "$79.75 billed yearly" : "$19.99 billed monthly")
    : (interval === "annual" ? "$174.99 billed yearly" : "$41.99 billed monthly");

  return <main className="min-h-screen bg-[#f7f9fc] px-5 py-10 text-slate-900">
    <Script src="https://checkout-web-components.checkout.com/index.js" strategy="afterInteractive" onLoad={() => setScriptReady(true)} onError={() => setError("Checkout.com payment component could not load. Please try again.")}/>
    <div className="mx-auto max-w-2xl">
      <Link href="/membership" className="text-sm text-slate-500"><ArrowLeft className="mr-2 inline" size={15}/>Back to membership plans</Link>
      <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-xs font-bold uppercase tracking-[.2em] text-blue-600">Secure checkout · Sandbox</div>
        <h1 className="mt-3 text-3xl font-bold">Activate {plan === "PRO" ? "Pro" : "Premium"}</h1>
        <p className="mt-2 text-slate-600">{price} · USD</p>
        <div className="mt-6 flex gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600"><ShieldCheck className="shrink-0 text-emerald-600"/>Your card details are handled by Checkout.com Flow. Job Station does not store raw card numbers.</div>
        {!session ? <button onClick={startCheckout} disabled={loading} className="mt-7 w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50">{loading ? "Preparing secure checkout…" : "Continue to secure payment"}</button> : <div className="mt-7"><div id="job-station-checkout-flow" className="min-h-32"/></div>}
        {error && <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}{error.includes("log in") && <div className="mt-2"><Link href="/login" className="font-semibold underline">Log in</Link> or <Link href="/signup?role=freelancer" className="font-semibold underline">create a freelancer account</Link>.</div>}</div>}
        {notice && <div role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
        <p className="mt-6 text-xs leading-5 text-slate-500">Membership activates only after a verified payment_captured webhook. This sandbox integration does not yet enable automatic renewals; recurring-payment approval and tokenized merchant-initiated transactions must be enabled for the Checkout.com account first.</p>
      </section>
    </div>
  </main>;
}
