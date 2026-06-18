export type UsagePolicy = {
  allowed: boolean;
  warnings: string[];
};

export type SymbolIntent =
  | "income_trend"
  | "work_timer"
  | "history_data"
  | "wishlist_goal"
  | "privacy_permission"
  | "ai_report"
  | "settings_profile"
  | "general";

export type MatchSource = "curated_intent" | "search";

export const curatedSeeds: Record<SymbolIntent, string[]> = {
  income_trend: [
    "chart.line.uptrend.xyaxis",
    "chart.bar.xaxis",
    "chart.bar.xaxis.ascending",
    "chart.dots.scatter",
  ],
  work_timer: ["timer", "clock", "play.circle", "stop.circle", "briefcase"],
  history_data: [
    "chart.bar.xaxis",
    "calendar",
    "list.bullet.rectangle",
    "clock.arrow.circlepath",
  ],
  wishlist_goal: ["sparkles", "target", "hourglass", "checkmark.circle"],
  privacy_permission: [
    "shield.lefthalf.filled",
    "lock.doc",
    "location",
    "bell",
  ],
  ai_report: [
    "brain.head.profile",
    "doc.text.magnifyingglass",
    "list.clipboard",
    "sparkles",
  ],
  settings_profile: ["gearshape", "person.crop.circle", "banknote", "bell"],
  general: [],
};

const restrictedUsePatterns = [
  /\bapp\s*store\b/i,
  /\blauncher\b/i,
  /\bapp\s*icon\b/i,
  /\blogo\b/i,
  /\bbrand\b/i,
  /\btrademark\b/i,
  /\bmarketing\s*logo\b/i,
];

export function checkUsagePolicy(text: string): UsagePolicy {
  const restricted = restrictedUsePatterns.some((pattern) => pattern.test(text));
  if (!restricted) {
    return { allowed: true, warnings: [] };
  }

  return {
    allowed: false,
    warnings: [
      "SF Symbols should be used for in-app interface icons, not as app icons, launcher icons, logos, brand marks, or trademark-like usage.",
    ],
  };
}

export function classifyIntent(text: string): SymbolIntent {
  const normalized = text.toLowerCase();

  if (/\b(wishlist|wish|goal|purchase|saving|saved|work time conversion|愿望|目标)\b/.test(normalized)) {
    return "wishlist_goal";
  }

  if (/\b(ai|report|insight|summary|payload|diary|journal|报告|洞察|日记)\b/.test(normalized)) {
    return "ai_report";
  }

  if (/\b(privacy|permission|healthkit|location|notification|entitlement|consent|隐私|权限)\b/.test(normalized)) {
    return "privacy_permission";
  }

  if (/\b(clock in|clock out|punch|timer|live work|start work|stop work|work session|打卡|计时)\b/.test(normalized)) {
    return "work_timer";
  }

  const hasMoney = /\b(income|revenue|earning|salary|wage|pay|money|收入|薪资)\b/.test(normalized);
  const hasTrend = /\b(trend|chart|analytics|dashboard|card|progress|趋势|图表|数据)\b/.test(normalized);
  if (hasMoney && hasTrend) {
    return "income_trend";
  }

  if (/\b(data|history|analytics|record|list|week|month|year|历史|记录|统计)\b/.test(normalized)) {
    return "history_data";
  }

  if (/\b(settings|profile|currency|salary|notification|about|设置|档案|货币)\b/.test(normalized)) {
    return "settings_profile";
  }

  return "general";
}

export function isOverLiteralOrFlashy(name: string): boolean {
  return [
    "dollarsign",
    "crown",
    "flame",
    "bolt",
    "star.fill",
    "gift",
    "trophy",
    "medal",
  ].some((token) => name.includes(token));
}

export function intentPenalty(intent: SymbolIntent, name: string): number {
  const penalties: Partial<Record<SymbolIntent, string[]>> = {
    income_trend: [
      "dollarsign",
      "banknote",
      "creditcard",
      "arrow.",
      "box.truck",
      "cart",
      "bag",
    ],
    work_timer: ["box.truck", "cart", "shipping", "dollarsign", "banknote"],
    history_data: ["box.truck", "cart", "bag", "gift", "sparkles"],
    wishlist_goal: ["cart", "bag", "creditcard", "dollarsign", "banknote"],
    privacy_permission: ["sparkles", "flame", "bolt", "chart"],
    ai_report: ["cart", "bag", "dollarsign", "banknote"],
    settings_profile: ["sparkles", "flame", "bolt"],
  };

  return penalties[intent]?.some((token) => name.includes(token)) ? 0.4 : 0;
}

export function toneBoost(name: string, tone: string | undefined): number {
  const normalizedTone = tone?.toLowerCase() ?? "";
  if (!normalizedTone) return 0;

  let boost = 0;
  if (/\b(premium|calm|subtle|native|elegant|高级|克制)\b/i.test(normalizedTone)) {
    if (
      [
        "chart.bar.xaxis",
        "chart.line.uptrend.xyaxis",
        "calendar",
        "clock",
        "waveform.path.ecg",
        "person.crop.circle",
        "square.grid.2x2",
      ].includes(name)
    ) {
      boost += 0.18;
    }
    if (isOverLiteralOrFlashy(name)) boost -= 0.2;
  }

  if (/\b(health|wellness|lifestyle|rhythm|健康|生活|节奏)\b/i.test(normalizedTone)) {
    if (/(heart|waveform|figure|sun|max|moon|bed)/.test(name)) boost += 0.15;
  }

  if (/\b(reading|learning|study|阅读|学习|陪伴)\b/i.test(normalizedTone)) {
    if (/(book|quote|text|character)/.test(name)) boost += 0.15;
  }

  return boost;
}

export function reasonForSymbol(name: string, intent: string, tone?: string): string {
  const lowerIntent = intent.toLowerCase();
  if (name.includes("chart.line.uptrend")) {
    return "Fits trend or growth contexts while staying more restrained than money-literal symbols.";
  }
  if (name.includes("chart.bar")) {
    return "Works well for data summaries and dashboard cards with a neutral Apple-native feel.";
  }
  if (name.includes("calendar")) {
    return "A direct fit for date, schedule, planning, or work rhythm contexts.";
  }
  if (name.includes("waveform")) {
    return "Adds a softer rhythm or signal metaphor that can feel more premium than literal analytics.";
  }
  if (lowerIntent.includes("income") && name.includes("dollarsign")) {
    return "Directly communicates money, but may feel too literal for a calm premium product tone.";
  }
  if (name === "timer") {
    return "A clear native metaphor for active work tracking and elapsed time.";
  }
  if (name === "play.circle" || name === "stop.circle") {
    return "Directly maps to starting or ending a work session without inventing custom controls.";
  }
  if (name === "target") {
    return "Fits progress against a daily goal without making the UI feel like a shopping app.";
  }
  if (name === "shield.lefthalf.filled" || name === "lock.doc") {
    return "Signals privacy and permission boundaries in a familiar iOS visual language.";
  }
  if (name.includes("brain")) {
    return "Communicates AI-generated insight without using brand-like or logo-like imagery.";
  }
  if (tone) {
    return `Relevant to the requested intent and filtered for tone: ${tone}.`;
  }
  return "Relevant to the requested intent and available as a real SF Symbol name.";
}
