import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { PlusCircle, Receipt, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

// Collapsible manage panel shown below each dropdown
const ManagePanel = ({ label, items, onDelete, syncing }) => {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ marginTop: '0.35rem' }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
          fontSize: '0.75rem', color: 'var(--text-muted)',
          background: 'none', border: 'none', cursor: 'pointer',
          padding: '0.1rem 0', fontFamily: 'inherit',
          letterSpacing: '0.01em',
        }}
      >
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        Manage {label}s
      </button>

      {open && (
        <div style={{
          marginTop: '0.3rem',
          backgroundColor: 'var(--bg-color)',
          border: '1px solid var(--glass-border)',
          borderRadius: '8px',
          overflow: 'hidden',
        }}>
          {items.length === 0 ? (
            <div style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              No {label.toLowerCase()}s added yet.
            </div>
          ) : items.map((item, i) => (
            <div
              key={item}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0.4rem 0.75rem',
                borderBottom: i < items.length - 1 ? '1px solid var(--glass-border)' : 'none',
              }}
            >
              <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{item}</span>
              <button
                type="button"
                onClick={() => onDelete(item)}
                disabled={syncing}
                title={`Remove "${item}"`}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-muted)', padding: '0.2rem',
                  borderRadius: '4px', display: 'flex', alignItems: 'center',
                  flexShrink: 0,
                }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-danger)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const DailyEntry = () => {
  const { data, addExpense, deleteExpense, deletePerson, deleteCategory, addCategory, addPerson, syncing } = useAppContext();

  const globalCategories = data.categories || ['Groceries', 'Utilities', 'Rent/Mortgage', 'Transportation', 'Dining Out', 'Entertainment', 'Healthcare', 'Shopping', 'Other'];
  const globalPersons = data.persons || ['Self'];

  const [localCategories, setLocalCategories] = useState(globalCategories);
  const [localPersons, setLocalPersons] = useState(globalPersons);

  useEffect(() => {
    setLocalCategories(globalCategories);
    setLocalPersons(globalPersons);
  }, [data.categories, data.persons]);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    person: globalPersons.length > 0 ? globalPersons[0] : '',
    field: globalCategories.length > 0 ? globalCategories[0] : '',
    amount: '',
    notes: ''
  });

  const [showNewPersonInput, setShowNewPersonInput] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');

  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const handlePersonChange = (e) => {
    const value = e.target.value;
    if (value === 'ADD_NEW') {
      setShowNewPersonInput(true);
    } else {
      setShowNewPersonInput(false);
      setFormData(f => ({ ...f, person: value }));
    }
  };

  const handleFieldChange = (e) => {
    const value = e.target.value;
    if (value === 'ADD_NEW') {
      setShowNewCategoryInput(true);
    } else {
      setShowNewCategoryInput(false);
      setFormData(f => ({ ...f, field: value }));
    }
  };

  const handleDeletePerson = async (person) => {
    await deletePerson(person);
    setLocalPersons(prev => prev.filter(p => p !== person));
    if (formData.person === person) {
      const remaining = localPersons.filter(p => p !== person);
      setFormData(f => ({ ...f, person: remaining[0] || '' }));
    }
  };

  const handleDeleteCategory = async (category) => {
    await deleteCategory(category);
    setLocalCategories(prev => prev.filter(c => c !== category));
    if (formData.field === category) {
      const remaining = localCategories.filter(c => c !== category);
      setFormData(f => ({ ...f, field: remaining[0] || '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    let effectivePerson = formData.person;
    if (showNewPersonInput && newPersonName.trim()) {
      effectivePerson = newPersonName.trim();
      if (!localPersons.includes(effectivePerson)) {
        setLocalPersons(prev => [...prev, effectivePerson]);
        await addPerson(effectivePerson);
      }
      setShowNewPersonInput(false);
      setNewPersonName('');
    }

    let effectiveField = formData.field;
    if (showNewCategoryInput && newCategoryName.trim()) {
      effectiveField = newCategoryName.trim();
      if (!localCategories.includes(effectiveField)) {
        setLocalCategories(prev => [...prev, effectiveField]);
        await addCategory(effectiveField);
      }
      setShowNewCategoryInput(false);
      setNewCategoryName('');
    }

    if (!effectiveField || !effectivePerson) return;

    await addExpense({
      date: formData.date,
      person: effectivePerson,
      field: effectiveField,
      amount: parseFloat(formData.amount),
      notes: formData.notes
    });

    setFormData(f => ({ ...f, amount: '', notes: '', person: effectivePerson, field: effectiveField }));
  };

  const today = new Date().toISOString().split('T')[0];
  const recentExpenses = [...data.expenses]
    .filter(exp => exp.date === today)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-accent-primary bg-opacity-20 rounded-md">
          <Receipt className="text-accent-primary" />
        </div>
        <h1>Daily Expense Entry</h1>
      </div>

      <div className="flex flex-col gap-6">
        {/* Entry Form */}
        <div className="glass-card h-fit">
          <h2 className="text-xl mb-4">New Expense</h2>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">

            <div className="grid grid-cols-2 gap-4">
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
                <label>Person (Family Member)</label>
                <select 
                  value={showNewPersonInput ? 'ADD_NEW' : formData.person} 
                  onChange={handlePersonChange} 
                  required
                >
                  <option value="" disabled>Select a person...</option>
                  {localPersons.map(p => <option key={p} value={p}>{p}</option>)}
                  <option value="ADD_NEW">+ Add New Person...</option>
                </select>
                
                {showNewPersonInput ? (
                  <div className="flex gap-2 mt-2" style={{ alignItems: 'center' }}>
                    <input 
                      type="text" 
                      placeholder="New person name"
                      value={newPersonName}
                      onChange={e => setNewPersonName(e.target.value)}
                      style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-input)' }}
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const trimmed = newPersonName.trim();
                          if (trimmed) {
                            if (!localPersons.includes(trimmed)) {
                              setLocalPersons(prev => [...prev, trimmed]);
                              await addPerson(trimmed);
                            }
                            setFormData(f => ({ ...f, person: trimmed }));
                            setShowNewPersonInput(false);
                            setNewPersonName('');
                          }
                        }
                      }}
                      autoFocus
                    />
                    <button 
                      type="button" 
                      className="btn btn-primary"
                      onClick={async () => {
                         const trimmed = newPersonName.trim();
                         if (trimmed) {
                           if (!localPersons.includes(trimmed)) {
                             setLocalPersons(prev => [...prev, trimmed]);
                             await addPerson(trimmed);
                           }
                           setFormData(f => ({ ...f, person: trimmed }));
                           setShowNewPersonInput(false);
                           setNewPersonName('');
                         }
                      }}
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      className="btn"
                      style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--glass-border)' }}
                      onClick={() => {
                        setShowNewPersonInput(false);
                        setNewPersonName('');
                        setFormData(f => ({ ...f, person: localPersons[0] || '' }));
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <ManagePanel label="Person" items={localPersons} onDelete={handleDeletePerson} syncing={syncing} />
                )}
              </div>
            </div>

            <div>
              <label>Field / Category</label>
              <select 
                value={showNewCategoryInput ? 'ADD_NEW' : formData.field} 
                onChange={handleFieldChange} 
                required
              >
                <option value="" disabled>Select a category...</option>
                {localCategories.map(f => <option key={f} value={f}>{f}</option>)}
                <option value="ADD_NEW">+ Add New Category...</option>
              </select>
              
              {showNewCategoryInput ? (
                <div className="flex gap-2 mt-2" style={{ alignItems: 'center' }}>
                  <input 
                    type="text" 
                    placeholder="New category name"
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                    style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-input)' }}
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const trimmed = newCategoryName.trim();
                        if (trimmed) {
                          if (!localCategories.includes(trimmed)) {
                            setLocalCategories(prev => [...prev, trimmed]);
                            await addCategory(trimmed);
                          }
                          setFormData(f => ({ ...f, field: trimmed }));
                          setShowNewCategoryInput(false);
                          setNewCategoryName('');
                        }
                      }
                    }}
                    autoFocus
                  />
                  <button 
                    type="button" 
                    className="btn btn-primary"
                    onClick={async () => {
                       const trimmed = newCategoryName.trim();
                       if (trimmed) {
                         if (!localCategories.includes(trimmed)) {
                           setLocalCategories(prev => [...prev, trimmed]);
                           await addCategory(trimmed);
                         }
                         setFormData(f => ({ ...f, field: trimmed }));
                         setShowNewCategoryInput(false);
                         setNewCategoryName('');
                       }
                    }}
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--glass-border)' }}
                    onClick={() => {
                      setShowNewCategoryInput(false);
                      setNewCategoryName('');
                      setFormData(f => ({ ...f, field: localCategories[0] || '' }));
                    }}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <ManagePanel label="Category" items={localCategories} onDelete={handleDeleteCategory} syncing={syncing} />
              )}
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
              <label>Notes (Optional)</label>
              <input
                type="text"
                value={formData.notes}
                onChange={e => setFormData({...formData, notes: e.target.value})}
                placeholder="Details about this expense"
              />
            </div>

            <button type="submit" className="btn btn-primary mt-2" disabled={syncing}>
              <PlusCircle size={20} />
              {syncing ? 'Saving...' : 'Add Expense'}
            </button>
          </form>
        </div>

        {/* Recent Entries */}
        <div className="glass-card">
          <h2 className="text-xl mb-4">Recent Entries</h2>
          {recentExpenses.length === 0 ? (
            <p className="text-muted">No expenses recorded yet.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {recentExpenses.map(exp => (
                <div
                  key={exp.id}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '0.75rem', backgroundColor: 'var(--bg-input)',
                    borderRadius: '8px', border: '1px solid var(--glass-border)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {exp.field}
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 400, marginLeft: '0.5rem' }}>
                        {exp.person}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {exp.date}{exp.notes && ` — ${exp.notes}`}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ color: 'var(--accent-danger)', fontWeight: 700 }}>-{exp.amount.toFixed(2)}</div>
                    <button
                      type="button"
                      onClick={() => deleteExpense(exp.id)}
                      disabled={syncing}
                      title="Delete expense"
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: 'var(--text-muted)', padding: '0.25rem',
                        borderRadius: '4px', display: 'flex', alignItems: 'center'
                      }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-danger)'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DailyEntry;
