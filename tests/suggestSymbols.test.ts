import { describe, expect, it } from "vitest";
import { SymbolRegistry } from "../src/core/registry.js";
import { SymbolServices } from "../src/core/services.js";
import type { SymbolIndex, SymbolRecord } from "../src/core/types.js";

function record(name: string, keywords: string[] = []): SymbolRecord {
  return {
    name,
    source: "manual_export",
    keywords,
    availability: { iOS: "13.0" },
  };
}

function makeServices() {
  const records = [
    record("chart.line.uptrend.xyaxis", ["income", "trend", "analytics"]),
    record("chart.bar.xaxis", ["chart", "analytics"]),
    record("chart.bar.xaxis.ascending", ["chart", "progress"]),
    record("chart.dots.scatter", ["chart", "data"]),
    record("dollarsign.circle.fill", ["income", "money"]),
    record("timer", ["work", "clock"]),
    record("clock", ["time"]),
    record("play.circle", ["start"]),
    record("stop.circle", ["stop"]),
    record("briefcase", ["work"]),
    record("box.truck.badge.clock", ["clock"]),
    record("sparkles", ["goal", "wishlist"]),
    record("target", ["goal", "progress"]),
    record("hourglass", ["time"]),
    record("checkmark.circle", ["done"]),
    record("apple.logo", ["logo"]),
  ];
  const index: SymbolIndex = {
    schemaVersion: 1,
    generatedAt: "2026-06-18T00:00:00.000Z",
    source: "manual_export",
    symbolCount: records.length,
    records,
  };
  return new SymbolServices(new SymbolRegistry(index));
}

describe("suggestSymbols", () => {
  it("uses curated chart symbols for premium income trend cards", () => {
    const result = makeServices().suggestSymbols({
      intent: "premium income trend card",
      tone: "premium calm not financial trading",
      platform: "iOS",
      minOS: "17.0",
      limit: 3,
    });

    expect(result.intent).toBe("income_trend");
    expect(result.recommended.map((item) => item.name)).toContain(
      "chart.line.uptrend.xyaxis",
    );
    expect(result.recommended.map((item) => item.name)).not.toContain(
      "dollarsign.circle.fill",
    );
    expect(result.recommended[0].matchSource).toBe("curated_intent");
  });

  it("keeps work timer recommendations ahead of clock-related false positives", () => {
    const result = makeServices().suggestSymbols({
      intent: "live work clock in and clock out controls",
      tone: "calm native iOS",
      platform: "iOS",
      minOS: "17.0",
      limit: 4,
    });

    expect(result.intent).toBe("work_timer");
    expect(result.recommended.map((item) => item.name)).toEqual([
      "timer",
      "clock",
      "play.circle",
      "stop.circle",
    ]);
  });

  it("rejects App Store icon and logo usage without recommendations", () => {
    const result = makeServices().suggestSymbols({
      intent: "App Store icon logo for my app",
      platform: "iOS",
      minOS: "17.0",
      limit: 3,
    });

    expect(result.allowed).toBe(false);
    expect(result.recommended).toEqual([]);
    expect(result.warnings[0]).toContain("not as app icons");
  });

  it("uses goal-oriented symbols for wishlist work-time conversion", () => {
    const result = makeServices().suggestSymbols({
      intent: "wishlist goal work time conversion",
      tone: "calm aspirational not shopping app",
      platform: "iOS",
      minOS: "17.0",
      limit: 3,
    });

    expect(result.intent).toBe("wishlist_goal");
    expect(result.recommended.map((item) => item.name)).toEqual([
      "sparkles",
      "target",
      "hourglass",
    ]);
  });
});
