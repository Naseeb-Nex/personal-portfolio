export interface SkillIconItem {
  src: string;
  alt: string;
  className?: string;
}

export const SKILLS_COPY = {
  titlePrefix: 'Where models meet',
  titleAccent: 'engineering.',
  subtitle: 'The tools behind systems that hold up.',
} as const;

export const SKILL_ITEMS: SkillIconItem[] = [
  { src: '/icons/skills/python.svg', alt: 'Python' },
  { src: '/icons/skills/fastapi.svg', alt: 'FastAPI' },
  { src: '/icons/skills/flask.svg', alt: 'Flask' },
  { src: '/icons/skills/postgresql.svg', alt: 'PostgreSQL' },
  { src: '/icons/skills/mongodb.svg', alt: 'MongoDB' },
  { src: '/icons/skills/redis.svg', alt: 'Redis' },
  { src: '/icons/skills/snowflake.svg', alt: 'Snowflake' },
  { src: '/icons/skills/oracle.svg', alt: 'Oracle' },
  { src: '/icons/skills/jupyter.svg', alt: 'Jupyter' },
  { src: '/icons/skills/openai.svg', alt: 'OpenAI' },
  { src: '/icons/skills/claude.svg', alt: 'Claude' },
  { src: '/icons/skills/gemini.svg', alt: 'Gemini' },
  { src: '/icons/skills/meta.svg', alt: 'LLaMA (Meta)' },
  { src: '/icons/skills/mistral.svg', alt: 'Mistral AI' },
  { src: '/icons/skills/langchain.svg', alt: 'LangChain' },
  { src: '/icons/skills/langgraph.svg', alt: 'LangGraph', className: 'orbit-icon--invert' },
  { src: '/icons/skills/llamaindex.svg', alt: 'LlamaIndex' },
  { src: '/icons/skills/mcp.svg', alt: 'Model Context Protocol' },
  { src: '/icons/skills/ollama.svg', alt: 'Ollama' },
  { src: '/icons/skills/huggingface.svg', alt: 'Hugging Face' },
  { src: '/icons/skills/pytorch.svg', alt: 'PyTorch' },
  { src: '/icons/skills/tensorflow.svg', alt: 'TensorFlow' },
  { src: '/icons/skills/keras.svg', alt: 'Keras' },
  { src: '/icons/skills/scikitlearn.svg', alt: 'Scikit-learn', className: 'orbit-icon--lift' },
  { src: '/icons/skills/pandas.svg', alt: 'Pandas', className: 'orbit-icon--lift' },
  { src: '/icons/skills/numpy.svg', alt: 'NumPy' },
  { src: '/icons/skills/mlflow.svg', alt: 'MLflow' },
  { src: '/icons/skills/opencv.svg', alt: 'OpenCV' },
  { src: '/icons/skills/aws.svg', alt: 'AWS' },
  { src: '/icons/skills/bedrock.svg', alt: 'AWS Bedrock' },
  { src: '/icons/skills/azure.svg', alt: 'Microsoft Azure' },
  { src: '/icons/skills/gcp.svg', alt: 'Google Cloud' },
  { src: '/icons/skills/vertexai.svg', alt: 'Vertex AI' },
  { src: '/icons/skills/docker.svg', alt: 'Docker' },
  { src: '/icons/skills/terraform.svg', alt: 'Terraform' },
  { src: '/icons/skills/githubactions.svg', alt: 'GitHub Actions' },
  { src: '/icons/skills/git.svg', alt: 'Git' },
  { src: '/icons/skills/github.svg', alt: 'GitHub' },
  { src: '/icons/skills/gitlab.svg', alt: 'GitLab' },
  { src: '/icons/skills/postman.svg', alt: 'Postman' },
  { src: '/icons/skills/jira.svg', alt: 'Jira' },
  { src: '/icons/skills/azuredevops.svg', alt: 'Azure DevOps' },
];
