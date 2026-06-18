import type { Platform, PlatformAvailability } from "./types.js";

const releaseYearToAvailability: Record<string, PlatformAvailability> = {
  "2019": {
    iOS: "13.0",
    iPadOS: "13.0",
    macOS: "11.0",
    watchOS: "6.0",
    tvOS: "13.0",
  },
  "2020": {
    iOS: "14.0",
    iPadOS: "14.0",
    macOS: "11.0",
    watchOS: "7.0",
    tvOS: "14.0",
  },
  "2021": {
    iOS: "15.0",
    iPadOS: "15.0",
    macOS: "12.0",
    watchOS: "8.0",
    tvOS: "15.0",
  },
  "2022": {
    iOS: "16.0",
    iPadOS: "16.0",
    macOS: "13.0",
    watchOS: "9.0",
    tvOS: "16.0",
  },
  "2023": {
    iOS: "17.0",
    iPadOS: "17.0",
    macOS: "14.0",
    watchOS: "10.0",
    tvOS: "17.0",
    visionOS: "1.0",
  },
  "2024": {
    iOS: "18.0",
    iPadOS: "18.0",
    macOS: "15.0",
    watchOS: "11.0",
    tvOS: "18.0",
    visionOS: "2.0",
  },
  "2025": {
    iOS: "26.0",
    iPadOS: "26.0",
    macOS: "26.0",
    watchOS: "26.0",
    tvOS: "26.0",
    visionOS: "26.0",
  },
};

export function availabilityFromSFSymbolsVersion(
  version: string | undefined,
): PlatformAvailability | undefined {
  if (!version) return undefined;
  const year = version.split(".")[0];
  return releaseYearToAvailability[year];
}

export function compareVersions(left: string, right: string): number {
  const leftParts = left.split(".").map((part) => Number.parseInt(part, 10) || 0);
  const rightParts = right.split(".").map((part) => Number.parseInt(part, 10) || 0);
  const length = Math.max(leftParts.length, rightParts.length);

  for (let index = 0; index < length; index += 1) {
    const diff = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
    if (diff !== 0) return diff;
  }

  return 0;
}

export function isAvailable(
  availability: PlatformAvailability | undefined,
  platform?: Platform,
  minOS?: string,
): boolean | undefined {
  if (!platform || !minOS) return undefined;
  const required = availability?.[platform];
  if (!required) return undefined;
  return compareVersions(required, minOS) <= 0;
}
