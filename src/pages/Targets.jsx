import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Target, Save } from 'lucide-react';

const Targets = () => {
  const { data, setTargets, syncing } = useAppContext();
  
  const categories = data.categories || ['Groceries', 'Utilities', 'Rent/Mortgage', 'Transportation', 'Dining Out', 'Entertainment', 'Healthcare', 'Shopping', 'Other'];

  // Initialize local state with existing targets or defaults
  const initialTargetsState = categories.reduce((acc, field) => {
    const existing = data.targets?.find(t => t.field === field);
    acc[field] = existing ? existing.amount : '';
    return acc;
  }, {});

  const [targetValues, setTargetValues] = useState(initialTargetsState);

  // Update target values if categories change (e.g. initial load)
  useEffect(() => {
    setTargetValues(prev => {
      const updated = { ...prev };
      categories.forEach(field => {
        if (updated[field] === undefined) {
          const existing = data.targets?.find(t => t.field === field);
          updated[field] = existing ? existing.amount : '';
        }
      });
      return updated;
    });
  }, [categories, data.targets]);

  const handleSave = async () => {
    const newTargets = Object.entries(targetValues)
      .filter(([_, amount]) => amount !== '' && amount !== '0')
      .map(([field, amount]) => ({ field, amount: parseFloat(amount) }));
    
    await setTargets(newTargets);
  };

  // Calculate current month's expenses per field
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  
  const currentExpenses = data.expenses
    .filter(exp => exp.date.startsWith(currentMonth))
    .reduce((acc, exp) => {
      acc[exp.field] = (acc[exp.field] || 0) + exp.amount;
      return acc;
    }, {});

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-accent-info bg-opacity-20 rounded-md">
          <Target className="text-accent-info" />
        </div>
        <h1>Monthly Targets</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Set Targets Card */}
        <div className="glass-card lg:col-span-1 h-fit">
          <h2 className="text-xl mb-4">Set Limits</h2>
          <div className="flex flex-col gap-3">
            {categories.map(field => (
              <div key={field}>
                <label className="text-sm">{field}</label>
                <input 
                  type="number" 
                  step="1"
                  min="0"
                  value={targetValues[field] !== undefined ? targetValues[field] : ''} 
                  onChange={e => setTargetValues({...targetValues, [field]: e.target.value})} 
                  placeholder="No limit" 
                  className="py-1 px-2 mt-1"
                />
              </div>
            ))}
            <button 
              onClick={handleSave} 
              className="btn btn-primary mt-4 w-full"
              disabled={syncing}
            >
              <Save size={20} />
              {syncing ? 'Saving...' : 'Save Targets'}
            </button>
          </div>
        </div>

        {/* Progress Card */}
        <div className="glass-card lg:col-span-2">
          <h2 className="text-xl mb-4">Current Month Progress</h2>
          <p className="text-muted mb-6">Tracking your spending against limits for {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}.</p>
          
          {data.targets && data.targets.length > 0 ? (
            <div className="flex flex-col gap-6">
              {data.targets.map(target => {
                const spent = currentExpenses[target.field] || 0;
                const limit = target.amount;
                const percentage = Math.min((spent / limit) * 100, 100);
                const isOver = spent > limit;
                
                return (
                  <div key={target.field}>
                    <div className="flex justify-between items-end mb-1">
                      <span className="font-medium">{target.field}</span>
                      <span className="text-sm">
                        <span className={isOver ? 'text-accent-danger font-bold' : 'text-text-primary'}>
                          {spent.toFixed(2)}
                        </span>
                        <span className="text-text-muted"> / {limit.toFixed(2)}</span>
                      </span>
                    </div>
                    <div className="w-full bg-bg-input rounded-full h-3 border border-glass-border overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${isOver ? 'bg-accent-danger' : percentage > 80 ? 'bg-accent-warning' : 'bg-accent-success'}`} 
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                    {isOver && (
                      <div className="text-xs text-accent-danger mt-1">Exceeded limit by {(spent - limit).toFixed(2)}!</div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-muted">
              <Target className="mx-auto h-12 w-12 opacity-20 mb-3" />
              <p>No targets set yet. Set some limits on the left to start tracking!</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Targets;
