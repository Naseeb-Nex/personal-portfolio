import { Manifesto } from '../../features/manifesto/infrastructure/components/Manifesto';
import { PixelTransition } from '../../shared/infrastructure/components/PixelTransition/PixelTransition';
import { AboutMe } from '../../features/about/infrastructure/components/AboutMe/AboutMe';
import { Career } from '../../features/career/infrastructure/components/Career';
import { Contact } from '../../features/contact/infrastructure/components/Contact';

export const HomePage = () => {
  return (
    <div className="page-wrapper" style={{ backgroundColor: '#040100', minHeight: '100vh' }}>
      <main
        className="app-container"
        style={{
          width: '100vw',
          height: '100vh',
          minHeight: '100vh',
          backgroundColor: '#000000',
          background: '#000000',
          position: 'relative',
          overflow: 'hidden',
          zIndex: 2,
        }}
      />

      <Manifesto />
      <PixelTransition />
      <AboutMe />
      <Career />
      <Contact />
    </div>
  );
};
