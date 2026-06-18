import fs from "node:fs";
import path from "node:path";
import { defaultIndexPath, resolveDataDirectory } from "./paths.js";
import { locateSFSymbolsApp } from "./locateSFSymbolsApp.js";
import { discoverResourceFiles } from "./discoverResourceFiles.js";
import { parsePlist } from "./parsePlist.js";
import { availabilityFromSFSymbolsVersion } from "./availability.js";
import type {
  DataSource,
  DiscoveredFiles,
  SymbolIndex,
  SymbolRecord,
  SymbolRenderingMode,
} from "./types.js";

type BuildIndexOptions = {
  outputPath?: string;
  namesFile?: string;
  appPath?: string | null;
};

type NameAvailabilityPlist = {
  symbols?: Record<string, string>;
};

type StringListMap = Record<string, string[]>;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const strings = value.filter((item): item is string => typeof item === "string");
  return strings.length > 0 ? strings : undefined;
}

function parseStringListMap(value: unknown): StringListMap {
  if (!isObject(value)) return {};
  const output: StringListMap = {};
  for (const [name, list] of Object.entries(value)) {
    const parsed = asStringArray(list);
    if (parsed) output[name] = parsed;
  }
  return output;
}

function parseNameAvailability(value: unknown): Record<string, string> {
  if (!isObject(value)) return {};
  const symbols = value.symbols;
  if (!isObject(symbols)) return {};

  const output: Record<string, string> = {};
  for (const [name, version] of Object.entries(symbols)) {
    if (typeof version === "string") {
      output[name] = version;
    }
  }
  return output;
}

function renderingModesFromCategories(categories: string[] | undefined): SymbolRenderingMode[] {
  const modes = new Set<SymbolRenderingMode>(["monochrome", "hierarchical", "palette"]);
  if (categories?.includes("multicolor")) {
    modes.add("multicolor");
  }
  return [...modes];
}

function normalizeRecord(
  name: string,
  source: DataSource,
  version?: string,
  categories?: string[],
  keywords?: string[],
): SymbolRecord {
  const cleanCategories = categories?.filter((item) => item !== "variable" && item !== "multicolor");
  return {
    name,
    category: cleanCategories?.[0],
    categories: cleanCategories,
    keywords,
    availability: availabilityFromSFSymbolsVersion(version),
    sfSymbolsVersion: version,
    renderingModes: renderingModesFromCategories(categories),
    variants: inferVariants(name),
    source,
  };
}

function inferVariants(name: string): string[] | undefined {
  const variants = new Set<string>();
  const suffixes = [".fill", ".circle", ".square", ".slash"];

  for (const suffix of suffixes) {
    if (name.endsWith(suffix)) {
      variants.add(name.slice(0, -suffix.length));
    } else {
      variants.add(`${name}${suffix}`);
    }
  }

  variants.delete(name);
  return variants.size > 0 ? [...variants] : undefined;
}

function buildFromDiscovered(discovered: DiscoveredFiles): SymbolIndex | null {
  const nameFile = discovered.known["name_availability.plist"];
  if (!nameFile) return null;

  const availability = parseNameAvailability(parsePlist(nameFile) as NameAvailabilityPlist);
  const symbolCategories = discovered.known["symbol_categories.plist"]
    ? parseStringListMap(parsePlist(discovered.known["symbol_categories.plist"]))
    : {};
  const symbolSearch = discovered.known["symbol_search.plist"]
    ? parseStringListMap(parsePlist(discovered.known["symbol_search.plist"]))
    : {};

  const names = Object.keys(availability).sort((left, right) => left.localeCompare(right));
  const records = names.map((name) =>
    normalizeRecord(
      name,
      "local_sf_symbols_app",
      availability[name],
      symbolCategories[name],
      symbolSearch[name],
    ),
  );

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    source: "local_sf_symbols_app",
    sourceDetails: {
      appPath: discovered.appPath,
      resourcePath: discovered.resourcePath,
      foundFiles: Object.values(discovered.known).map((file) => path.basename(file)),
    },
    symbolCount: records.length,
    records,
  };
}

function buildFromNamesFile(namesFile: string): SymbolIndex | null {
  if (!fs.existsSync(namesFile)) return null;
  const names = fs
    .readFileSync(namesFile, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right));

  if (names.length === 0) return null;

  const records = names.map((name) => normalizeRecord(name, "manual_export"));
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    source: "manual_export",
    sourceDetails: {
      fallbackFile: namesFile,
    },
    symbolCount: records.length,
    records,
  };
}

export function buildIndex(options: BuildIndexOptions = {}): SymbolIndex {
  const outputPath = options.outputPath ?? defaultIndexPath;
  const appPath = options.appPath === undefined ? locateSFSymbolsApp() : options.appPath;
  const discovered = appPath ? discoverResourceFiles(appPath) : null;

  const index =
    (options.namesFile ? buildFromNamesFile(options.namesFile) : null) ??
    (discovered ? buildFromDiscovered(discovered) : null);

  if (!index) {
    throw new Error(
      "No SF Symbols data found. Install SF Symbols.app, set SF_SYMBOLS_APP_PATH, or provide --names-file.",
    );
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(index, null, 2)}\n`);
  return index;
}

export function inspectEnvironment() {
  const appPath = locateSFSymbolsApp();
  const discovered = appPath ? discoverResourceFiles(appPath) : null;
  const indexReady = fs.existsSync(defaultIndexPath);

  let symbolCount = 0;
  if (indexReady) {
    try {
      const parsed = JSON.parse(fs.readFileSync(defaultIndexPath, "utf8")) as SymbolIndex;
      symbolCount = parsed.symbolCount;
    } catch {
      symbolCount = 0;
    }
  }

  return {
    sfSymbolsAppFound: Boolean(appPath),
    appPath,
    resourcePath: discovered?.resourcePath ?? null,
    foundFiles: discovered
      ? Object.values(discovered.known).map((file) => path.basename(file))
      : [],
    candidatePlistFiles: discovered?.plistFiles.map((file) => path.basename(file)) ?? [],
    dataDirectory: resolveDataDirectory(),
    indexPath: defaultIndexPath,
    indexReady,
    symbolCount,
  };
}
