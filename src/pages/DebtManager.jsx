import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { CreditCard, PlusCircle, CheckCircle } from 'lucide-react';

// Each active debt card manages its own payment input independently
const DebtCard = ({ debt, onPay, syncing }) => {
  const [payAmount, setPayAmount] = useState('');
  const remaining = debt.amount - (debt.paidAmount || 0);
  const progress = Math.min(((debt.paidAmount || 0) / debt.amount) * 100, 100);

  const handlePay = async (e) => {
    e.preventDefault();
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) return;
    await onPay(debt.id, amount, debt.person);
    setPayAmount('');
  };

  return (
    <div style={{ padding: '1rem', backgroundColor: 'var(--bg-input)', borderRadius: '8px', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{debt.person}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{debt.reason} &bull; {debt.date}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, color: 'var(--accent-danger)' }}>{remaining.toFixed(2)} left</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>of {debt.amount.toFixed(2)}</div>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-color)', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
        <div style={{ height: '100%', width: `${progress}%`, backgroundColor: 'var(--accent-success)', borderRadius: '999px', transition: 'width 0.5s ease' }} />
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{progress.toFixed(0)}% paid</div>

      {/* Payment Form */}
      <form onSubmit={handlePay} style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          type="number"
          step="0.01"
          min="0.01"
          max={remaining}
          placeholder="Amount to pay..."
          value={payAmount}
          onChange={e => setPayAmount(e.target.value)}
          style={{ flex: 1, padding: '0.5rem 0.75rem', fontSize: '0.875rem', backgroundColor: 'var(--bg-color)', border: '1px solid var(--glass-border)', borderRadius: '6px', color: 'var(--text-primary)' }}
        />
        <button
          type="submit"
          disabled={syncing || !payAmount}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', fontSize: '0.875rem', backgroundColor: 'var(--bg-input)', border: '1px solid var(--glass-border)', borderRadius: '6px', color: 'var(--text-primary)', cursor: 'pointer', whiteSpace: 'nowrap', opacity: (syncing || !payAmount) ? 0.5 : 1 }}
        >
          <CheckCircle size={15} /> Pay
        </button>
      </form>
    </div>
  );
};

const DebtManager = () => {
  const { data, addDebt, payDebt, syncing } = useAppContext();
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    person: '',
    amount: '',
    reason: ''
  });

  const handleAddDebt = async (e) => {
    e.preventDefault();
    await addDebt({
      date: formData.date,
      person: formData.person,
      amount: parseFloat(formData.amount),
      reason: formData.reason
    });
    setFormData({ ...formData, amount: '', person: '', reason: '' });
  };

  const activeDebts = data.debts.filter(d => d.amount > (d.paidAmount || 0));
  const paidDebts = data.debts.filter(d => d.amount <= (d.paidAmount || 0));
  const totalOwed = activeDebts.reduce((acc, d) => acc + (d.amount - (d.paidAmount || 0)), 0);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-accent-warning bg-opacity-20 rounded-md">
          <CreditCard className="text-accent-warning" />
        </div>
        <h1>Debt Manager</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Total Owed Summary Card */}
        <div className="glass-card lg:col-span-1 flex flex-col items-center justify-center text-center" style={{ minHeight: '150px' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Total Debt Owed</div>
          <div style={{ fontSize: '2.8rem', fontWeight: 700, color: totalOwed > 0 ? 'var(--accent-danger)' : 'var(--accent-success)' }}>
            {totalOwed.toFixed(2)}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {activeDebts.length} active debt{activeDebts.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Add New Debt Form */}
        <div className="glass-card lg:col-span-2">
          <h2 className="text-xl mb-4">Record New Debt</h2>
          <form onSubmit={handleAddDebt} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label>Date</label>
              <input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            </div>
            <div>
              <label>Owed To (Person / Entity)</label>
              <input type="text" value={formData.person} onChange={e => setFormData({...formData, person: e.target.value})} placeholder="e.g., Alice" required />
            </div>
            <div>
              <label>Amount</label>
              <input type="number" step="0.01" min="0" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} placeholder="0.00" required />
            </div>
            <div>
              <label>Reason</label>
              <input type="text" value={formData.reason} onChange={e => setFormData({...formData, reason: e.target.value})} placeholder="e.g., Borrowed for groceries" required />
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="btn btn-primary w-full" disabled={syncing}>
                <PlusCircle size={20} />
                {syncing ? 'Saving...' : 'Add Debt'}
              </button>
            </div>
          </form>
        </div>

        {/* Active Debts List */}
        <div className="glass-card lg:col-span-3">
          <h2 className="text-xl mb-4">Active Debts</h2>
          {activeDebts.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0', fontSize: '1.1rem' }}>
              No active debts! 🎉
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeDebts.map(debt => (
                <DebtCard key={debt.id} debt={debt} onPay={payDebt} syncing={syncing} />
              ))}
            </div>
          )}
        </div>

        {/* Paid Debts History */}
        {paidDebts.length > 0 && (
          <div className="glass-card lg:col-span-3">
            <h2 className="text-xl mb-4">Paid Debts ✅</h2>
            <div className="flex flex-col gap-2">
              {paidDebts.map(debt => (
                <div key={debt.id} className="flex justify-between items-center p-3 bg-bg-input rounded-md border" style={{ opacity: 0.65 }}>
                  <div>
                    <div className="font-medium">{debt.person}</div>
                    <div className="text-sm text-text-secondary">{debt.reason} &bull; {debt.date}</div>
                  </div>
                  <div style={{ color: 'var(--accent-success)', fontWeight: 700 }}>
                    {debt.amount.toFixed(2)} — Fully Paid
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default DebtManager;
