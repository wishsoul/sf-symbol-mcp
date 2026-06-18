import fs from "node:fs";
import path from "node:path";
import type { DiscoveredFiles, KnownMetadataFile } from "./types.js";

const knownNames = new Set<KnownMetadataFile>([
  "name_availability.plist",
  "symbol_categories.plist",
  "layerset_availability.plist",
  "symbol_search.plist",
  "categories.plist",
]);

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, files);
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

export function discoverResourceFiles(appPath: string): DiscoveredFiles {
  const resourcePath = path.join(appPath, "Contents", "Resources");
  if (!fs.existsSync(resourcePath)) {
    return {
      appPath,
      resourcePath,
      known: {},
      plistFiles: [],
      jsonFiles: [],
    };
  }

  const allFiles = walk(resourcePath);
  const plistFiles = allFiles.filter((file) => file.endsWith(".plist"));
  const jsonFiles = allFiles.filter((file) => file.endsWith(".json"));
  const known: DiscoveredFiles["known"] = {};

  for (const file of plistFiles) {
    const baseName = path.basename(file) as KnownMetadataFile;
    if (knownNames.has(baseName)) {
      known[baseName] = file;
    }
  }

  return {
    appPath,
    resourcePath,
    known,
    plistFiles,
    jsonFiles,
  };
}
