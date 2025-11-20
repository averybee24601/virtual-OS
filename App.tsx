import React from 'react';
import { OSProvider } from './contexts/OSContext';
import { Desktop } from './components/Desktop';

const App: React.FC = () => {
  return (
    <OSProvider>
      <Desktop />
    </OSProvider>
  );
};

export default App;
