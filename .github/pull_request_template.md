## Summary


## Checklist

- [ ] `npm run build` passes.
- [ ] `npm test` passes.
- [ ] `npm pack --dry-run` does not include local SF Symbols data.
- [ ] README or tests are updated if CLI, MCP, or publishing behavior changed.
- [ ] No Apple artwork, plist metadata, generated indexes, or full symbol databases are included.

## MCP Smoke Test

- [ ] `sf-symbol-mcp serve` starts with stdout reserved for MCP protocol messages.
- [ ] `tools/list` includes the expected tools.
