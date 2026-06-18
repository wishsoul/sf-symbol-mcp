import fs from "node:fs";
import { buildIndex } from "./buildIndex.js";
import { defaultIndexPath } from "./paths.js";
import type { SymbolIndex, SymbolRecord } from "./types.js";

export class SymbolRegistry {
  readonly index: SymbolIndex;
  private readonly byName: Map<string, SymbolRecord>;

  constructor(index: SymbolIndex) {
    this.index = index;
    this.byName = new Map(index.records.map((record) => [record.name, record]));
  }

  get size(): number {
    return this.index.records.length;
  }

  get source() {
    return this.index.source;
  }

  get(name: string): SymbolRecord | undefined {
    return this.byName.get(name);
  }

  has(name: string): boolean {
    return this.byName.has(name);
  }

  all(): SymbolRecord[] {
    return this.index.records;
  }
}

let cachedRegistry: SymbolRegistry | null = null;

export function loadRegistry(options: { rebuild?: boolean } = {}): SymbolRegistry {
  if (cachedRegistry && !options.rebuild) return cachedRegistry;

  if (!fs.existsSync(defaultIndexPath) || options.rebuild) {
    buildIndex({ outputPath: defaultIndexPath });
  }

  const parsed = JSON.parse(fs.readFileSync(defaultIndexPath, "utf8")) as SymbolIndex;
  cachedRegistry = new SymbolRegistry(parsed);
  return cachedRegistry;
}
