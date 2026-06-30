import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Wallet, ArrowUpCircle, PlusCircle } from 'lucide-react';

const CashManagement = () => {
  const { data, addCashTransaction, syncing } = useAppContext();
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'inflow',
    amount: '',
    source: '',
    notes: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await addCashTransaction({
      date: formData.date,
      type: 'inflow',
      amount: parseFloat(formData.amount),
      source: formData.source,
      notes: formData.notes
    });
    setFormData({ ...formData, amount: '', source: '', notes: '' });
  };

  // Only inflow transactions
  const inflowTransactions = data.cash.transactions
    .filter(t => t.type === 'inflow')
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalInflows = inflowTransactions.reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-accent-success bg-opacity-20 rounded-md">
          <Wallet className="text-accent-success" />
        </div>
        <h1>Income</h1>
      </div>

      {/* Summary Stats Row */}
      <div className="mb-6">

        {/* Total Income */}
        <div className="glass-card flex items-center" style={{ gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(16,185,129,0.15)', borderRadius: '50%' }}>
            <ArrowUpCircle size={24} style={{ color: 'var(--accent-success)' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-secondary)' }}>Total Income</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-success)' }}>{totalInflows.toFixed(2)}</div>
          </div>
        </div>

      </div>

      {/* Add Income Form */}
      <div className="glass-card mb-6">
        <h2 className="text-xl mb-4">Add Income</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label>Date</label>
            <input
              type="date"
              value={formData.date}
              onChange={e => setFormData({...formData, date: e.target.value})}
              required
            />
          </div>
          <div>
            <label>Amount</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.amount}
              onChange={e => setFormData({...formData, amount: e.target.value})}
              placeholder="0.00"
              required
            />
          </div>
          <div>
            <label>Source</label>
            <input
              type="text"
              value={formData.source}
              onChange={e => setFormData({...formData, source: e.target.value})}
              placeholder="e.g., Salary, Freelance, Business"
              required
            />
          </div>
          <div>
            <label>Notes (Optional)</label>
            <input
              type="text"
              value={formData.notes}
              onChange={e => setFormData({...formData, notes: e.target.value})}
              placeholder="Any additional details..."
            />
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <button type="submit" className="btn btn-primary w-full" disabled={syncing}>
              <PlusCircle size={20} />
              {syncing ? 'Saving...' : 'Record Income'}
            </button>
          </div>
        </form>
      </div>

      {/* Income History */}
      <div className="glass-card">
        <h2 className="text-xl mb-4">Income History</h2>
        {inflowTransactions.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0' }}>
            No income recorded yet. Add your first income above!
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {inflowTransactions.map(tx => (
              <div
                key={tx.id}
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'var(--bg-input)',
                  borderRadius: '8px',
                  border: '1px solid var(--glass-border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <ArrowUpCircle size={20} style={{ color: 'var(--accent-success)', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>{tx.source}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {tx.date}{tx.notes && ` — ${tx.notes}`}
                    </div>
                  </div>
                </div>
                <div style={{ fontWeight: 700, color: 'var(--accent-success)', fontSize: '1.05rem' }}>
                  +{tx.amount.toFixed(2)}
                </div>
              </div>
            ))}

            {/* Total at the bottom */}
            <div style={{ marginTop: '0.5rem', padding: '0.75rem 1rem', backgroundColor: 'var(--bg-color)', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>Total Income</span>
                <span style={{ color: 'var(--accent-success)', fontWeight: 700 }}>+{totalInflows.toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default CashManagement;
