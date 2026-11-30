import { useState } from 'react';
import { ThemeProvider } from './shared/infrastructure/theme';
import { HomePage } from './pages/home';
import { Preloader } from './shared/infrastructure/components/Preloader';
import { CompanionSandbox } from './features/companion/CompanionSandbox';
import './styles/global.css';
import './styles/App.css';

function App() {
  const [loading, setLoading] = useState(true);
  const isSandbox = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('sandbox') === 'companion';

  if (isSandbox) {
    return <CompanionSandbox />;
  }

  return (
    <ThemeProvider>
      {loading && <Preloader onComplete={() => setLoading(false)} />}
      <HomePage />
    </ThemeProvider>
  );
}

export default App;
