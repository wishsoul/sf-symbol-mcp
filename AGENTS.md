# SF Symbols Rules

When choosing icons for Apple platform UI:

1. Do not invent SF Symbol names.
2. Always call the `sf-symbols` MCP server before using `Image(systemName:)` or `UIImage(systemName:)`.
3. Use `search_symbols` when looking for an icon by meaning.
4. Use `get_symbol` before committing a specific symbol name.
5. Use `validate_symbols` after editing Swift files that contain SF Symbols.
6. Prefer subtle, native, semantic symbols over overly literal symbols.
7. Do not use SF Symbols for App Store icons, launcher icons, logos, brand marks, or trademark-like usage.
8. If a symbol is unavailable on the target OS version, choose an older compatible symbol or ask whether to raise the deployment target.
