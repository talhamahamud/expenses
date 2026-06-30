import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Receipt, 
  Wallet, 
  CreditCard, 
  Target, 
  LogOut,
  Activity
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const Sidebar = () => {
  const { logout, syncing } = useAppContext();

  const navItems = [
    { path: '/entry', icon: <Receipt size={20} />, label: 'Daily Entry' },
    { path: '/', icon: <LayoutDashboard size={20} />, label: 'Monthly Overview' },
    { path: '/cash', icon: <Wallet size={20} />, label: 'Income' },
    { path: '/debts', icon: <CreditCard size={20} />, label: 'Debt Manager' },
    { path: '/targets', icon: <Target size={20} />, label: 'Monthly Targets' },
    { path: '/yearly', icon: <CalendarDays size={20} />, label: 'Yearly Overview' },
  ];

  return (
    <aside className="sidebar">
      <div className="p-6 border-b border-glass-border">
        <h2 className="flex items-center gap-2 text-xl font-bold text-accent-primary mb-0">
          <Activity size={24} />
          ExpenseFlow
        </h2>
      </div>

      <nav className="flex-1 p-4 flex flex-col gap-2">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 500,
              transition: 'all 0.15s ease',
              backgroundColor: isActive ? 'rgba(255,255,255,0.95)' : 'transparent',
              color: isActive ? '#111' : '#ffffff',
              boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.3)' : 'none',
            })}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-glass-border">
        {syncing && (
          <div className="flex items-center gap-2 text-accent-warning text-sm mb-4 px-4">
            <div className="animate-spin h-4 w-4 border-2 border-accent-warning border-t-transparent rounded-full"></div>
            Syncing data...
          </div>
        )}
        <button 
          onClick={logout}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.75rem', 
            padding: '0.75rem 1rem', width: '100%', borderRadius: '6px', 
            color: '#ffffff', backgroundColor: 'transparent', 
            border: 'none', cursor: 'pointer', fontWeight: 500
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-danger)'}
          onMouseLeave={e => e.currentTarget.style.color = '#ffffff'}
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
