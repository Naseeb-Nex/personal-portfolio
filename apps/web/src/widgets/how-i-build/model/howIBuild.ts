export interface HowIBuildCard {
  id: string;
  indexLabel: string;
  title: string;
  summary: string;
  chips: readonly string[];
  posterSrc: string;
  posterAlt: string;
}

export const HOW_I_BUILD_COPY = {
  heading: 'How I build',
  subheading:
    'Eight disciplines that turn brittle prompts into reliable software—from agent loops and retrieval to evals, observability, and shipping.',
} as const;

export const HOW_I_BUILD_CARDS: readonly HowIBuildCard[] = [
  {
    id: 'agent-harness',
    indexLabel: '01',
    title: 'Agent harness',
    summary:
      'Loop that runs an agent: planning, tool calling, state, retries, human-in-the-loop, stop conditions.',
    chips: [
      'agent harness',
      'agentic workflows',
      'tool use / function calling',
      'orchestration',
      'multi-agent',
      'LangGraph',
      'MCP (Model Context Protocol)',
      'planning and reflection',
    ],
    posterSrc: '/posters/how-i-build-01.svg',
    posterAlt: 'Abstract orbital loop diagram representing agent harness orchestration',
  },
  {
    id: 'guardrails-safety',
    indexLabel: '02',
    title: 'Guardrails and safety',
    summary: 'Hard limits, validated inputs/outputs, blocked unsafe actions.',
    chips: [
      'guardrails',
      'input and output validation',
      'structured outputs (JSON schema, Pydantic)',
      'prompt-injection defense',
      'PII redaction',
      'content moderation',
      'permissions and sandboxing',
      'human approval gates',
      'rate and cost limits',
      'fallbacks',
    ],
    posterSrc: '/posters/how-i-build-02.svg',
    posterAlt: 'Abstract layered shield and validation gate representing guardrails and safety',
  },
  {
    id: 'rag-knowledge',
    indexLabel: '03',
    title: 'RAG and knowledge',
    summary: 'Grounded answers from your data.',
    chips: [
      'RAG',
      'embeddings',
      'vector databases',
      'hybrid search',
      'reranking',
      'chunking strategies',
      'knowledge graphs',
      'retrieval evaluation',
    ],
    posterSrc: '/posters/how-i-build-03.svg',
    posterAlt: 'Connected knowledge graph nodes representing RAG and retrieval systems',
  },
  {
    id: 'memory-context',
    indexLabel: '04',
    title: 'Memory and context',
    summary: 'Right information in the context window at every step.',
    chips: [
      'context engineering',
      'long-term memory',
      'session state',
      'summarization',
      'prompt caching',
      'token budgeting',
    ],
    posterSrc: '/posters/how-i-build-04.svg',
    posterAlt: 'Structured memory grid representing context engineering and state',
  },
  {
    id: 'llms-prompting',
    indexLabel: '05',
    title: 'LLMs and prompting',
    summary: 'Model selection, structured prompting, and routing across providers.',
    chips: [
      'LLM integration',
      'prompt engineering',
      'fine-tuning (LoRA)',
      'model routing',
      'open-source and hosted models',
      'OpenAI',
      'Anthropic Claude',
      'Gemini',
      'Llama',
    ],
    posterSrc: '/posters/how-i-build-05.svg',
    posterAlt: 'Refracting prism and routing paths representing LLMs and prompting',
  },
  {
    id: 'evals-reliability',
    indexLabel: '06',
    title: 'Evals and reliability',
    summary: 'Automated checks that catch regressions before users do.',
    chips: [
      'LLM evaluation (evals)',
      'golden datasets',
      'LLM-as-judge',
      'regression testing',
      'hallucination reduction',
      'A/B testing',
      'benchmarking',
    ],
    posterSrc: '/posters/how-i-build-06.svg',
    posterAlt: 'Calibrated target rings and score curve representing evals and reliability',
  },
  {
    id: 'observability-ops',
    indexLabel: '07',
    title: 'Observability and ops',
    summary: 'Full trace visibility, cost tracking, and production deployment.',
    chips: [
      'tracing',
      'logging',
      'LLM observability (LangSmith / Langfuse)',
      'latency and cost monitoring',
      'CI/CD',
      'Docker',
      'cloud deployment',
      'scalability',
    ],
    posterSrc: '/posters/how-i-build-07.svg',
    posterAlt: 'Distributed trace spans and telemetry pulse representing observability and ops',
  },
  {
    id: 'product-delivery',
    indexLabel: '08',
    title: 'Product and delivery',
    summary: 'End-to-end interfaces, streaming APIs, and production shipping.',
    chips: [
      'Python',
      'TypeScript',
      'FastAPI',
      'REST APIs',
      'streaming',
      'Next.js',
      'React',
      'SQL/Postgres',
      'end-to-end ownership',
    ],
    posterSrc: '/posters/how-i-build-08.svg',
    posterAlt: 'Modular application frame and streaming wave representing product delivery',
  },
];
