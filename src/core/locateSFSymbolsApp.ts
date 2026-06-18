import fs from "node:fs";
import path from "node:path";

export function locateSFSymbolsApp(): string | null {
  const candidates = [
    process.env.SF_SYMBOLS_APP_PATH,
    "/Applications/SF Symbols.app",
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
      return resolved;
    }
  }

  return null;
}
