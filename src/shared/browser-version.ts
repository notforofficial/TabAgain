import type { BrowserKind } from "./types";

export interface BrowserBrandVersion {
  brand: string;
  version: string;
}

export interface HighEntropyBrowserVersionData {
  fullVersionList?: BrowserBrandVersion[];
  uaFullVersion?: string;
}

export function browserKindFromUserAgent(userAgent: string): BrowserKind {
  return /Edg\/([\d.]+)/.test(userAgent) ? "edge" : "chrome";
}

export function resolveBrowserVersion(
  kind: BrowserKind,
  highEntropyData: HighEntropyBrowserVersionData | undefined,
  userAgent: string
): string | undefined {
  const expectedBrand = kind === "edge" ? "Microsoft Edge" : "Google Chrome";
  const brandedVersion = highEntropyData?.fullVersionList
    ?.find((entry) => entry.brand === expectedBrand)?.version;

  if (isBrowserVersion(brandedVersion)) return brandedVersion;
  if (isBrowserVersion(highEntropyData?.uaFullVersion)) return highEntropyData.uaFullVersion;

  const token = kind === "edge" ? "Edg" : "Chrome";
  const fallbackVersion = new RegExp(`${token}\\/([\\d.]+)`).exec(userAgent)?.[1];
  return isBrowserVersion(fallbackVersion) ? fallbackVersion : undefined;
}

function isBrowserVersion(value: unknown): value is string {
  return typeof value === "string" && /^\d+(?:\.\d+)+$/.test(value);
}
