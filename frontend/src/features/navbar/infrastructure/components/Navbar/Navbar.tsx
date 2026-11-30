import { useEffect, useRef, useState, type ReactNode } from 'react';

type NavItem = {
  label: string;
  target: string;
  icon: ReactNode;
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', target: '.app-container', icon: <HomeIcon /> },
  { label: 'Work', target: '.manifesto-section', icon: <WorkIcon /> },
  { label: 'About', target: '.about-me-section', icon: <AboutIcon /> },
  { label: 'Career', target: '.career-section', icon: <CareerIcon /> },
];

const scrollToTarget = (target: string) => {
  document.querySelector(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export const Navbar = () => {
  const [active, setActive] = useState(0);
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = NAV_ITEMS.map(({ target }) => document.querySelector(target)).filter(
      (section): section is Element => section !== null,
    );
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const index = sections.indexOf(visible.target);
          if (index >= 0) setActive(index);
        }
      },
      { rootMargin: '-18% 0px -62% 0px', threshold: [0.1, 0.3, 0.6] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const links = linksRef.current;
    if (!links) return;
    const activeLink = links.querySelector<HTMLElement>(`[data-nav-index="${active}"]`);
    if (!activeLink) return;
    links.style.setProperty('--active-x', `${activeLink.offsetLeft}px`);
    links.style.setProperty('--active-width', `${activeLink.offsetWidth}px`);
  }, [active]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') (event.currentTarget as HTMLElement).blur();
  };

  return (
    <nav className="navbar" aria-label="Main Navigation" onKeyDown={handleKeyDown}>
      <div className="nav-links-container" ref={linksRef}>
        <span className="nav-active-indicator" aria-hidden="true" />
        {NAV_ITEMS.map((item, index) => (
          <a
            className={`nav-link${active === index ? ' is-active' : ''}`}
            data-nav-index={index}
            href={item.target}
            key={item.label}
            aria-current={active === index ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault();
              setActive(index);
              scrollToTarget(item.target);
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </a>
        ))}
      </div>
      <button className="nav-button" type="button" onClick={() => scrollToTarget('.contact-section')}>
        Contact
      </button>
    </nav>
  );
};

function HomeIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2.5 7 5.5-4 5.5 4v6.2a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8V7Z" /><path d="M6 14v-4h4v4" /></svg>;
}
function WorkIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="4.5" width="11" height="8.5" rx="1" /><path d="M5.5 4.5V3.2c0-.4.3-.7.7-.7h3.6c.4 0 .7.3.7.7v1.3M2.5 8h11M7 8v1h2V8" /></svg>;
}
function AboutIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5" r="2.5" /><path d="M3.5 13.5c.5-2.2 2-3.5 4.5-3.5s4 1.3 4.5 3.5" /></svg>;
}
function CareerIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3.5h10v9H3zM5.5 6.5h5M5.5 9h3" /></svg>;
}
