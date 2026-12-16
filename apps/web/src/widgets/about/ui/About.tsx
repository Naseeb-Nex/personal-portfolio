import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { aimAtElement, sharedRobotStore } from '../../shared-robot';
import { ABOUT_COPY } from '../model/about';
import './About.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const BG_START = '#000000';
const BG_MID = '#5C4B47';
const BG_END = '#F3ECE8';
const TEXT_START = '#FFFFFF';
const TEXT_END = '#0B0B0B';
const MUTED_START = 'rgba(255, 255, 255, 0.64)';
const MUTED_END = '#4A4441';

const PREFIX_WORDS = ABOUT_COPY.introPrefix.split(' ');
const REST_WORDS = ABOUT_COPY.statementRest.split(' ');

export const About = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const avatarRef = useRef<HTMLSpanElement>(null);
  const [avatarMissing, setAvatarMissing] = useState(false);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const words = section.querySelectorAll<HTMLElement>('.about-word');
      const cols = section.querySelectorAll<HTMLElement>('.about-col');
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const focusTrigger = ScrollTrigger.create({
        trigger: section,
        start: 'top 65%',
        end: 'bottom 25%',
        onEnter: () => {
          sharedRobotStore.computeFocus = (_p, robotRect) =>
            aimAtElement(avatarRef.current, robotRect);
        },
        onEnterBack: () => {
          sharedRobotStore.computeFocus = (_p, robotRect) =>
            aimAtElement(avatarRef.current, robotRect);
        },
        onLeave: () => {
          sharedRobotStore.computeFocus = null;
        },
        onLeaveBack: () => {
          sharedRobotStore.computeFocus = null;
        },
      });

      const root = document.documentElement;
      const applyColors = (bg: string, text: string, muted: string) => {
        root.style.setProperty('--about-bg', bg);
        root.style.setProperty('--about-text', text);
        root.style.setProperty('--about-muted', muted);
      };
      const clearColors = () => {
        root.style.removeProperty('--about-bg');
        root.style.removeProperty('--about-text');
        root.style.removeProperty('--about-muted');
      };

      if (prefersReduced) {
        applyColors(BG_END, TEXT_END, MUTED_END);
        gsap.set(words, { opacity: 1, y: 0 });
        gsap.set(cols, { opacity: 1, y: 0 });
        return () => {
          focusTrigger.kill();
          clearColors();
        };
      }

      const colorState = { bg: BG_START, text: TEXT_START, muted: MUTED_START };
      applyColors(colorState.bg, colorState.text, colorState.muted);
      gsap.set(words, { opacity: 0.2, y: 8 });
      gsap.set(cols, { opacity: 0, y: 24 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 95%',
          end: 'top 10%',
          scrub: 0.85,
          invalidateOnRefresh: true,
        },
        defaults: { ease: 'none' },
        onUpdate: function () {
          applyColors(colorState.bg, colorState.text, colorState.muted);
          if (navContainer) {
            const hidden = this.progress() >= 0.88 && !navContainer.matches(':focus-within');
            navContainer.classList.toggle('is-scroll-hidden', hidden);
            if (hidden) navContainer.setAttribute('aria-hidden', 'true');
            else navContainer.removeAttribute('aria-hidden');
          }
        },
      });

      const navEl = document.querySelector<HTMLElement>('.navbar');
      const navContainer = document.querySelector<HTMLElement>('.nav-links-container');

      // Scroll-scrubbed background & text transition: #000000 -> #5C4B47 -> #F3ECE8
      tl.to(colorState, { bg: BG_MID, duration: 0.45 }, 0)
        .to(colorState, { bg: BG_END, duration: 0.45 }, 0.45)
        .to(colorState, { text: TEXT_END, muted: MUTED_END, duration: 0.45 }, 0.42);

      if (navContainer) {
        tl.to(
          navContainer,
          {
            y: () => -(navContainer.offsetHeight + (navEl?.offsetTop ?? 24) + 16),
            opacity: 0,
            duration: 0.9,
          },
          0,
        );
      }

      const wordCount = Math.max(1, words.length);
      words.forEach((word, index) => {
        const at = (index / wordCount) * 0.56;
        tl.to(
          word,
          { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' },
          at,
        );
      });

      tl.to(
        cols,
        {
          opacity: 1,
          y: 0,
          duration: 0.24,
          stagger: 0.12,
          ease: 'power2.out',
        },
        0.64,
      );

      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      return () => {
        focusTrigger.kill();
        sharedRobotStore.computeFocus = null;
        clearColors();
        if (navContainer) {
          navContainer.classList.remove('is-scroll-hidden');
          navContainer.removeAttribute('aria-hidden');
          gsap.set(navContainer, { clearProps: 'transform,opacity' });
        }
      };
    },
    { scope: sectionRef },
  );

  return (
    <section className="about-section" ref={sectionRef} aria-label="About">
      <div className="about-statement-wrap">
        <p className="about-statement">
          {PREFIX_WORDS.map((word, index) => (
            <span key={`p-${index}`}>
              <span className="about-word">{word}</span>
              {index < PREFIX_WORDS.length - 1 ? ' ' : ''}
            </span>
          ))}
          <span className="about-avatar" ref={avatarRef} data-about-avatar aria-hidden="true">
            <span className="about-avatar-inner">
              {!avatarMissing ? (
                <img
                  src={ABOUT_COPY.avatar.src}
                  alt={ABOUT_COPY.avatar.alt}
                  className="about-avatar-img"
                  decoding="async"
                  onError={() => setAvatarMissing(true)}
                />
              ) : (
                <span className="about-avatar-initials">{ABOUT_COPY.avatar.initials}</span>
              )}
            </span>
          </span>
          {REST_WORDS.map((word, index) => (
            <span key={`r-${index}`}>
              <span className="about-word">{word}</span>
              {index < REST_WORDS.length - 1 ? ' ' : ''}
            </span>
          ))}
        </p>
      </div>

      <div className="about-footer">
        <div className="about-robot-anchor" data-robot-anchor="about" aria-hidden="true" />
        <div className="about-columns">
          {ABOUT_COPY.columns.map((text, index) => (
            <p key={index} className="about-col">
              {text}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
};
