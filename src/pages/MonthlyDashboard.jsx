import React, { useMemo, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line
} from 'recharts';
import { LayoutDashboard, Wallet, TrendingDown, Calendar, ArrowUpCircle, ChevronLeft, ChevronRight, Printer } from 'lucide-react';

const COLORS = [
  '#6366f1', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', 
  '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#eab308', 
  '#84cc16', '#22c55e', '#06b6d4', '#0ea5e9', '#a855f7', 
  '#d946ef', '#f43f5e', '#efb118', '#059669', '#4f46e5', 
  '#7c3aed', '#db2777', '#0284c7', '#c026d3'
];

const MonthlyDashboard = () => {
  const { data } = useAppContext();

  const [targetDate, setTargetDate] = useState(new Date());

  const currentMonthStr = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthName = targetDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
  
  // If the target month is the current real-world month, use today's date for average.
  // Otherwise, use the total days in that month.
  const now = new Date();
  const isCurrentMonth = targetDate.getFullYear() === now.getFullYear() && targetDate.getMonth() === now.getMonth();
  const currentDay = isCurrentMonth ? now.getDate() : daysInMonth;

  const handlePrevMonth = () => {
    setTargetDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setTargetDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // 1. Core Calculations
  const monthlyExpenses = useMemo(() => 
    data.expenses.filter(exp => exp.date.startsWith(currentMonthStr)),
  [data.expenses, currentMonthStr]);

  const monthlyInflows = useMemo(() => 
    data.cash.transactions.filter(t => t.type === 'inflow' && t.date.startsWith(currentMonthStr)),
  [data.cash.transactions, currentMonthStr]);

  const totalExpenses = monthlyExpenses.reduce((acc, exp) => acc + exp.amount, 0);
  const totalIncome = monthlyInflows.reduce((acc, t) => acc + t.amount, 0);
  const averageDaily = totalExpenses / currentDay;
  const cashInHand = totalIncome - totalExpenses;

  // 2. Table Data: Expenses by Category & Budget vs Actual Chart Data
  const categories = data.categories || [];
  const categoryStats = useMemo(() => {
    return categories.map(cat => {
      const spent = monthlyExpenses.filter(e => e.field === cat).reduce((s, e) => s + e.amount, 0);
      const target = data.targets?.find(t => t.field === cat)?.amount || 0;
      return { category: cat, spent, budget: target };
    }).filter(c => c.spent > 0 || c.budget > 0).sort((a, b) => b.spent - a.spent);
  }, [categories, monthlyExpenses, data.targets]);

  // 3. Table Data: Spending by Person
  const personStats = useMemo(() => {
    const persons = data.persons || [];
    return persons.map(person => {
      const spent = monthlyExpenses.filter(e => e.person === person).reduce((s, e) => s + e.amount, 0);
      const share = totalExpenses > 0 ? (spent / totalExpenses) * 100 : 0;
      return { person, spent, share };
    }).filter(p => p.spent > 0).sort((a, b) => b.spent - a.spent);
  }, [data.persons, monthlyExpenses, totalExpenses]);

  // 4. Table Data: Cashflow Summary
  const cashflowData = monthlyInflows;

  // 5. Table Data: Debt Summary
  const activeDebts = data.debts.filter(d => d.amount > d.paidAmount).map(d => ({
    to: d.person,
    amount: d.amount - d.paidAmount
  }));
  const totalDebt = activeDebts.reduce((s, d) => s + d.amount, 0);

  // Chart Data: Daily Spending
  const dailySpending = useMemo(() => {
    const map = {};
    for (let i = 1; i <= daysInMonth; i++) {
      const dayStr = `${currentMonthStr}-${String(i).padStart(2, '0')}`;
      map[dayStr] = 0;
    }
    monthlyExpenses.forEach(exp => {
      if (map[exp.date] !== undefined) {
        map[exp.date] += exp.amount;
      }
    });
    return Object.entries(map).map(([date, amount]) => ({
      date: date.slice(8, 10),
      amount
    }));
  }, [monthlyExpenses, currentMonthStr, daysInMonth]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-bg-surface-solid p-3 border border-glass-border rounded-md shadow-xl text-sm">
          <p className="font-bold text-text-primary mb-1">{label || payload[0].name}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color || entry.fill }}>
              {entry.name}: {entry.value.toFixed(2)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-accent-primary bg-opacity-20 rounded-md">
          <LayoutDashboard className="text-accent-primary" />
        </div>
        <h1>{currentMonthName} | Expenses Dashboard</h1>
      </div>

      {/* 1. Summary Line */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="glass-card flex items-center p-4">
          <div className="p-3 bg-accent-danger bg-opacity-20 rounded-full mr-4 text-accent-danger">
            <TrendingDown size={24} />
          </div>
          <div>
            <div className="text-sm text-text-secondary">Total Expenses</div>
            <div className="text-2xl font-bold">{totalExpenses.toFixed(2)}</div>
          </div>
        </div>
        
        <div className="glass-card flex items-center p-4">
          <div className="p-3 bg-accent-success bg-opacity-20 rounded-full mr-4 text-accent-success">
            <ArrowUpCircle size={24} />
          </div>
          <div>
            <div className="text-sm text-text-secondary">Total Income</div>
            <div className="text-2xl font-bold">{totalIncome.toFixed(2)}</div>
          </div>
        </div>

        <div className="glass-card flex items-center p-4">
          <div className="p-3 bg-accent-primary bg-opacity-20 rounded-full mr-4 text-accent-primary">
            <Wallet size={24} />
          </div>
          <div>
            <div className="text-sm text-text-secondary">Cash in Hand</div>
            <div className="text-2xl font-bold">{cashInHand.toFixed(2)}</div>
          </div>
        </div>

        <div className="glass-card flex items-center p-4">
          <div className="p-3 bg-accent-info bg-opacity-20 rounded-full mr-4 text-accent-info">
            <Calendar size={24} />
          </div>
          <div>
            <div className="text-sm text-text-secondary">Daily Avg Spending</div>
            <div className="text-2xl font-bold">{averageDaily.toFixed(2)}</div>
          </div>
        </div>
      </div>

      {/* Tables Section */}
      <div className="flex flex-col gap-6 mb-8">
        
        {/* 2. Expenses by Category Table */}
        <div className="glass-card overflow-hidden flex flex-col">
          <h2 className="text-xl mb-4">Expenses by Category</h2>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-glass-border text-text-secondary text-sm">
                  <th className="pb-2 font-medium">Category</th>
                  <th className="pb-2 font-medium">Spent</th>
                  <th className="pb-2 font-medium">Budget</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {categoryStats.length === 0 ? (
                  <tr><td colSpan="4" className="py-4 text-center text-muted">No data</td></tr>
                ) : categoryStats.map((stat, i) => {
                  const isOver = stat.budget > 0 && stat.spent > stat.budget;
                  const diff = Math.abs(stat.spent - stat.budget);
                  return (
                    <tr key={i} className="border-b border-glass-border border-opacity-50">
                      <td className="py-3">{stat.category}</td>
                      <td className="py-3">{stat.spent.toFixed(2)}</td>
                      <td className="py-3 text-text-secondary">{stat.budget ? `${stat.budget.toFixed(2)}` : '—'}</td>
                      <td className="py-3">
                        {stat.budget === 0 ? <span className="text-text-muted">—</span> : 
                         isOver ? <span className="text-accent-danger font-bold">Over (+{diff.toFixed(2)})</span> : 
                         <span className="text-accent-success">OK (-{diff.toFixed(2)})</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Spending by Person Table */}
        <div className="glass-card overflow-hidden flex flex-col">
          <h2 className="text-xl mb-4">Spending by Person</h2>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-glass-border text-text-secondary text-sm">
                  <th className="pb-2 font-medium">Person</th>
                  <th className="pb-2 font-medium">Amount</th>
                  <th className="pb-2 font-medium">Share (%)</th>
                </tr>
              </thead>
              <tbody>
                {personStats.length === 0 ? (
                  <tr><td colSpan="3" className="py-4 text-center text-muted">No data</td></tr>
                ) : personStats.map((stat, i) => (
                  <tr key={i} className="border-b border-glass-border border-opacity-50">
                    <td className="py-3">{stat.person}</td>
                    <td className="py-3">{stat.spent.toFixed(2)}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-10">{stat.share.toFixed(1)}%</span>
                        <div className="flex-1 bg-bg-input h-2 rounded-full overflow-hidden">
                          <div className="bg-accent-secondary h-full" style={{ width: `${stat.share}%` }}></div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 4. Cashflow Summary Table */}
        <div className="glass-card overflow-hidden flex flex-col">
          <h2 className="text-xl mb-4">Cashflow Summary</h2>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse mb-4">
              <thead>
                <tr className="border-b border-glass-border text-text-secondary text-sm">
                  <th className="pb-2 font-medium">Income Source</th>
                  <th className="pb-2 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {cashflowData.length === 0 ? (
                  <tr><td colSpan="2" className="py-4 text-center text-muted">No income recorded</td></tr>
                ) : cashflowData.map((t, i) => (
                  <tr key={i} className="border-b border-glass-border border-opacity-50">
                    <td className="py-3">{t.source}</td>
                    <td className="py-3 text-right text-accent-success">+{t.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {cashflowData.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 0', borderTop: '1px solid var(--glass-border)', marginTop: '0.25rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Total Income</span>
                <span style={{ fontWeight: 700, color: 'var(--accent-success)', fontSize: '1.05rem' }}>+{totalIncome.toFixed(2)}</span>
              </div>
            )}
          </div>

        </div>

        {/* 5. Debt Summary Table */}
        <div className="glass-card overflow-hidden flex flex-col">
          <h2 className="text-xl mb-4">Debt Summary</h2>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse mb-4">
              <thead>
                <tr className="border-b border-glass-border text-text-secondary text-sm">
                  <th className="pb-2 font-medium">Debt To</th>
                  <th className="pb-2 font-medium text-right">Amount Remaining</th>
                </tr>
              </thead>
              <tbody>
                {activeDebts.length === 0 ? (
                  <tr><td colSpan="2" className="py-4 text-center text-muted">No active debts</td></tr>
                ) : activeDebts.map((d, i) => (
                  <tr key={i} className="border-b border-glass-border border-opacity-50">
                    <td className="py-3">{d.to}</td>
                    <td className="py-3 text-right text-accent-danger">{d.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-glass-border pt-4">
            <div className="flex justify-between text-xl">
              <span className="text-text-secondary">Total Debt:</span>
              <span className="text-accent-danger font-bold">{totalDebt.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Graphs Section (4 Visualizations) */}
      <h2 className="text-2xl mb-6 font-bold">Visual Analytics</h2>
      <div className="flex flex-col gap-6">
        
        {/* Graph 1: Expenses by Category */}
        <div className="glass-card">
          <h3 className="text-lg mb-4">Expenses by Category</h3>
          <div className="w-full" style={{ height: '300px' }}>
            {categoryStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryStats} cx="50%" cy="45%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="spent" nameKey="category">
                    {categoryStats.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(0,0,0,0)" />)}
                  </Pie>
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="h-full flex items-center justify-center text-muted">No data</div>}
          </div>
        </div>

        {/* Graph 2: Spending by Person */}
        <div className="glass-card">
          <h3 className="text-lg mb-4">Spending by Person</h3>
          <div className="w-full" style={{ height: '300px' }}>
            {personStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={personStats} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" horizontal={true} vertical={false} />
                  <XAxis type="number" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} tickFormatter={val => val} />
                  <YAxis type="category" dataKey="person" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} width={80} />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                  <Bar dataKey="spent" name="Spent" fill="var(--accent-secondary)" radius={[0, 4, 4, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="h-full flex items-center justify-center text-muted">No data</div>}
          </div>
        </div>

        {/* Graph 3: Budget vs Actual */}
        <div className="glass-card">
          <h3 className="text-lg mb-4">Budget vs Actual (All Categories)</h3>
          <div className="w-full" style={{ height: '350px' }}>
            {categoryStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryStats} margin={{ top: 10, right: 10, left: -20, bottom: categoryStats.length > 5 ? 60 : 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis dataKey="category" stroke="#9ba1a6" fontSize={11} tickLine={false} axisLine={false} angle={categoryStats.length > 5 ? -35 : 0} textAnchor={categoryStats.length > 5 ? 'end' : 'middle'} interval={0} />
                  <YAxis stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} tickFormatter={val => val} />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                  <Bar dataKey="spent" name="Actual Spent" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="budget" name="Budget Limit" fill="#3b82f6" opacity={0.5} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="h-full flex items-center justify-center text-muted">No data</div>}
          </div>
        </div>

        {/* Graph 4: Daily Spending */}
        <div className="glass-card">
          <h3 className="text-lg mb-4">Daily Spending Trend</h3>
          <div className="w-full" style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailySpending} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                <XAxis dataKey="date" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} width={45} tickFormatter={val => val} />
                <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }} />
                <Line type="monotone" dataKey="amount" name="Spent" stroke="var(--accent-info)" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 print:hidden">
        <div className="flex items-center gap-2">
          <button onClick={handlePrevMonth} className="btn btn-secondary flex items-center gap-2">
            <ChevronLeft size={18} />
            Previous Month
          </button>
          {!isCurrentMonth && (
            <button onClick={handleNextMonth} className="btn btn-secondary flex items-center gap-2">
              Next Month
              <ChevronRight size={18} />
            </button>
          )}
        </div>
        
        <button onClick={() => window.print()} className="btn btn-primary flex items-center gap-2">
          <Printer size={18} />
          Download as PDF / Print
        </button>
      </div>

    </div>
  );
};

export default MonthlyDashboard;
