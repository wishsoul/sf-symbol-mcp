import { execFileSync } from "node:child_process";

export function parsePlist(filePath: string): unknown {
  try {
    const output = execFileSync("plutil", ["-convert", "json", "-o", "-", filePath], {
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 64,
    });
    return JSON.parse(output);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to parse plist at ${filePath}: ${message}`);
  }
}
