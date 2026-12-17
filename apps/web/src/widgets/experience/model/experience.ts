export interface ExperienceChip {
  label: string;
  accent?: boolean;
}

export interface ExperienceEntry {
  id: string;
  nodeNumber: 1 | 2 | 3;
  period: string;
  location: string;
  company: string;
  role: string;
  description: string;
  chips: ExperienceChip[];
  isPromotion?: boolean;
  isPresent?: boolean;
  svgLabel: string;
  labelY: number;
  guideY: number;
  connectorStartX: number;
  ballCx: number;
  ballCy: number;
  pulseAt: number;
}

export const EXPERIENCE_HEADER = {
  eyebrow: 'Muhammed Naseeb · AI Engineer',
  title: 'Experience',
  scrollHint: 'Scroll to explore',
} as const;

export const EXPERIENCE_ENTRIES: ExperienceEntry[] = [
  {
    id: 'fia-ai-engineer',
    nodeNumber: 1,
    period: 'Feb 2024 - Jan 2025',
    location: 'Gurugram',
    company: 'FIA Global Technology',
    role: 'AI Engineer',
    description:
      'Joined as an AI Engineer: built GPT-4 + LangChain + Pinecone RAG tools, a 95% accurate Gemini document classifier and ETL pipelines.',
    chips: [
      { label: '35% better goal completion' },
      { label: '95% accuracy', accent: true },
    ],
    svgLabel: 'Feb 2024',
    labelY: 190,
    guideY: 200,
    connectorStartX: 278,
    ballCx: 278,
    ballCy: 201,
    pulseAt: 0.2,
  },
  {
    id: 'smart-analytica-ai-engineer',
    nodeNumber: 2,
    period: 'Jan 2025',
    location: 'Pune',
    company: 'Smart Analytica',
    role: 'AI Engineer',
    description:
      'Joined as an AI Engineer: shipped enterprise multi-agent AI on AWS, Azure and GCP: clinical screening agent, GenBI platform, talent-acquisition agents.',
    chips: [
      { label: '90% faster enrollment', accent: true },
      { label: '500+ users' },
    ],
    svgLabel: 'Jan 2025',
    labelY: 390,
    guideY: 400,
    connectorStartX: 327,
    ballCx: 327,
    ballCy: 401,
    pulseAt: 0.33,
  },
  {
    id: 'smart-analytica-ai-engineer-ii',
    nodeNumber: 3,
    period: 'Aug 2026',
    location: 'Pune',
    company: 'Smart Analytica',
    role: 'AI Engineer II',
    description:
      'Promoted to AI Engineer II: leads a team of 8 engineers and runs MLflow and CI/CD pipelines that cut release time by 25%.',
    chips: [
      { label: 'Team of 8' },
      { label: '25% faster releases', accent: true },
    ],
    isPromotion: true,
    isPresent: true,
    svgLabel: 'Aug 2026',
    labelY: 590,
    guideY: 600,
    connectorStartX: 203,
    ballCx: 203,
    ballCy: 601,
    pulseAt: 0.46,
  },
];
