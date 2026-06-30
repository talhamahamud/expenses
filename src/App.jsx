import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAppContext, AppProvider } from './context/AppContext';
import Login from './components/Login';
import Layout from './components/Layout';
// Import pages (we will create these next)
import MonthlyDashboard from './pages/MonthlyDashboard';
import YearlyDashboard from './pages/YearlyDashboard';
import DailyEntry from './pages/DailyEntry';
import CashManagement from './pages/CashManagement';
import DebtManager from './pages/DebtManager';
import Targets from './pages/Targets';

const AppRoutes = () => {
  const { auth, loading } = useAppContext();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-color">
        <div className="animate-spin h-12 w-12 border-4 border-accent-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!auth) {
    return <Login />;
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<MonthlyDashboard />} />
          <Route path="yearly" element={<YearlyDashboard />} />
          <Route path="entry" element={<DailyEntry />} />
          <Route path="cash" element={<CashManagement />} />
          <Route path="debts" element={<DebtManager />} />
          <Route path="targets" element={<Targets />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
};

const App = () => {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
};

export default App;
