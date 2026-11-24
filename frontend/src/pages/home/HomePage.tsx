import { useRef, useEffect, useState } from 'react';
import gsap from 'gsap';
import { Navbar } from '../../features/navbar/infrastructure/components/Navbar';
import { HeroContent } from '../../features/hero/infrastructure/components/HeroContent';
import { LusionHeroCanvas } from '../../features/hero/infrastructure/components/LusionHeroCanvas/LusionHeroCanvas';
import { OrbitalRing } from '../../shared/infrastructure/components/OrbitalRing';
import { LiquidEther } from '../../shared/infrastructure/components/LiquidEther';
import heroImg from '../../assets/images/hero.png';
import { Manifesto } from '../../features/manifesto/infrastructure/components/Manifesto';
import { PixelTransition } from '../../shared/infrastructure/components/PixelTransition/PixelTransition';
import { AboutMe } from '../../features/about/infrastructure/components/AboutMe/AboutMe';
import { Career } from '../../features/career/infrastructure/components/Career';
import { Contact } from '../../features/contact/infrastructure/components/Contact';
import { XylophoneSandbox } from '../../features/hero/infrastructure/components/XylophoneHero';

export const HomePage = () => {
  const [isSandbox] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('sandbox') === 'xylophone';
  });

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroImgContainerRef = useRef<HTMLDivElement | null>(null);

  // GSAP Mouse Pointer Reactive Depth Tilt & Parallax
  useEffect(() => {
    const hero = heroSectionRef.current;
    const imgContainer = heroImgContainerRef.current;
    if (!hero || !imgContainer) return;

    const handlePointerMove = (e: MouseEvent) => {
      const rect = hero.getBoundingClientRect();
      // Normalized coordinates (-1 to 1)
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;

      // 3D Depth tilt on hero image
      gsap.to(imgContainer, {
        rotateY: nx * 9,
        rotateX: -ny * 7,
        x: nx * 18,
        y: ny * 12,
        transformPerspective: 1200,
        duration: 0.65,
        ease: 'power2.out',
      });

      // Counter-parallax on hero content
      gsap.to('.hero-content', {
        x: -nx * 14,
        y: -ny * 8,
        duration: 0.65,
        ease: 'power2.out',
      });

      // Subtle reactive displacement on Lusion crosshairs
      gsap.to('.lusion-crosshair', {
        x: nx * 6,
        y: ny * 6,
        duration: 0.65,
        ease: 'power2.out',
      });
    };

    const handlePointerLeave = () => {
      gsap.to(imgContainer, {
        rotateY: 0,
        rotateX: 0,
        x: 0,
        y: 0,
        duration: 0.9,
        ease: 'power3.out',
      });
      gsap.to('.hero-content', {
        x: 0,
        y: 0,
        duration: 0.9,
        ease: 'power3.out',
      });
      gsap.to('.lusion-crosshair', {
        x: 0,
        y: 0,
        duration: 0.9,
        ease: 'power3.out',
      });
    };

    hero.addEventListener('mousemove', handlePointerMove);
    hero.addEventListener('mouseleave', handlePointerLeave);

    return () => {
      hero.removeEventListener('mousemove', handlePointerMove);
      hero.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  if (isSandbox) {
    return <XylophoneSandbox />;
  }

  return (
    <div className="page-wrapper" style={{ backgroundColor: '#000000', minHeight: '100vh' }}>
      <main
        ref={heroSectionRef}
        className="app-container"
        style={{ borderRadius: '0 0 40px 40px', overflow: 'hidden', position: 'relative', zIndex: 2 }}
      >
        <header>
          <Navbar />
        </header>

        {/* Lusion Corner Crosshairs */}
        <div className="lusion-crosshair top-left" aria-hidden="true" />
        <div className="lusion-crosshair top-right" aria-hidden="true" />
        <div className="lusion-crosshair bottom-left" aria-hidden="true" />
        <div className="lusion-crosshair bottom-right" aria-hidden="true" />

        {/* Lusion Grid Lines with Coordinate Phases */}
        <div className="grid-lines" aria-hidden="true">
          <div className="line">
            <div className="column-phase">
              <span className="phase-num">01</span>
              <span className="phase-name">Discover</span>
            </div>
          </div>
          <div className="line">
            <div className="column-phase">
              <span className="phase-num">02</span>
              <span className="phase-name">Prototype</span>
            </div>
          </div>
          <div className="line"></div>
          <div className="line">
            <div className="column-phase">
              <span className="phase-num">03</span>
              <span className="phase-name">Launch</span>
            </div>
          </div>
          <div className="line">
            <div className="column-phase">
              <span className="phase-num">04</span>
              <span className="phase-name">Scale</span>
            </div>
          </div>
        </div>

        {/* Liquid Ether Fluid Simulation with Lusion Palette */}
        <div className="liquid-ether-bg" aria-hidden="true">
          <LiquidEther
            colors={['#000000', '#1A2FFB', '#071BDF', '#C1FF00', '#F0F1FA']}
            mouseForce={22}
            cursorSize={110}
            isViscous={false}
            viscous={30}
            iterationsViscous={32}
            iterationsPoisson={32}
            resolution={0.5}
            isBounce={false}
            autoDemo={true}
            autoSpeed={0.35}
            autoIntensity={2.0}
            takeoverDuration={0.25}
            autoResumeDelay={2500}
            autoRampDuration={0.6}
          />
        </div>

        {/* Three.js 3D Interactive Particle & Grid Backdrop */}
        <LusionHeroCanvas />

        {/* Hero Image Container with GSAP 3D Depth Tilt */}
        <div ref={heroImgContainerRef} className="hero-image-container">
          <img src={heroImg} alt="Muhammed Naseeb — AI Engineer (Naseeb Nex)" className="hero-image" />
          <OrbitalRing />
        </div>

        {/* Foreground Content Layer */}
        <section className="fg-layer" aria-label="Hero Introduction">
          <HeroContent />
        </section>
      </main>

      <Manifesto />
      <PixelTransition />
      <AboutMe />
      <Career />
      <Contact />
    </div>
  );
};
