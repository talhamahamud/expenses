import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAppContext } from '../context/AppContext';
import { AlertCircle } from 'lucide-react';

const Layout = () => {
  const { error } = useAppContext();

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        {error && (
          <div className="mb-6 p-4 bg-accent-danger bg-opacity-20 border border-accent-danger text-accent-danger rounded-md flex items-center gap-3 animate-fade-in">
            <AlertCircle size={24} />
            <div>
              <div className="font-bold">Sync Error</div>
              <div className="text-sm">{error}</div>
            </div>
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
