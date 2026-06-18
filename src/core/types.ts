export type Platform =
  | "iOS"
  | "iPadOS"
  | "macOS"
  | "watchOS"
  | "tvOS"
  | "visionOS";

export type DataSource =
  | "local_sf_symbols_app"
  | "manual_export"
  | "third_party";

export type SymbolRenderingMode =
  | "monochrome"
  | "hierarchical"
  | "palette"
  | "multicolor";

export type PlatformAvailability = Partial<Record<Platform, string>>;

export type Usage = {
  swiftUI: string;
  uiKit: string;
};

export type SymbolRecord = {
  name: string;
  category?: string;
  categories?: string[];
  keywords?: string[];
  aliases?: string[];
  availability?: PlatformAvailability;
  sfSymbolsVersion?: string;
  deprecated?: boolean;
  renamedTo?: string;
  restricted?: boolean;
  renderingModes?: SymbolRenderingMode[];
  variants?: string[];
  source: DataSource;
};

export type SymbolIndex = {
  schemaVersion: 1;
  generatedAt: string;
  source: DataSource;
  sourceDetails?: {
    appPath?: string;
    resourcePath?: string;
    foundFiles?: string[];
    fallbackFile?: string;
  };
  symbolCount: number;
  records: SymbolRecord[];
};

export type DiscoveredFiles = {
  appPath: string;
  resourcePath: string;
  known: Partial<Record<KnownMetadataFile, string>>;
  plistFiles: string[];
  jsonFiles: string[];
};

export type KnownMetadataFile =
  | "name_availability.plist"
  | "symbol_categories.plist"
  | "layerset_availability.plist"
  | "symbol_search.plist"
  | "categories.plist";

export type SearchOptions = {
  platform?: Platform;
  minOS?: string;
  limit?: number;
};

export type SearchResult = {
  name: string;
  score: number;
  category?: string;
  availability?: PlatformAvailability;
  available?: boolean;
  reason?: string;
  usage?: Usage;
};

export type ValidationResult = {
  name: string;
  valid: boolean;
  exists: boolean;
  available?: boolean;
  reason?: string;
  suggestions?: string[];
};
