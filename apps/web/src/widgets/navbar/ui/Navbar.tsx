import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import './Navbar.css';

type NavItem = { label: string; target: string; icon: ReactNode };

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', target: '.app-container', icon: <HomeIcon /> },
  { label: 'Work', target: '.selected-work-section', icon: <WorkIcon /> },
  { label: 'About', target: '.about-me-section', icon: <AboutIcon /> },
  { label: 'Career', target: '.career-section', icon: <CareerIcon /> },
];

const CONTACT_INDEX = NAV_ITEMS.length;

const scrollToTarget = (target: string) =>
  document.querySelector(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export const Navbar = () => {
  const [active, setActive] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const indicatorIndex = hoveredIndex ?? CONTACT_INDEX;
  const isHovering = hoveredIndex !== null;

  useEffect(() => {
    const sections = NAV_ITEMS.map(({ target }) => document.querySelector(target)).filter(
      (section): section is Element => section !== null,
    );
    if (!sections.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(Math.max(0, sections.indexOf(visible.target)));
    }, { rootMargin: '-20% 0px -60% 0px', threshold: [0.1, 0.35, 0.6] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const links = linksRef.current;
    if (!links) return;
    const measure = () => {
      const targetEl = links.querySelector<HTMLElement>(`[data-nav-index="${indicatorIndex}"]`);
      if (!targetEl) return;
      const linkRect = targetEl.getBoundingClientRect();
      const linksRect = links.getBoundingClientRect();
      links.style.setProperty('--active-x', `${linkRect.left - linksRect.left}px`);
      links.style.setProperty('--active-width', `${linkRect.width}px`);
    };
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [indicatorIndex]);

  return (
    <nav className="navbar" aria-label="Main Navigation">
      <div
        className={`nav-links-container${isHovering ? ' is-hovering' : ''}`}
        ref={linksRef}
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <span className="nav-active-indicator" aria-hidden="true" />
        {NAV_ITEMS.map((item, index) => (
          <a
            className={`nav-link${index === active ? ' is-active' : ''}${indicatorIndex === index ? ' is-pill-target' : ''}`}
            data-nav-index={index}
            href={item.target}
            key={item.label}
            aria-label={item.label}
            aria-current={index === active ? 'page' : undefined}
            onMouseEnter={() => setHoveredIndex(index)}
            onClick={(event) => { event.preventDefault(); setActive(index); scrollToTarget(item.target); }}
          >
            {item.icon}<span>{item.label}</span>
          </a>
        ))}
        <button
          className={`nav-button${indicatorIndex === CONTACT_INDEX ? ' is-pill-target' : ''}`}
          data-nav-index={CONTACT_INDEX}
          type="button"
          onMouseEnter={() => setHoveredIndex(CONTACT_INDEX)}
          onClick={() => scrollToTarget('.contact-section')}
        >
          Contact
        </button>
      </div>
    </nav>
  );
};

function Icon({ children }: { children: ReactNode }) {
  return (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
  );
}
function HomeIcon() { return <Icon><path d="m3 11 9-7 9 7" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></Icon>; }
function WorkIcon() { return <Icon><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 5V3h8v2M3 11h18M10 11v2h4v-2" /></Icon>; }
function AboutIcon() { return <Icon><circle cx="12" cy="8" r="3" /><path d="M5 21a7 7 0 0 1 14 0" /></Icon>; }
function CareerIcon() { return <Icon><path d="M4 17V7l8-4 8 4v10l-8 4-8-4Z" /><path d="m8 9 4 2 4-2M12 11v6" /></Icon>; }
