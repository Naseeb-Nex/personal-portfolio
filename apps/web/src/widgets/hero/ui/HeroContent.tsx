import { ChatWidget } from '../../../features/chat';
import { HERO_CONTENT } from '../model/constants';
import './HeroContent.css';

export const HeroContent = () => {
  return (
    <div className="hero-content">
      <h1 className="hero-heading">
        <span className="hero-heading-line">{HERO_CONTENT.heading.line}</span>
        <br />
        <span className="hero-heading-accent">{HERO_CONTENT.heading.accent}</span>
      </h1>

      <p className="hero-subheading">
        {HERO_CONTENT.subheading}
      </p>

      <p className="hero-proof">
        {HERO_CONTENT.proof}
      </p>

      <a href="#work" className="hero-cta">
        {HERO_CONTENT.cta}
      </a>

      <ChatWidget />
    </div>
  );
};
