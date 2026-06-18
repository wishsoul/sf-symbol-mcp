import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  defaultDataDirectory,
  resolveDataDirectory,
  resolveIndexPath,
} from "../src/core/paths.js";

describe("paths", () => {
  it("uses Application Support on macOS", () => {
    expect(defaultDataDirectory("darwin", "/Users/example")).toBe(
      path.join(
        "/Users/example",
        "Library",
        "Application Support",
        "sf-symbol-mcp",
      ),
    );
  });

  it("uses .cache on non-macOS platforms", () => {
    expect(defaultDataDirectory("linux", "/home/example")).toBe(
      path.join("/home/example", ".cache", "sf-symbol-mcp"),
    );
  });

  it("lets SF_SYMBOLS_INDEX_PATH override the default index path", () => {
    expect(
      resolveIndexPath(
        { SF_SYMBOLS_INDEX_PATH: "~/indexes/sf-symbols.json" },
        "darwin",
        "/Users/example",
      ),
    ).toBe(path.join("/Users/example", "indexes", "sf-symbols.json"));
  });

  it("derives the data directory from the configured index path", () => {
    expect(
      resolveDataDirectory(
        { SF_SYMBOLS_INDEX_PATH: "/tmp/custom/index.json" },
        "linux",
        "/home/example",
      ),
    ).toBe("/tmp/custom");
  });
});
