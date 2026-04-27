import React, { useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { AppProvider } from './store/AppContext';
import { router } from './routes';

export default function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  );
}
