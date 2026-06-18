#!/usr/bin/env node
import { Command } from "commander";
import { buildIndex, inspectEnvironment } from "./core/buildIndex.js";
import { defaultIndexPath } from "./core/paths.js";
import { scanSwiftSymbols } from "./core/projectScan.js";
import { loadRegistry } from "./core/registry.js";
import { SymbolServices } from "./core/services.js";
import { serveMcp } from "./server.js";

function printJson(value: unknown) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function services(rebuild = false) {
  return new SymbolServices(loadRegistry({ rebuild }));
}

const program = new Command();

program
  .name("sf-symbol-mcp")
  .description("Local SF Symbols registry MCP server and CLI.")
  .version("0.1.0");

program
  .command("inspect")
  .description("Inspect the local SF Symbols app and generated index.")
  .action(() => {
    printJson(inspectEnvironment());
  });

program
  .command("build-index")
  .description("Build the local SF Symbols JSON index.")
  .option("--names-file <path>", "Fallback symbol names file.")
  .option("--output <path>", "Output index path. Defaults to SF_SYMBOLS_INDEX_PATH or the user cache directory.")
  .action((options: { namesFile?: string; output?: string }) => {
    const output = options.output ?? defaultIndexPath;
    const index = buildIndex({ namesFile: options.namesFile, outputPath: output });
    printJson({
      success: true,
      symbolCount: index.symbolCount,
      output,
      source: index.source,
    });
  });

program
  .command("search")
  .description("Search symbols locally.")
  .argument("<query>", "Search query.")
  .option("--platform <platform>", "Target platform.")
  .option("--min-os <version>", "Minimum OS version.")
  .option("--limit <count>", "Result limit.", Number.parseInt)
  .action(
    (
      query: string,
      options: { platform?: string; minOs?: string; limit?: number },
    ) => {
      printJson(
        services().searchSymbols(query, {
          platform: options.platform as never,
          minOS: options.minOs,
          limit: options.limit,
        }),
      );
    },
  );

program
  .command("get")
  .description("Get one exact SF Symbol.")
  .argument("<name>", "Symbol name.")
  .option("--platform <platform>", "Target platform.")
  .option("--min-os <version>", "Minimum OS version.")
  .action((name: string, options: { platform?: string; minOs?: string }) => {
    printJson(
      services().getSymbol(name, {
        platform: options.platform as never,
        minOS: options.minOs,
      }),
    );
  });

program
  .command("suggest")
  .description("Suggest symbols for a product intent.")
  .requiredOption("--intent <intent>", "Product or UI intent.")
  .option("--product <product>", "Product name.")
  .option("--screen <screen>", "Screen or placement.")
  .option("--tone <tone>", "Product tone.")
  .option("--platform <platform>", "Target platform.")
  .option("--min-os <version>", "Minimum OS version.")
  .option("--limit <count>", "Result limit.", Number.parseInt)
  .action(
    (options: {
      intent: string;
      product?: string;
      screen?: string;
      tone?: string;
      platform?: string;
      minOs?: string;
      limit?: number;
    }) => {
      printJson(
        services().suggestSymbols({
          intent: options.intent,
          product: options.product,
          screen: options.screen,
          tone: options.tone,
          platform: options.platform as never,
          minOS: options.minOs,
          limit: options.limit,
        }),
      );
    },
  );

program
  .command("validate")
  .description("Validate one or more symbol names.")
  .argument("<symbols...>", "Symbol names.")
  .option("--platform <platform>", "Target platform.")
  .option("--min-os <version>", "Minimum OS version.")
  .action((symbols: string[], options: { platform?: string; minOs?: string }) => {
    printJson(
      services().validateSymbols(symbols, {
        platform: options.platform as never,
        minOS: options.minOs,
      }),
    );
  });

program
  .command("scan")
  .description("Scan Swift files and list SF Symbols usages.")
  .argument("<path>", "Swift file or project directory.")
  .action((root: string) => {
    printJson(scanSwiftSymbols(root));
  });

program
  .command("validate-project")
  .description("Scan Swift files and validate SF Symbols usages.")
  .argument("<path>", "Swift file or project directory.")
  .option("--platform <platform>", "Target platform.")
  .option("--min-os <version>", "Minimum OS version.")
  .action((root: string, options: { platform?: string; minOs?: string }) => {
    const scan = scanSwiftSymbols(root);
    printJson({
      scan,
      validation: services().validateSymbols(scan.symbols, {
        platform: options.platform as never,
        minOS: options.minOs,
      }),
    });
  });

program
  .command("serve")
  .description("Start the MCP stdio server.")
  .action(async () => {
    await serveMcp();
  });

program.parseAsync(process.argv).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});
