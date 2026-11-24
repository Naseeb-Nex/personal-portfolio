import { useRef, useEffect } from 'react';
import gsap from 'gsap';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { ChatWidget } from '../../../../chat/infrastructure/components/ChatWidget';
import './HeroContent.css';

export const HeroContent = () => {
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);
  const secondaryBtnRef = useRef<HTMLButtonElement | null>(null);

  // Setup GSAP magnetic hover effect on pill buttons
  useEffect(() => {
    const buttons = [primaryBtnRef.current, secondaryBtnRef.current].filter(Boolean) as HTMLButtonElement[];
    const cleanupFns: (() => void)[] = [];

    buttons.forEach((btn) => {
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power2.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power2.out' });

      const handleMouseMove = (e: MouseEvent) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - (rect.left + rect.width / 2);
        const y = e.clientY - (rect.top + rect.height / 2);
        xTo(x * 0.35);
        yTo(y * 0.35);
      };

      const handleMouseLeave = () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      };

      btn.addEventListener('mousemove', handleMouseMove);
      btn.addEventListener('mouseleave', handleMouseLeave);

      cleanupFns.push(() => {
        btn.removeEventListener('mousemove', handleMouseMove);
        btn.removeEventListener('mouseleave', handleMouseLeave);
      });
    });

    return () => {
      cleanupFns.forEach((fn) => fn());
    };
  }, []);

  const handleConnectClick = () => {
    document.querySelector('.contact-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleChatToggle = () => {
    const chatTrigger = document.querySelector<HTMLElement>('.chat-widget-loader');
    if (chatTrigger) {
      chatTrigger.click();
    }
  };

  return (
    <div className="hero-content">
      {/* Lusion Status Chip */}
      <div className="hero-status-pill" aria-label="Status">
        <span className="hero-status-dot" aria-hidden="true" />
        <span className="hero-status-text">AVAILABLE FOR SELECT PROJECTS // 2026</span>
      </div>

      {/* Lusion Display Heading */}
      <h1 className="hero-heading">
        <span className="hero-heading-line">Building the</span>
        <span className="hero-heading-accent">Intelligent</span>
        <span className="hero-heading-line">Future.</span>
      </h1>

      {/* Subtitle */}
      <p className="hero-subtitle">
        AI Engineer architecting autonomous multi-agent systems, scalable GenAI platforms, and real-time enterprise intelligence.
      </p>

      {/* Lusion Pill Action Buttons */}
      <div className="hero-buttons">
        <button
          ref={primaryBtnRef}
          className="lusion-btn-primary"
          onClick={handleConnectClick}
          aria-label="Let's Talk - Contact Me"
        >
          <span className="lusion-btn-label">LET&apos;S TALK</span>
          <span className="lusion-btn-arrow-circle" aria-hidden="true">
            <ArrowUpRight size={15} strokeWidth={2.5} />
          </span>
        </button>

        <button
          ref={secondaryBtnRef}
          className="lusion-btn-secondary"
          onClick={handleChatToggle}
          aria-label="Initialize AI Agent"
        >
          <Sparkles className="lusion-btn-sparkle-icon" size={14} aria-hidden="true" />
          <span className="lusion-btn-label">INITIALIZE AI</span>
        </button>
      </div>

      <ChatWidget />
    </div>
  );
};
