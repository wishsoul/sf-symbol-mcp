import fs from "node:fs";
import path from "node:path";

const swiftExtensions = new Set([".swift"]);

export type ScanResult = {
  root: string;
  symbols: string[];
  occurrences: Array<{
    file: string;
    line: number;
    symbol: string;
    expression: string;
  }>;
};

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".build" || entry.name === "DerivedData" || entry.name === ".git") {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, files);
    } else if (entry.isFile() && swiftExtensions.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }
  return files;
}

export function scanSwiftSymbols(root: string): ScanResult {
  const resolvedRoot = path.resolve(root);
  const files = fs.statSync(resolvedRoot).isDirectory() ? walk(resolvedRoot) : [resolvedRoot];
  const occurrences: ScanResult["occurrences"] = [];
  const symbols = new Set<string>();
  const patterns = [
    /Image\s*\(\s*systemName:\s*"([^"]+)"/g,
    /UIImage\s*\(\s*systemName:\s*"([^"]+)"/g,
    /Label\s*\([^)]*systemImage:\s*"([^"]+)"/g,
  ];

  for (const file of files) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    for (const [index, line] of lines.entries()) {
      for (const pattern of patterns) {
        pattern.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = pattern.exec(line))) {
          symbols.add(match[1]);
          occurrences.push({
            file,
            line: index + 1,
            symbol: match[1],
            expression: line.trim(),
          });
        }
      }
    }
  }

  return {
    root: resolvedRoot,
    symbols: [...symbols].sort((left, right) => left.localeCompare(right)),
    occurrences,
  };
}
