import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function validSignature(raw: Buffer, received: string | null, key: string) {
  if (!received) return false;
  const expected = createHmac("sha256", key).update(raw).digest("hex");
  const a = Buffer.from(received.trim().toLowerCase(), "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const signatureKey = process.env.CHECKOUT_WEBHOOK_SIGNATURE_KEY;
  if (!signatureKey) return NextResponse.json({ error: "Webhook signature verification is not configured." }, { status: 503 });

  const raw = Buffer.from(await request.arrayBuffer());
  if (!validSignature(raw, request.headers.get("cko-signature"), signatureKey)) {
    return NextResponse.json({ error: "Invalid Checkout.com webhook signature." }, { status: 401 });
  }
  const authorizationKey = process.env.CHECKOUT_WEBHOOK_AUTHORIZATION_KEY;
  if (authorizationKey && request.headers.get("authorization") !== authorizationKey) {
    return NextResponse.json({ error: "Invalid webhook authorization." }, { status: 401 });
  }

  let event: any;
  try { event = JSON.parse(raw.toString("utf8")); }
  catch { return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 }); }

  // Only captured funds activate a membership; approvals alone are not settlement.
  if (event.type !== "payment_captured") return NextResponse.json({ received: true });

  const data = event.data || {};
  const reference = data.reference;
  const paymentId = data.id;
  const eventId = event.id;
  if (!reference || !paymentId || !eventId) return NextResponse.json({ error: "Missing payment reference or event identifiers." }, { status: 400 });

  const subscription = await prisma.subscription.findUnique({ where: { id: reference } });
  if (!subscription) return NextResponse.json({ error: "Subscription reference not found." }, { status: 404 });
  if (subscription.status === "ACTIVE" && subscription.checkoutPaymentId === paymentId) return NextResponse.json({ received: true });

  if (Number(data.amount) !== subscription.amount || String(data.currency).toUpperCase() !== subscription.currency) {
    return NextResponse.json({ error: "Captured amount or currency does not match the pending subscription." }, { status: 400 });
  }

  const start = new Date();
  const end = new Date(start);
  if (subscription.interval === "annual") end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);

  try {
    await prisma.$transaction(async tx => {
      await tx.subscription.update({
        where: { id: subscription.id },
        data: {
          status: "ACTIVE",
          checkoutPaymentId: paymentId,
          checkoutEventId: eventId,
          currentPeriodStart: start,
          currentPeriodEnd: end
        }
      });
      await tx.user.update({ where: { id: subscription.userId }, data: { membership: subscription.plan } });
    });
  } catch (error) {
    // Checkout.com may retry a delivery; unique event/payment identifiers make processing idempotent.
    const current = await prisma.subscription.findUnique({ where: { id: reference } });
    if (current?.checkoutPaymentId === paymentId || current?.checkoutEventId === eventId) return NextResponse.json({ received: true });
    console.error("Could not activate Job Station subscription", error);
    return NextResponse.json({ error: "Could not process captured payment." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
