export interface HowIBuildItem {
  tag: string;
  title: string;
  line: string;
}

export const HOW_I_BUILD_HERO = {
  primary: 'Reliable agents come from architecture, not prompt luck.',
  muted: 'Every step is bounded, grounded, and evaluated.',
} as const;

export const CARD_DEAL_SETTINGS = {
  columns: 3,
  aspect: 0.64,
  radius: 24,
  length: 4.0,
  tint: '#4c33e6',
  tintInk: '#ffffff',
  curl: 100,
  headroom: 0.16,
  footroom: 0.12,
} as const;

export const LIQUID_GLASS_CONFIG = {
  depth: 10,
  strength: 85,
  chromaticAberration: 1.5,
  blur: 0,
  saturate: 1.35,
  brightness: 1.05,
} as const;

export const HOW_I_BUILD_ITEMS: readonly HowIBuildItem[] = [
  {
    tag: '01',
    title: 'Agent harness',
    line: 'Loops that plan, call tools, retry, and stop on clear boundaries.',
  },
  {
    tag: '02',
    title: 'Guardrails & safety',
    line: 'Hard limits, validated schemas, and blocked unsafe actions.',
  },
  {
    tag: '03',
    title: 'RAG & knowledge',
    line: 'Grounded answers retrieved from verified domain data.',
  },
  {
    tag: '04',
    title: 'Memory & context',
    line: 'Right information in the context window at every step.',
  },
  {
    tag: '05',
    title: 'LLMs & prompting',
    line: 'Model selection, structured prompting, and provider routing.',
  },
  {
    tag: '06',
    title: 'Evals & reliability',
    line: 'Automated checks that catch regressions before users do.',
  },
];
