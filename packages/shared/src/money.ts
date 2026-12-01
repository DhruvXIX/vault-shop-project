export const ZAR_CURRENCY = "ZAR" as const;
export const MIN_COMMISSION_CENTS = 500; // R5
export const DEFAULT_COMMISSION_BPS = 1000; // 10%

export type CommissionInput = {
  subtotalCents: number;
  commissionBps: number;
  minCommissionCents: number;
};

export function assertIntegerCents(value: number, label: string): asserts value is number {
  if (!Number.isInteger(value)) {
    throw new Error(`${label} must be an integer cents value, got ${value}`);
  }
}

export function commissionFor({
  subtotalCents,
  commissionBps,
  minCommissionCents,
}: CommissionInput): number {
  assertIntegerCents(subtotalCents, "subtotalCents");
  assertIntegerCents(commissionBps, "commissionBps");
  assertIntegerCents(minCommissionCents, "minCommissionCents");
  if (subtotalCents < 0) throw new Error("subtotalCents cannot be negative");
  if (subtotalCents === 0) return 0;
  if (commissionBps < 0) throw new Error("commissionBps cannot be negative");
  if (minCommissionCents < 0) throw new Error("minCommissionCents cannot be negative");

  const raw = Math.round((subtotalCents * commissionBps) / 10_000);
  const clampedMin = Math.max(raw, minCommissionCents);
  return Math.min(clampedMin, subtotalCents);
}

export type FeeAllocationLine = {
  key: string;
  subtotalCents: number;
};

export type FeeAllocation = Record<string, number>;

/**
 * Allocate a total fee across lines pro-rata by subtotal using largest-remainder.
 * Guarantees the allocated amounts sum exactly to totalFeeCents.
 */
export function allocateFee(totalFeeCents: number, lines: FeeAllocationLine[]): FeeAllocation {
  assertIntegerCents(totalFeeCents, "totalFeeCents");
  if (totalFeeCents < 0) throw new Error("totalFeeCents cannot be negative");
  if (lines.length === 0) return {};

  const totalSubtotal = lines.reduce((sum, line) => {
    assertIntegerCents(line.subtotalCents, `subtotalCents:${line.key}`);
    if (line.subtotalCents < 0) throw new Error(`subtotalCents:${line.key} cannot be negative`);
    return sum + line.subtotalCents;
  }, 0);

  if (totalSubtotal === 0) {
    const base = Math.floor(totalFeeCents / lines.length);
    let remainder = totalFeeCents - base * lines.length;
    const result: FeeAllocation = {};
    for (const line of lines) {
      result[line.key] = base + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;
    }
    return result;
  }

  const exact = lines.map((line) => {
    const share = (totalFeeCents * line.subtotalCents) / totalSubtotal;
    const floor = Math.floor(share);
    return { key: line.key, floor, frac: share - floor };
  });

  let allocated = exact.reduce((sum, item) => sum + item.floor, 0);
  let remainder = totalFeeCents - allocated;
  exact.sort((a, b) => b.frac - a.frac || a.key.localeCompare(b.key));
  for (const item of exact) {
    if (remainder <= 0) break;
    item.floor += 1;
    remainder -= 1;
    allocated += 1;
  }

  const result: FeeAllocation = {};
  for (const item of exact) result[item.key] = item.floor;
  return result;
}

export function formatZar(cents: number): string {
  assertIntegerCents(cents, "cents");
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: ZAR_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function toCents(rand: number): number {
  return Math.round(rand * 100);
}
