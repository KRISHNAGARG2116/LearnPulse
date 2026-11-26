import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AiTaskProvider } from './context/AiTaskContext';
import { AppRoutes } from './routes';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AiTaskProvider>
          <AppRoutes />
        </AiTaskProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
