import type { Member } from "./types";
import { diffDays } from "./date";

export type MemberHealth = "active" | "warning" | "expired";

export const WARNING_DAYS = 30;

export function memberHealth(m: Member, today: string): MemberHealth {
  const left = diffDays(today, m.expiresAt);
  if (left < 0) return "expired";
  if (left <= WARNING_DAYS) return "warning";
  return "active";
}

export const HEALTH_LABEL: Record<MemberHealth, string> = {
  active: "有効",
  warning: "期限間近",
  expired: "失効",
};
