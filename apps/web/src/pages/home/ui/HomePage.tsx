import { Hero } from '../../../widgets/hero';
import { Manifesto } from '../../../widgets/manifesto';
import { About } from '../../../widgets/about';
import { HowIBuild } from '../../../widgets/how-i-build';
import { Career } from '../../../widgets/career';
import { Contact } from '../../../widgets/contact';
import { Navbar } from '../../../widgets/navbar';
import { SharedRobot } from '../../../widgets/shared-robot';

export const HomePage = () => {

  return (
    <div
      className="page-wrapper"
      style={{
        backgroundColor: 'var(--about-bg, var(--bg-dark, #000000))',
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <main className="app-container">
        <Navbar />
        <Hero />
      </main>

      <Manifesto />
      <About />
      <HowIBuild />
      <Career />
      <Contact />
      {/* ONE persistent lilpix robot: Hero -> Manifesto -> About */}
      <SharedRobot />
    </div>
  );
};
