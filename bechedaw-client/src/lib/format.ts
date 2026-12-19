export function formatTaka(amount: number | undefined | null): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return `৳${value.toLocaleString("en-BD")}`;
}

export function formatCondition(condition?: string): string {
  if (!condition) return "";
  if (condition === "like-new") return "Like new";
  return condition.charAt(0).toUpperCase() + condition.slice(1);
}

export function formatDate(value?: string | Date): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function initials(name?: string): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "B";
  return trimmed.charAt(0).toUpperCase();
}
