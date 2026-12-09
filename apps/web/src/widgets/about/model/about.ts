export interface AboutCopy {
  introPrefix: string;
  statementRest: string;
  avatar: {
    src: string;
    alt: string;
    initials: string;
  };
  columns: readonly [string, string];
}

export const ABOUT_COPY: AboutCopy = {
  introPrefix: "I'm Naseeb",
  statementRest:
    '— an AI Engineer based in Pune, deep into multi-agent systems and RAG. I build production-grade GenAI products on AWS, Azure and GCP, down to the guardrails that make them safe.',
  avatar: {
    // TODO(owner): replace with real photo at apps/web/public/about/avatar.jpg
    src: '/about/avatar.jpg',
    alt: 'Muhammed Naseeb',
    initials: 'MN',
  },
  columns: [
    "Currently, I'm leading a team of eight at Smart Analytica, shipping enterprise AI: clinical screening, talent acquisition and Generative BI, now serving 500+ users across client environments.",
    "I'm also a fan of clean engineering: MLflow tracking, CI/CD for models, code reviews and clear API contracts, so agents stay reliable once they leave the notebook.",
  ],
};
