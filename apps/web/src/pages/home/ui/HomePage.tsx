import { Hero } from '../../../widgets/hero';
import { Manifesto } from '../../../widgets/manifesto';
import { About } from '../../../widgets/about';
import { HowIBuild } from '../../../widgets/how-i-build';
import { Skills } from '../../../widgets/skills';
import { Experience } from '../../../widgets/experience';
import { Contact } from '../../../widgets/contact';
import { Navbar } from '../../../widgets/navbar';
import { SharedRobot } from '../../../widgets/shared-robot';
import { PixelTransition } from '../../../shared/ui';

export const HomePage = () => {

  return (
    <div
      className="page-wrapper"
      style={{
        backgroundColor: 'var(--bg-dark, #000000)',
        minHeight: '100vh',
        position: 'relative',
        overflowX: 'clip',
      }}
    >
      <main className="app-container">
        <Navbar />
        <Hero />
      </main>

      <Manifesto />
      <About />
      <PixelTransition color="#000000" backgroundColor="transparent" overlapNext scrollEnd="bottom top" />
      <HowIBuild />
      <Skills />
      <Experience />
      <Contact />
      {/* ONE persistent lilpix robot: Hero -> Manifesto -> About */}
      <SharedRobot />
    </div>
  );
};
