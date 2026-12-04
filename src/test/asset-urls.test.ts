import { describe, expect, it } from "vitest";
import { resolveAppAssetUrl } from "@/lib/asset-urls";

describe("resolveAppAssetUrl", () => {
  it("uses the published asset host for Lovable-managed food images", () => {
    expect(resolveAppAssetUrl("/__l5e/assets-v1/example-id/tiffin-thali.jpg")).toBe(
      "https://tiffin-trails-and-togetherness.lovable.app/__l5e/assets-v1/example-id/tiffin-thali.jpg",
    );
  });

  it("preserves already absolute or deployment-local image URLs", () => {
    expect(resolveAppAssetUrl("https://images.example.com/dish.jpg")).toBe(
      "https://images.example.com/dish.jpg",
    );
    expect(resolveAppAssetUrl("/images/dish.jpg")).toBe("/images/dish.jpg");
  });
});