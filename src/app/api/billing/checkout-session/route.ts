import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireRole } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const PLANS = {
  PRO: { monthly: 1999, annual: 7975 },
  PREMIUM: { monthly: 4199, annual: 17499 }
} as const;

export async function POST(request: NextRequest) {
  const guard = await requireRole("FREELANCER");
  if (guard.error) return guard.error;

  const secretKey = process.env.CHECKOUT_SECRET_KEY;
  const publicKey = process.env.NEXT_PUBLIC_CHECKOUT_PUBLIC_KEY;
  const baseUrl = process.env.CHECKOUT_API_BASE_URL;
  const prefix = process.env.NEXT_PUBLIC_CHECKOUT_BASE_URL_PREFIX;
  const environment = process.env.NEXT_PUBLIC_CHECKOUT_ENVIRONMENT || "sandbox";
  if (!secretKey || !publicKey || !baseUrl || !prefix) {
    return NextResponse.json({ error: "Checkout.com sandbox is not configured yet. Add the Checkout.com environment variables to Job Station." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const plan = body?.plan;
  const interval = body?.interval;
  if ((plan !== "PRO" && plan !== "PREMIUM") || (interval !== "monthly" && interval !== "annual")) {
    return NextResponse.json({ error: "Choose a valid paid membership and billing interval." }, { status: 400 });
  }

  const amount = PLANS[plan][interval];
  const subscription = await prisma.subscription.create({
    data: { userId: guard.user.id, plan, interval, amount, currency: "USD", status: "PENDING" }
  });
  const origin = request.nextUrl.origin;
  const payload = {
    amount,
    currency: "USD",
    reference: subscription.id,
    description: `Job Station ${plan} membership - ${interval}`,
    customer: { email: guard.user.email, name: guard.user.displayName || guard.user.legalName },
    success_url: `${origin}/membership/checkout/result?status=succeeded`,
    failure_url: `${origin}/membership/checkout/result?status=failed`
  };

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/payment-sessions`, {
      method: "POST",
      headers: {
        Authorization: secretKey,
        "Content-Type": "application/json",
        "Cko-Idempotency-Key": randomUUID()
      },
      body: JSON.stringify(payload),
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.id || !data.payment_session_token) {
      await prisma.subscription.update({ where: { id: subscription.id }, data: { status: "FAILED" } });
      console.error("Checkout.com payment session failed", response.status, data);
      return NextResponse.json({ error: "Checkout.com could not create a payment session. Check your sandbox API credentials and account permissions." }, { status: 502 });
    }
    await prisma.subscription.update({ where: { id: subscription.id }, data: { checkoutSessionId: data.id } });
    return NextResponse.json({
      subscriptionId: subscription.id,
      paymentSession: data,
      publicKey,
      environment,
      baseUrlPrefix: prefix
    });
  } catch (error) {
    await prisma.subscription.update({ where: { id: subscription.id }, data: { status: "FAILED" } });
    console.error("Checkout.com session request failed", error);
    return NextResponse.json({ error: "Could not connect to Checkout.com. Please try again." }, { status: 502 });
  }
}
