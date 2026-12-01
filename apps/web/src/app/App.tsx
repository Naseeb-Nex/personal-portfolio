import { useState } from 'react';
import { HomePage } from '../pages/home';
import { Preloader } from '../shared/ui/Preloader';
import './styles/global.css';
import './styles/App.css';

function App() {
  const [loading, setLoading] = useState(true);

  return (
    <>
      {loading && <Preloader onComplete={() => setLoading(false)} />}
      <HomePage />
    </>
  );
}

export default App;
