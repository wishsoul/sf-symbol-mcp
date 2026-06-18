import MiniSearch from "minisearch";
import { isAvailable } from "./availability.js";
import { usageForSymbol } from "./usageSnippet.js";
import type { SearchOptions, SearchResult, SymbolRecord } from "./types.js";

type SearchDocument = {
  id: string;
  name: string;
  tokens: string;
  category: string;
  keywords: string;
};

const semanticExpansions: Record<string, string[]> = {
  income: ["chart", "trend", "banknote", "dollarsign", "creditcard"],
  revenue: ["chart", "trend", "banknote", "dollarsign"],
  trend: ["chart", "line", "uptrend", "analytics"],
  analytics: ["chart", "line", "bar", "gauge"],
  schedule: ["calendar", "clock", "date"],
  work: ["briefcase", "calendar", "clock"],
  health: ["heart", "waveform", "figure", "medical"],
  reading: ["book", "text", "quote"],
  learn: ["book", "graduationcap", "student"],
  settings: ["gear", "slider", "switch"],
  profile: ["person", "avatar", "account"],
};

function tokenizeName(name: string): string {
  return name.replace(/[._-]/g, " ");
}

function expandQuery(query: string): string {
  const extras = new Set<string>();
  for (const token of query.toLowerCase().split(/[^a-z0-9]+/)) {
    for (const expansion of semanticExpansions[token] ?? []) {
      extras.add(expansion);
    }
  }
  return `${query} ${[...extras].join(" ")}`.trim();
}

export class SymbolSearchIndex {
  private readonly records: SymbolRecord[];
  private readonly byName: Map<string, SymbolRecord>;
  private readonly miniSearch: MiniSearch<SearchDocument>;

  constructor(records: SymbolRecord[]) {
    this.records = records;
    this.byName = new Map(records.map((record) => [record.name, record]));
    this.miniSearch = new MiniSearch<SearchDocument>({
      fields: ["name", "tokens", "category", "keywords"],
      storeFields: ["name"],
      searchOptions: {
        boost: {
          name: 4,
          tokens: 3,
          keywords: 2,
          category: 1,
        },
        fuzzy: 0.2,
        prefix: true,
      },
    });
    this.miniSearch.addAll(
      records.map((record) => ({
        id: record.name,
        name: record.name,
        tokens: tokenizeName(record.name),
        category: record.categories?.join(" ") ?? "",
        keywords: record.keywords?.join(" ") ?? "",
      })),
    );
  }

  search(query: string, options: SearchOptions = {}): SearchResult[] {
    const limit = Math.max(1, Math.min(options.limit ?? 10, 50));
    const normalized = query.trim();
    if (!normalized) return [];

    const results = new Map<string, SearchResult>();
    const exact = this.byName.get(normalized);
    if (exact) {
      results.set(exact.name, toSearchResult(exact, 1, options, "Exact symbol name match."));
    }

    const expanded = expandQuery(normalized);
    for (const result of this.miniSearch.search(expanded, { combineWith: "OR" })) {
      const record = this.byName.get(String(result.id));
      if (!record) continue;
      const lexicalScore = Math.min(0.75, 0.2 + result.score / 60);
      const baseScore = rerankScore(record, normalized, lexicalScore);
      const current = results.get(record.name);
      if (!current || current.score < baseScore) {
        results.set(record.name, toSearchResult(record, baseScore, options));
      }
    }

    return [...results.values()]
      .map((result) => applyAvailabilityPenalty(result))
      .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))
      .slice(0, limit);
  }
}

function rerankScore(record: SymbolRecord, query: string, score: number): number {
  const haystack = [
    record.name,
    record.category,
    record.categories?.join(" "),
    record.keywords?.join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const tokens = new Set(query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  let adjusted = score;

  for (const token of tokens) {
    if (record.name.includes(token)) adjusted += 0.04;
    if (record.keywords?.includes(token)) adjusted += 0.05;
    if (record.categories?.includes(token)) adjusted += 0.04;
  }

  if (["chart", "trend", "income", "revenue", "analytics"].some((token) => tokens.has(token))) {
    if (/(^|\.)chart\.|chart|uptrend|linegraph|bar\.xaxis/.test(record.name) || haystack.includes("chart")) {
      adjusted += 0.35;
    }
    if (record.name.includes("arrow") || record.category === "arrows") {
      adjusted -= 0.3;
    }
    if (/(banknote|dollarsign|creditcard)/.test(record.name)) {
      adjusted += 0.08;
    }
  }

  if (["calendar", "schedule", "date", "work"].some((token) => tokens.has(token))) {
    if (/(calendar|clock|briefcase)/.test(record.name) || haystack.includes("date")) {
      adjusted += 0.25;
    }
  }

  return Number(Math.max(0, Math.min(0.99, adjusted)).toFixed(4));
}

function toSearchResult(
  record: SymbolRecord,
  score: number,
  options: SearchOptions,
  reason?: string,
): SearchResult {
  const available = isAvailable(record.availability, options.platform, options.minOS);
  return {
    name: record.name,
    score: Number(score.toFixed(4)),
    category: record.category,
    availability: record.availability,
    available,
    reason,
    usage: usageForSymbol(record.name),
  };
}

function applyAvailabilityPenalty(result: SearchResult): SearchResult {
  if (result.available === false) {
    return {
      ...result,
      score: Number(Math.max(0, result.score - 0.25).toFixed(4)),
    };
  }
  return result;
}
