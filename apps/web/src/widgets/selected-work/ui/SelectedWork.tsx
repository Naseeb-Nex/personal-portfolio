import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight } from 'lucide-react';
import { SELECTED_PROJECTS, type ProjectEntry } from '../model/projects';
import './SelectedWork.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SPECTRUM_ACCENTS = [
  'rgba(0, 153, 255, 0.15)',
  'rgba(212, 77, 240, 0.15)',
  'rgba(30, 224, 200, 0.15)',
  'rgba(106, 76, 245, 0.15)',
  'rgba(255, 85, 119, 0.15)',
];

function CashFlowAbstract({ title }: { title: string }) {
  return (
    <div className="sw-visual" aria-hidden="true">
      <div className="sw-visual-grid" />
      <svg
        className="sw-sparkline"
        viewBox="0 0 360 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="presentation"
      >
        <defs>
          <linearGradient id={`sw-line-${title}`} x1="0" y1="0" x2="360" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1ee0c8" />
            <stop offset="38%" stopColor="#0099ff" />
            <stop offset="72%" stopColor="#6a4cf5" />
            <stop offset="100%" stopColor="#d44df0" />
          </linearGradient>
          <linearGradient id={`sw-area-${title}`} x1="0" y1="24" x2="0" y2="170" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6a4cf5" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#0099ff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
        </defs>

        <line x1="20" y1="45" x2="340" y2="45" stroke="#262626" strokeWidth="1" strokeDasharray="3 5" />
        <line x1="20" y1="95" x2="340" y2="95" stroke="#262626" strokeWidth="1" strokeDasharray="3 5" />
        <line x1="20" y1="145" x2="340" y2="145" stroke="#262626" strokeWidth="1" />

        <path
          d="M 24 134 C 58 130, 74 96, 108 102 C 142 108, 158 64, 194 70 C 230 76, 248 42, 284 48 C 306 52, 322 36, 338 30 L 338 145 L 24 145 Z"
          fill={`url(#sw-area-${title})`}
        />
        <path
          className="sw-sparkline-path"
          d="M 24 134 C 58 130, 74 96, 108 102 C 142 108, 158 64, 194 70 C 230 76, 248 42, 284 48 C 306 52, 322 36, 338 30"
          stroke={`url(#sw-line-${title})`}
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        <circle cx="108" cy="102" r="4" fill="#1ee0c8" />
        <circle cx="194" cy="70" r="4" fill="#0099ff" />
        <circle cx="284" cy="48" r="4" fill="#6a4cf5" />
        <circle cx="338" cy="30" r="5" fill="#d44df0" />
        <circle cx="338" cy="30" r="10" fill="#d44df0" fillOpacity="0.2" />
      </svg>

      <div className="sw-visual-nodes">
        <span className="sw-node">
          <span className="sw-node-dot sw-node-dot--teal" />
          Ingestion
        </span>
        <span className="sw-node">
          <span className="sw-node-dot sw-node-dot--blue" />
          Ledger API
        </span>
        <span className="sw-node">
          <span className="sw-node-dot sw-node-dot--magenta" />
          Web UI
        </span>
      </div>
    </div>
  );
}

function ProjectCard({ project, index }: { project: ProjectEntry; index: number }) {
  return (
    <article className="sw-card" data-project-slug={project.slug}>
      <div className="sw-card-glow" aria-hidden="true" />
      <div className="sw-card-body">
        <div className="sw-card-meta">
          <span className="sw-card-index">{String(index + 1).padStart(2, '0')}</span>
          <span className="sw-card-repo">{project.repoLabel}</span>
          {project.status && <span className="sw-card-status">{project.status}</span>}
        </div>

        <h3 className="sw-card-title">{project.title}</h3>
        <p className="sw-card-description">{project.description}</p>

        {(project.problem || project.role || project.realResult) && (
          <dl className="sw-card-details">
            {project.problem && (
              <div className="sw-detail-row">
                <dt>Problem</dt>
                <dd>{project.problem}</dd>
              </div>
            )}
            {project.role && (
              <div className="sw-detail-row">
                <dt>Role</dt>
                <dd>{project.role}</dd>
              </div>
            )}
            {project.realResult && (
              <div className="sw-detail-row">
                <dt>Result</dt>
                <dd>{project.realResult}</dd>
              </div>
            )}
          </dl>
        )}

        <ul className="sw-stack-list" aria-label={`${project.title} stack`}>
          {project.stack.map((tech, techIdx) => (
            <li
              key={tech}
              className="sw-chip"
              style={{
                ['--chip-hover-ring' as string]: SPECTRUM_ACCENTS[techIdx % SPECTRUM_ACCENTS.length],
              }}
            >
              {tech}
            </li>
          ))}
        </ul>

        <div className="sw-card-actions">
          <a
            className="sw-btn-primary"
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
            </svg>
            <span>View on GitHub</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
          {project.demoUrl && (
            <a
              className="sw-btn-secondary"
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Live demo</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      <CashFlowAbstract title={project.slug} />
    </article>
  );
}

export const SelectedWork = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const revealEls = section.querySelectorAll('.sw-header, .sw-card');

      if (prefersReducedMotion) {
        gsap.set(revealEls, { opacity: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        revealEls,
        { opacity: 0.12, y: 24 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.14,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 78%',
            end: 'top 28%',
            scrub: 1,
          },
        }
      );
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="work"
      className="selected-work-section"
      aria-labelledby="selected-work-heading"
      ref={sectionRef}
    >
      <div className="sw-container">
        <header className="sw-header">
          <div className="sw-tag">
            <span className="sw-tag-dot" aria-hidden="true" />
            SELECTED WORK
          </div>
          <h2 id="selected-work-heading" className="sw-heading">
            Built for <span className="sw-heading-spectrum">production.</span>
          </h2>
        </header>

        <div className="sw-list">
          {SELECTED_PROJECTS.map((project, index) => (
            <ProjectCard key={project.slug} project={project} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};
