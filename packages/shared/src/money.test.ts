import { describe, expect, it } from "vitest";
import { allocateFee, commissionFor, formatZar } from "./money";

describe("commissionFor", () => {
  it("applies 10% on normal amounts", () => {
    expect(commissionFor({ subtotalCents: 45_000, commissionBps: 1000, minCommissionCents: 500 })).toBe(4_500);
    expect(commissionFor({ subtotalCents: 25_000, commissionBps: 1000, minCommissionCents: 500 })).toBe(2_500);
  });

  it("enforces minimum commission on small orders", () => {
    expect(commissionFor({ subtotalCents: 1_500, commissionBps: 1000, minCommissionCents: 500 })).toBe(500);
    expect(commissionFor({ subtotalCents: 5_000, commissionBps: 1000, minCommissionCents: 500 })).toBe(500);
  });

  it("never exceeds subtotal", () => {
    expect(commissionFor({ subtotalCents: 99, commissionBps: 1000, minCommissionCents: 500 })).toBe(99);
    expect(commissionFor({ subtotalCents: 100, commissionBps: 1000, minCommissionCents: 500 })).toBe(100);
  });

  it("handles edge cents and zero", () => {
    expect(commissionFor({ subtotalCents: 0, commissionBps: 1000, minCommissionCents: 500 })).toBe(0);
    expect(commissionFor({ subtotalCents: 499_999, commissionBps: 1000, minCommissionCents: 500 })).toBe(50_000);
  });
});

describe("allocateFee", () => {
  it("allocates pro-rata and sums exactly", () => {
    const result = allocateFee(2_450, [
      { key: "a", subtotalCents: 45_000 },
      { key: "b", subtotalCents: 25_000 },
    ]);
    expect(result.a! + result.b!).toBe(2_450);
    expect(result.a).toBe(1575);
    expect(result.b).toBe(875);
  });

  it("handles uneven cents with largest remainder", () => {
    const result = allocateFee(100, [
      { key: "a", subtotalCents: 1 },
      { key: "b", subtotalCents: 1 },
      { key: "c", subtotalCents: 1 },
    ]);
    expect(Object.values(result).reduce((s, n) => s + n, 0)).toBe(100);
    expect(Object.values(result).sort()).toEqual([33, 33, 34]);
  });

  it("returns empty for no lines", () => {
    expect(allocateFee(100, [])).toEqual({});
  });
});

describe("formatZar", () => {
  it("formats ZAR amounts", () => {
    expect(formatZar(123_456)).toMatch(/R/);
    expect(formatZar(123_456)).toMatch(/1.?234[,.]56/);
  });
});
