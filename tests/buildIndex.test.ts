import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildIndex } from "../src/core/buildIndex.js";

describe("buildIndex", () => {
  it("builds a degraded index from a symbol names file", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sf-symbol-mcp-"));
    const namesFile = path.join(dir, "names.txt");
    const outputPath = path.join(dir, "index.json");
    fs.writeFileSync(namesFile, "calendar\ngearshape.fill\nchart.bar.xaxis\n");

    const index = buildIndex({ namesFile, outputPath });

    expect(index.source).toBe("manual_export");
    expect(index.symbolCount).toBe(3);
    expect(index.records.map((record) => record.name)).toContain("calendar");
    expect(fs.existsSync(outputPath)).toBe(true);
  });

  it("fails clearly when no SF Symbols app or names file is available", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sf-symbol-mcp-"));
    const outputPath = path.join(dir, "index.json");

    expect(() => buildIndex({ outputPath, appPath: null })).toThrow(
      "No SF Symbols data found",
    );
    expect(fs.existsSync(outputPath)).toBe(false);
  });
});
