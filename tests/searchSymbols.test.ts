import { describe, expect, it } from "vitest";
import { SymbolRegistry } from "../src/core/registry.js";
import { SymbolServices } from "../src/core/services.js";
import type { SymbolIndex } from "../src/core/types.js";

function makeServices() {
  const index: SymbolIndex = {
    schemaVersion: 1,
    generatedAt: "2026-06-18T00:00:00.000Z",
    source: "manual_export",
    symbolCount: 4,
    records: [
      {
        name: "calendar",
        source: "manual_export",
        keywords: ["date", "schedule"],
      },
      {
        name: "chart.line.uptrend.xyaxis",
        source: "manual_export",
        keywords: ["trend", "income", "analytics"],
      },
      {
        name: "chart.bar.xaxis",
        source: "manual_export",
        keywords: ["chart", "analytics"],
      },
      {
        name: "gearshape.fill",
        source: "manual_export",
        keywords: ["settings"],
      },
    ],
  };
  return new SymbolServices(new SymbolRegistry(index));
}

describe("searchSymbols", () => {
  it("prioritizes exact matches", () => {
    const results = makeServices().searchSymbols("calendar").results;
    expect(results[0].name).toBe("calendar");
  });

  it("finds chart symbols for income trend intent", () => {
    const results = makeServices().searchSymbols("income trend chart").results;
    expect(results.map((result) => result.name)).toContain(
      "chart.line.uptrend.xyaxis",
    );
  });
});
