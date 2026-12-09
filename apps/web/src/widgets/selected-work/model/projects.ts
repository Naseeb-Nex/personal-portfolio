export interface ProjectEntry {
  slug: string;
  title: string;
  repoLabel: string;
  description: string;
  stack: string[];
  githubUrl: string;
  problem?: string;
  role?: string;
  realResult?: string;
  status?: string;
  demoUrl?: string;
}

export const SELECTED_PROJECTS: ProjectEntry[] = [
  {
    slug: 'cashbuffer',
    title: 'CashBuffer',
    repoLabel: 'Naseeb-Nex/CashBuffer',
    description:
      'Open-source household cash-flow tracker combining a Next.js web app, FastAPI backend, and email ingestion worker.',
    stack: ['Next.js', 'FastAPI', 'Email ingestion worker'],
    githubUrl: 'https://github.com/Naseeb-Nex/CashBuffer',
  },
];
