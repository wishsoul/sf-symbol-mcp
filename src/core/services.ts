import { isAvailable } from "./availability.js";
import {
  checkUsagePolicy,
  classifyIntent,
  curatedSeeds,
  intentPenalty,
  isOverLiteralOrFlashy,
  reasonForSymbol,
  toneBoost,
  type MatchSource,
} from "./policy.js";
import { SymbolRegistry } from "./registry.js";
import { SymbolSearchIndex } from "./searchIndex.js";
import { usageForSymbol, usageSnippet } from "./usageSnippet.js";
import type { Platform, SearchOptions, ValidationResult } from "./types.js";

export class SymbolServices {
  private readonly searchIndex: SymbolSearchIndex;

  constructor(private readonly registry: SymbolRegistry) {
    this.searchIndex = new SymbolSearchIndex(registry.all());
  }

  health() {
    return {
      ok: this.registry.size > 0,
      indexReady: this.registry.size > 0,
      symbolCount: this.registry.size,
      dataSource: this.registry.source,
      generatedAt: this.registry.index.generatedAt,
      sfSymbolsAppFound: Boolean(this.registry.index.sourceDetails?.appPath),
    };
  }

  searchSymbols(query: string, options: SearchOptions = {}) {
    return {
      query,
      results: this.searchIndex.search(query, options),
    };
  }

  getSymbol(name: string, options: SearchOptions = {}) {
    const record = this.registry.get(name);
    if (!record) {
      return {
        name,
        exists: false,
        reason: "Symbol not found",
        suggestions: this.suggestNames(name, options),
      };
    }

    const available = isAvailable(record.availability, options.platform, options.minOS);
    const warnings = [];
    if (available === false && options.platform && options.minOS) {
      warnings.push(`Symbol is not available on ${options.platform} ${options.minOS}.`);
    }

    return {
      name: record.name,
      exists: true,
      available,
      category: record.category,
      categories: record.categories,
      availability: record.availability,
      sfSymbolsVersion: record.sfSymbolsVersion,
      deprecated: record.deprecated,
      renamedTo: record.renamedTo,
      renderingModes: record.renderingModes,
      variants: record.variants?.filter((variant) => this.registry.has(variant)),
      usage: usageForSymbol(record.name),
      warnings,
    };
  }

  validateSymbols(symbols: string[], options: SearchOptions = {}) {
    const valid: ValidationResult[] = [];
    const invalid: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];

    for (const rawName of symbols) {
      const name = rawName.trim();
      if (!name) continue;
      const record = this.registry.get(name);
      if (!record) {
        invalid.push({
          name,
          valid: false,
          exists: false,
          reason: "Symbol not found",
          suggestions: this.suggestNames(name, options),
        });
        continue;
      }

      const available = isAvailable(record.availability, options.platform, options.minOS);
      const result = {
        name,
        valid: available !== false,
        exists: true,
        available,
        reason:
          available === false && options.platform && options.minOS
            ? `Symbol is not available on ${options.platform} ${options.minOS}`
            : undefined,
      };

      if (available === false) {
        warnings.push(result);
      } else {
        valid.push(result);
      }
    }

    return { valid, invalid, warnings };
  }

  suggestSymbols(input: {
    intent: string;
    product?: string;
    screen?: string;
    tone?: string;
    platform?: Platform;
    minOS?: string;
    limit?: number;
  }) {
    const context = [input.intent, input.product, input.screen, input.tone]
      .filter(Boolean)
      .join(" ");
    const policy = checkUsagePolicy(context);
    const detectedIntent = classifyIntent(context);
    const limit = Math.max(1, Math.min(input.limit ?? 5, 20));
    const raw = this.searchIndex.search(context, {
      platform: input.platform,
      minOS: input.minOS,
      limit: Math.max(limit * 4, 20),
    });

    if (!policy.allowed) {
      return {
        allowed: false,
        recommended: [],
        alternatives: [],
        avoid: raw.slice(0, 5).map((item) => ({
          name: item.name,
          reason: policy.warnings[0],
        })),
        warnings: policy.warnings,
      };
    }

    const candidates = new Map<
      string,
      (typeof raw)[number] & { matchSource: MatchSource; intent: string; seedRank: number }
    >();

    for (const [seedRank, seed] of curatedSeeds[detectedIntent].entries()) {
      const record = this.registry.get(seed);
      if (!record) continue;
      const available = isAvailable(record.availability, input.platform, input.minOS);
      if (available === false) continue;
      candidates.set(seed, {
        name: record.name,
        score: 1.15,
        category: record.category,
        availability: record.availability,
        available,
        reason: "Curated match for the detected product intent.",
        usage: usageForSymbol(record.name),
        matchSource: "curated_intent",
        intent: detectedIntent,
        seedRank,
      });
    }

    for (const item of raw) {
      if (candidates.has(item.name)) continue;
      candidates.set(item.name, {
        ...item,
        matchSource: "search",
        intent: detectedIntent,
        seedRank: Number.POSITIVE_INFINITY,
      });
    }

    const reranked = [...candidates.values()]
      .map((item) => {
        const penalty = isOverLiteralOrFlashy(item.name) ? 0.15 : 0;
        const availabilityPenalty = item.available === false ? 0.35 : 0;
        return {
          ...item,
          score:
            item.score +
            toneBoost(item.name, input.tone) -
            penalty -
            availabilityPenalty -
            intentPenalty(detectedIntent, item.name),
        };
      })
      .sort((left, right) => {
        if (
          left.matchSource === "curated_intent" &&
          right.matchSource === "curated_intent"
        ) {
          return left.seedRank - right.seedRank;
        }
        if (left.matchSource !== right.matchSource) {
          return left.matchSource === "curated_intent" ? -1 : 1;
        }
        return right.score - left.score || left.name.localeCompare(right.name);
      });

    const recommended = reranked
      .filter((item) => item.available !== false && !isOverLiteralOrFlashy(item.name))
      .slice(0, limit)
      .map((item) => ({
        name: item.name,
        reason: reasonForSymbol(item.name, input.intent, input.tone),
        available: item.available,
        usage: item.usage,
        intent: detectedIntent,
        matchSource: item.matchSource,
      }));

    const alternatives = reranked
      .filter((item) => !recommended.some((selected) => selected.name === item.name))
      .slice(0, Math.min(5, limit))
      .map((item) => ({
        name: item.name,
        reason: reasonForSymbol(item.name, input.intent, input.tone),
        intent: detectedIntent,
        matchSource: item.matchSource,
      }));

    const avoid = raw
      .filter((item) => isOverLiteralOrFlashy(item.name) || item.available === false || !policy.allowed)
      .slice(0, 5)
      .map((item) => ({
        name: item.name,
        reason: !policy.allowed
          ? policy.warnings[0]
          : item.available === false
            ? "Not compatible with the requested target platform version."
            : "More literal or flashy than the requested product tone.",
      }));

    return {
      allowed: true,
      intent: detectedIntent,
      recommended,
      alternatives,
      avoid,
      warnings: policy.warnings,
    };
  }

  usageSnippet(input: {
    name: string;
    framework: "SwiftUI" | "UIKit";
    renderingMode?: "monochrome" | "hierarchical" | "palette" | "multicolor";
    foregroundStyle?: string;
  }) {
    return {
      code: usageSnippet(
        input.name,
        input.framework,
        input.renderingMode,
        input.foregroundStyle,
      ),
    };
  }

  private suggestNames(name: string, options: SearchOptions = {}): string[] {
    return this.searchIndex
      .search(name.replace(/[._-]/g, " "), { ...options, limit: 5 })
      .map((result) => result.name);
  }
}
