import CheckoutClient from "./CheckoutClient";

export default async function MembershipCheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; interval?: string }> }) {
  const params = await searchParams;
  const plan = params.plan === "PREMIUM" ? "PREMIUM" : "PRO";
  const interval = params.interval === "monthly" ? "monthly" : "annual";
  return <CheckoutClient plan={plan} interval={interval}/>;
}
