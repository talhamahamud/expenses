import React, { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
  Tooltip as RechartsTooltip, BarChart, Bar, PieChart, Pie, Cell,
  Legend, AreaChart, Area, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, ComposedChart
} from 'recharts';
import { CalendarDays, TrendingUp, TrendingDown, Wallet, Target } from 'lucide-react';

const COLORS = [
  '#6366f1', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', 
  '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#eab308', 
  '#84cc16', '#22c55e', '#06b6d4', '#0ea5e9', '#a855f7', 
  '#d946ef', '#f43f5e', '#efb118', '#059669', '#4f46e5', 
  '#7c3aed', '#db2777', '#0284c7', '#c026d3'
];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ backgroundColor: 'var(--bg-surface-solid)', padding: '0.75rem 1rem', border: '1px solid var(--glass-border)', borderRadius: '8px', boxShadow: '0 8px 30px rgba(0,0,0,0.4)', fontSize: '0.85rem' }}>
        {label && <p style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.4rem' }}>{label}</p>}
        {payload.map((entry, i) => (
          <p key={i} style={{ color: entry.color || entry.fill, margin: '0.15rem 0' }}>
            {entry.name}: <strong>{typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const ChartCard = ({ title, subtitle, children, span = 1 }) => (
  <div className="glass-card" style={span === 2 ? { gridColumn: 'span 2' } : {}}>
    <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.2rem' }}>{title}</h3>
    {subtitle && <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>{subtitle}</p>}
    {!subtitle && <div style={{ marginBottom: '1rem' }} />}
    {children}
  </div>
);

const YearlyDashboard = () => {
  const { data } = useAppContext();

  const currentYear = new Date().getFullYear().toString();
  const currentMonthNum = new Date().getMonth() + 1;

  const yearlyExpenses = useMemo(() =>
    data.expenses.filter(exp => exp.date.startsWith(currentYear)),
  [data.expenses, currentYear]);

  const yearlyInflows = useMemo(() =>
    data.cash.transactions.filter(t => t.type === 'inflow' && t.date.startsWith(currentYear)),
  [data.cash.transactions, currentYear]);

  const totalYearly = yearlyExpenses.reduce((acc, exp) => acc + exp.amount, 0);
  const totalInflows = yearlyInflows.reduce((acc, t) => acc + t.amount, 0);
  const monthlyAverage = totalYearly / currentMonthNum;
  const projectedYear = monthlyAverage * 12;
  const netSavings = totalInflows - totalYearly;

  // ── Chart 1: Monthly Spending Trend (Area) ───────────────────────────
  const monthlyTrend = useMemo(() => {
    const map = {};
    MONTHS.forEach(m => { map[m] = { month: m, expenses: 0, income: 0 }; });
    yearlyExpenses.forEach(exp => {
      const idx = parseInt(exp.date.slice(5, 7)) - 1;
      map[MONTHS[idx]].expenses += exp.amount;
    });
    yearlyInflows.forEach(t => {
      const idx = parseInt(t.date.slice(5, 7)) - 1;
      map[MONTHS[idx]].income += t.amount;
    });
    return Object.values(map);
  }, [yearlyExpenses, yearlyInflows]);

  // ── Chart 2: Category Breakdown (Donut Pie) ──────────────────────────
  const categoryBreakdown = useMemo(() => {
    const map = yearlyExpenses.reduce((acc, exp) => {
      acc[exp.field] = (acc[exp.field] || 0) + exp.amount;
      return acc;
    }, {});
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [yearlyExpenses]);

  // ── Chart 3: Spending by Person (Horizontal Bar) ─────────────────────
  const personBreakdown = useMemo(() => {
    const map = yearlyExpenses.reduce((acc, exp) => {
      acc[exp.person] = (acc[exp.person] || 0) + exp.amount;
      return acc;
    }, {});
    return Object.entries(map).map(([person, amount]) => ({ person, amount })).sort((a, b) => b.amount - a.amount);
  }, [yearlyExpenses]);

  // ── Chart 4: Stacked Monthly by Category (top 5 cats) ───────────────
  const topCategories = categoryBreakdown.slice(0, 5).map(c => c.name);
  const stackedMonthly = useMemo(() => {
    return MONTHS.map((month, idx) => {
      const row = { month };
      const monthStr = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
      topCategories.forEach(cat => { row[cat] = 0; });
      yearlyExpenses
        .filter(e => e.date.startsWith(monthStr))
        .forEach(e => { if (topCategories.includes(e.field)) row[e.field] = (row[e.field] || 0) + e.amount; });
      return row;
    });
  }, [yearlyExpenses, topCategories, currentYear]);

  // ── Chart 5: Month-over-Month Change ────────────────────────────────
  const momChange = useMemo(() => {
    return monthlyTrend.map((m, i) => {
      const prev = i > 0 ? monthlyTrend[i - 1].expenses : 0;
      const change = prev > 0 ? ((m.expenses - prev) / prev) * 100 : 0;
      return { month: m.month, expenses: m.expenses, change: parseFloat(change.toFixed(1)) };
    });
  }, [monthlyTrend]);

  // ── Chart 6: Radar — Category spending balance ───────────────────────
  const radarData = useMemo(() => {
    return categoryBreakdown.slice(0, 8).map(c => ({
      category: c.name.length > 10 ? c.name.slice(0, 10) + '…' : c.name,
      amount: parseFloat(c.value.toFixed(2))
    }));
  }, [categoryBreakdown]);

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-accent-secondary bg-opacity-20 rounded-md">
          <CalendarDays className="text-accent-secondary" />
        </div>
        <h1>{currentYear} | Yearly Overview</h1>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="glass-card flex items-center" style={{ gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(239,68,68,0.15)', borderRadius: '50%', flexShrink: 0 }}>
            <TrendingDown size={22} style={{ color: 'var(--accent-danger)' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>Total Expenses</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-danger)' }}>{totalYearly.toFixed(0)}</div>
          </div>
        </div>

        <div className="glass-card flex items-center" style={{ gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(16,185,129,0.15)', borderRadius: '50%', flexShrink: 0 }}>
            <Wallet size={22} style={{ color: 'var(--accent-success)' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>Total Income</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-success)' }}>{totalInflows.toFixed(0)}</div>
          </div>
        </div>

        <div className="glass-card flex items-center" style={{ gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(99,102,241,0.15)', borderRadius: '50%', flexShrink: 0 }}>
            <TrendingUp size={22} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>Monthly Avg</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{monthlyAverage.toFixed(0)}</div>
          </div>
        </div>

        <div className="glass-card flex items-center" style={{ gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: netSavings >= 0 ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)', borderRadius: '50%', flexShrink: 0 }}>
            <Target size={22} style={{ color: netSavings >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>Net Savings</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: netSavings >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
              {netSavings >= 0 ? '+' : ''}{netSavings.toFixed(0)}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>

        {/* Chart 1: Income vs Expenses Area Chart — full width */}
        <ChartCard title="📈 Monthly Income vs Expenses" subtitle="Compare money in vs money out each month" span={2}>
          <div style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
                <XAxis dataKey="month" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => v} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Area type="monotone" dataKey="income" name="Income" fill="rgba(16,185,129,0.15)" stroke="var(--accent-success)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="expenses" name="Expenses" fill="rgba(239,68,68,0.12)" stroke="var(--accent-danger)" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Chart 2: Category Donut */}
        <ChartCard title="🍩 Expenses by Category" subtitle="Full-year spending distribution">
          <div style={{ height: '280px' }}>
            {categoryBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryBreakdown} cx="50%" cy="45%" innerRadius={55} outerRadius={90} paddingAngle={4} dataKey="value" nameKey="name">
                    {categoryBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />)}
                  </Pie>
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data</div>}
          </div>
        </ChartCard>

        {/* Chart 3: Person Horizontal Bar */}
        <ChartCard title="👤 Spending by Person" subtitle="Who spent the most this year">
          <div style={{ height: '280px' }}>
            {personBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={personBreakdown} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" horizontal={true} vertical={false} />
                  <XAxis type="number" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => v} />
                  <YAxis type="category" dataKey="person" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} width={75} />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Bar dataKey="amount" name="Spent" radius={[0, 6, 6, 0]} barSize={28}>
                    {personBreakdown.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data</div>}
          </div>
        </ChartCard>

        {/* Chart 4: Stacked Category per Month — full width */}
        <ChartCard title="📊 Monthly Spending by Top Categories" subtitle="How each category contributes to monthly expenses" span={2}>
          <div style={{ height: '280px' }}>
            {topCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stackedMonthly} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
                  <XAxis dataKey="month" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => v} />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  {topCategories.map((cat, i) => (
                    <Bar key={cat} dataKey={cat} stackId="a" fill={COLORS[i % COLORS.length]} radius={i === topCategories.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            ) : <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data</div>}
          </div>
        </ChartCard>

        {/* Chart 5: Month-over-Month Change */}
        <ChartCard title="📉 Month-over-Month Change" subtitle="% change in spending vs previous month">
          <div style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={momChange} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
                <XAxis dataKey="month" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => v} />
                <YAxis yAxisId="right" orientation="right" stroke="#9ba1a6" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar yAxisId="left" dataKey="expenses" name="Expenses" fill="rgba(99,102,241,0.5)" radius={[4, 4, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="change" name="MoM Change (%)" stroke="var(--accent-warning)" strokeWidth={2} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Chart 6: Radar — Category Balance */}
        <ChartCard title="🕸️ Spending Pattern Radar" subtitle="Visual balance across spending categories">
          <div style={{ height: '280px' }}>
            {radarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="category" stroke="#9ba1a6" fontSize={11} />
                  <PolarRadiusAxis stroke="rgba(255,255,255,0.1)" fontSize={10} tickFormatter={v => v} />
                  <Radar name="Yearly Spending" dataKey="amount" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.2} />
                  <RechartsTooltip content={<CustomTooltip />} />
                </RadarChart>
              </ResponsiveContainer>
            ) : <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data</div>}
          </div>
        </ChartCard>

      </div>
    </div>
  );
};

export default YearlyDashboard;
