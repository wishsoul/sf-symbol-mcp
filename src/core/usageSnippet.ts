import type { Usage } from "./types.js";

export function usageForSymbol(name: string): Usage {
  return {
    swiftUI: `Image(systemName: "${name}")`,
    uiKit: `UIImage(systemName: "${name}")`,
  };
}

export function usageSnippet(
  name: string,
  framework: "SwiftUI" | "UIKit",
  renderingMode?: "monochrome" | "hierarchical" | "palette" | "multicolor",
  foregroundStyle?: string,
): string {
  if (framework === "UIKit") {
    return `let image = UIImage(systemName: "${name}")`;
  }

  const lines = [`Image(systemName: "${name}")`];
  if (renderingMode) {
    lines.push(`    .symbolRenderingMode(.${renderingMode})`);
  }
  if (foregroundStyle) {
    lines.push(`    .foregroundStyle(${foregroundStyle})`);
  }
  return lines.join("\n");
}
