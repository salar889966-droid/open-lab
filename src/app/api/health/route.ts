import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
export async function GET() {
  let database = "not_configured";
  if (process.env.DATABASE_URL) {
    try { await prisma.$queryRaw`SELECT 1`; database = "connected"; }
    catch { database = "unavailable"; }
  }
  return NextResponse.json({
    ok: database === "connected",
    service: "job-station",
    brand: "OpenLab",
    stage: "beta",
    database,
    authenticationConfigured: Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32)
  }, { status: database === "connected" ? 200 : 503 });
}