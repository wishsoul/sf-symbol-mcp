import { inspectEnvironment } from "../src/core/buildIndex.js";

process.stdout.write(`${JSON.stringify(inspectEnvironment(), null, 2)}\n`);
