import { describe, expect, it } from "vitest";
import { deliveryFeeForSubtotal, subscriptionMealCount } from "@/lib/tiffinhub-logic";

describe("TiffinHub delivery and subscription rules", () => {
  it("charges ₹30 below ₹300 and waives delivery at ₹300", () => {
    expect(deliveryFeeForSubtotal(299.99)).toBe(30);
    expect(deliveryFeeForSubtotal(300)).toBe(0);
  });

  it("keeps weekly at 6 meals, monthly at 26, and doubles both meal slots", () => {
    expect(subscriptionMealCount("weekly", "lunch")).toBe(6);
    expect(subscriptionMealCount("weekly", "both")).toBe(12);
    expect(subscriptionMealCount("monthly", "dinner")).toBe(26);
    expect(subscriptionMealCount("monthly", "both")).toBe(52);
  });
});