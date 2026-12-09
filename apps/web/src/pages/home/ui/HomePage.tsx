import { Hero } from '../../../widgets/hero';
import { Manifesto } from '../../../widgets/manifesto';
import { SelectedWork } from '../../../widgets/selected-work';
import { PixelTransition } from '../../../shared/ui/PixelTransition';
import { AboutMe } from '../../../widgets/about';
import { Career } from '../../../widgets/career';
import { Contact } from '../../../widgets/contact';
import { Navbar } from '../../../widgets/navbar';
import { SharedRobot } from '../../../widgets/shared-robot';

export const HomePage = () => {

  return (
    <div
      className="page-wrapper"
      style={{
        backgroundColor: 'var(--bg-dark, #000000)',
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
      <SelectedWork />
      <PixelTransition />
      <AboutMe />
      <Career />
      <Contact />
      {/* ONE persistent lilpix robot: Hero -> Manifesto -> scrolls away */}
      <SharedRobot />
    </div>
  );
};
