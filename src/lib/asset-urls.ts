const TIFFINHUB_ASSET_ORIGIN = "https://tiffin-trails-and-togetherness.lovable.app";
const LOVABLE_ASSET_PATH = "/__l5e/assets-v1/";

export function resolveAppAssetUrl(url: string): string {
  if (!url.startsWith(LOVABLE_ASSET_PATH)) return url;
  return `${TIFFINHUB_ASSET_ORIGIN}${url}`;
}