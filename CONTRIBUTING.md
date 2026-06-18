# Contributing

Thanks for helping improve sf-symbol-mcp.

## Development

```bash
npm install
npm run build
npm test
```

Useful local checks:

```bash
node dist/cli.js inspect
node dist/cli.js build-index
node dist/cli.js search "income trend chart" --platform iOS --min-os 17.0
```

## Pull Requests

Before opening a PR:

- Run `npm run build`.
- Run `npm test`.
- Run `npm pack --dry-run` and confirm no local SF Symbols data is included.
- Update README or tests when changing CLI, MCP tool behavior, or publishing behavior.

## Data and Legal Boundaries

Do not commit or publish Apple SF Symbols artwork, official plist metadata, generated indexes, or full symbol databases. This project should only read those resources from a user's local machine.

Manual symbol-name files may be used locally with `--names-file`, but they should not be added to the repository.
