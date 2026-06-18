import { buildIndex } from "../src/core/buildIndex.js";

const index = buildIndex();
process.stdout.write(
  `${JSON.stringify(
    {
      success: true,
      symbolCount: index.symbolCount,
      source: index.source,
    },
    null,
    2,
  )}\n`,
);
