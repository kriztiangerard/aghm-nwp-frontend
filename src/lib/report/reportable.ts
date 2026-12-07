/**
 * Which plans may reach the final report.
 *
 * A complete plan always may. An incomplete plan may only when it has all the required hardware and what is
 * unmet is a gateway feature (for example IDS/IPS or VPN). The engine records a gateway requirement as unmet
 * while still listing a gateway only in that case. A plan missing hardware would export a short total.
 */
// Engine unmet entries are { category, vendor, reason } (contracts.js, Plan), but the callers type every field
// as optional, so this accepts that; an entry without a category is not a gateway feature.
export interface ReportableSource {
  complete: boolean;
  unmet: ReadonlyArray<{ category?: string; reason?: string }>;
  items: ReadonlyArray<{ category: string }>;
}

const REQUIRED_HARDWARE = ["gateway", "switch", "access_point"];

export const UNMET_PLAN_TITLE = "This plan does not meet every requirement";
export const UNMET_PLAN_ADVICE =
  "The hardware and total below do not satisfy the following. Confirm it with the vendor or a network professional before buying.";

export function canReport(plan: ReportableSource): boolean {
  if (plan.complete) return true;

  return (
    plan.unmet.length > 0 &&
    plan.unmet.every((entry) => entry.category === "gateway") &&
    REQUIRED_HARDWARE.every((category) => plan.items.some((item) => item.category === category))
  );
}

export function unmetReasons(plan: ReportableSource): string[] {
  if (plan.complete) return [];
  const reasons = plan.unmet
    .map((entry) => entry.reason)
    .filter((reason): reason is string => typeof reason === "string" && reason.length > 0);
  return [...new Set(reasons)];
}
