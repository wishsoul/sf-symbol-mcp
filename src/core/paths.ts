import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const thisFile = fileURLToPath(import.meta.url);
export const projectRoot = path.resolve(path.dirname(thisFile), "../..");

const packageName = "sf-symbol-mcp";
const indexFileName = "sf-symbols-index.json";

function expandHome(input: string, homeDir: string): string {
  if (input === "~") return homeDir;
  if (input.startsWith("~/")) return path.join(homeDir, input.slice(2));
  return input;
}

export function defaultDataDirectory(
  platform = process.platform,
  homeDir = os.homedir(),
): string {
  if (platform === "darwin") {
    return path.join(homeDir, "Library", "Application Support", packageName);
  }
  return path.join(homeDir, ".cache", packageName);
}

export function resolveIndexPath(
  env: NodeJS.ProcessEnv = process.env,
  platform = process.platform,
  homeDir = os.homedir(),
): string {
  const configured = env.SF_SYMBOLS_INDEX_PATH;
  if (configured) return path.resolve(expandHome(configured, homeDir));
  return path.join(defaultDataDirectory(platform, homeDir), indexFileName);
}

export function resolveDataDirectory(
  env: NodeJS.ProcessEnv = process.env,
  platform = process.platform,
  homeDir = os.homedir(),
): string {
  return path.dirname(resolveIndexPath(env, platform, homeDir));
}

export const defaultIndexPath = resolveIndexPath();
