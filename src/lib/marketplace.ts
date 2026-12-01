export const CATEGORIES = [
  "Web Development", "Mobile Development", "Design & Creative", "Writing & Translation",
  "Marketing & SEO", "Data & AI", "Admin & Support", "Other"
] as const;

export const PROJECT_STATUSES_CLIENT_CAN_SET = ["DRAFT", "OPEN", "CLOSED"] as const;

export function money(v: { toString(): string } | null | undefined) {
  return v == null ? "—" : Number(v.toString()).toLocaleString("en-US");
}
