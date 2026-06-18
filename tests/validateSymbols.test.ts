import { describe, expect, it } from "vitest";
import { SymbolRegistry } from "../src/core/registry.js";
import { SymbolServices } from "../src/core/services.js";
import type { SymbolIndex } from "../src/core/types.js";

describe("validateSymbols", () => {
  it("splits valid and invalid symbols", () => {
    const index: SymbolIndex = {
      schemaVersion: 1,
      generatedAt: "2026-06-18T00:00:00.000Z",
      source: "manual_export",
      symbolCount: 1,
      records: [{ name: "gearshape.fill", source: "manual_export" }],
    };
    const services = new SymbolServices(new SymbolRegistry(index));

    const result = services.validateSymbols(["gearshape.fill", "fake.symbol.name"]);

    expect(result.valid).toHaveLength(1);
    expect(result.valid[0].name).toBe("gearshape.fill");
    expect(result.invalid).toHaveLength(1);
    expect(result.invalid[0].name).toBe("fake.symbol.name");
  });
});
