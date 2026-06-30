import React, { createContext, useState, useEffect, useContext } from 'react';
import { getDatabase, updateDatabase } from '../services/githubService';

const AppContext = createContext();

const initialDataStructure = {
  expenses: [],
  cash: {
    balance: 0,
    transactions: []
  },
  debts: [],
  targets: [],
  categories: ['Groceries', 'Utilities', 'Rent/Mortgage', 'Transportation', 'Dining Out', 'Entertainment', 'Healthcare', 'Shopping', 'Other'],
  persons: ['Self']
};

export const AppProvider = ({ children }) => {
  const [auth, setAuth] = useState(null);
  const [data, setData] = useState(initialDataStructure);
  const [sha, setSha] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(false);

  // Load auth from local storage on mount
  useEffect(() => {
    const savedAuth = localStorage.getItem('expense_auth');
    if (savedAuth) {
      setAuth(JSON.parse(savedAuth));
    } else {
      setLoading(false);
    }
  }, []);

  // Fetch data when auth changes
  useEffect(() => {
    if (auth) {
      fetchData();
    }
  }, [auth]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getDatabase(auth.token, auth.owner, auth.repo);
      if (result.data) {
        setData({ ...initialDataStructure, ...result.data });
        setSha(result.sha);
      } else {
        // Initialize DB if not exists
        await syncData(initialDataStructure, null, 'Initialize database');
        // syncData already sets the new sha, so we don't need to do it here
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch data');
      if (err.status === 401) {
        logout(); // Invalid token
      }
    } finally {
      setLoading(false);
    }
  };

  const syncData = async (newData, currentSha = sha, message = 'Update database') => {
    setSyncing(true);
    
    // Optimistic UI Update: apply changes instantly
    const previousData = data;
    setData(newData);
    
    try {
      const newSha = await updateDatabase(auth.token, auth.owner, auth.repo, newData, currentSha, message);
      setSha(newSha);
      return true;
    } catch (err) {
      console.error(err);
      // Revert optimistic update on failure
      setData(previousData);
      
      if (err.status === 409) {
        setError('Sync Conflict: The database was updated elsewhere. We have fetched the latest data—please try your action again!');
        fetchData(); // Recover by fetching the latest SHA and data
      } else {
        setError('Failed to sync data: ' + err.message);
      }
      return false;
    } finally {
      setSyncing(false);
    }
  };

  const login = async (token, owner, repo) => {
    setLoading(true);
    setError(null);
    try {
      // Quick verification that the token and repo are valid
      const { Octokit } = await import('octokit');
      const octokit = new Octokit({ auth: token });
      await octokit.rest.repos.get({ owner, repo });
      
      const authObj = { token, owner, repo };
      localStorage.setItem('expense_auth', JSON.stringify(authObj));
      setAuth(authObj);
    } catch (err) {
      console.error(err);
      setError('Login failed: ' + (err.status === 404 ? 'Repository not found. Did you create it?' : err.message));
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('expense_auth');
    setAuth(null);
    setData(initialDataStructure);
    setSha(null);
  };

  const addExpense = async (expense) => {
    // Determine if we need to add a new category or person
    const newCategories = data.categories || initialDataStructure.categories;
    const newPersons = data.persons || initialDataStructure.persons;
    
    let updatedCategories = [...newCategories];
    let updatedPersons = [...newPersons];
    let needsUpdate = false;

    if (!newCategories.includes(expense.field)) {
      updatedCategories.push(expense.field);
      needsUpdate = true;
    }
    
    if (!newPersons.includes(expense.person)) {
      updatedPersons.push(expense.person);
      needsUpdate = true;
    }

    const newData = {
      ...data,
      expenses: [...data.expenses, { ...expense, id: Date.now().toString() }],
      categories: updatedCategories,
      persons: updatedPersons
    };
    
    await syncData(newData, sha, `Add expense: ${expense.field}`);
  };

  const deleteExpense = async (id) => {
    const expenseToDelete = data.expenses.find(exp => exp.id === id);
    if (!expenseToDelete) return;
    
    const newData = {
      ...data,
      expenses: data.expenses.filter(exp => exp.id !== id)
    };
    await syncData(newData, sha, `Delete expense: ${expenseToDelete.field}`);
  };

  const addCashTransaction = async (transaction) => {
    const amount = parseFloat(transaction.amount);
    const newBalance = transaction.type === 'inflow' 
      ? data.cash.balance + amount 
      : data.cash.balance - amount;

    const newData = {
      ...data,
      cash: {
        balance: newBalance,
        transactions: [...data.cash.transactions, { ...transaction, id: Date.now().toString() }]
      }
    };
    await syncData(newData, sha, `Cash ${transaction.type}`);
  };

  const addDebt = async (debt) => {
    const newData = {
      ...data,
      debts: [...data.debts, { ...debt, paidAmount: 0, id: Date.now().toString() }]
    };
    await syncData(newData, sha, `Add debt: ${debt.person}`);
  };

  const payDebt = async (debtId, amount, debtPerson) => {
    const parsedAmount = parseFloat(amount);
    
    // Create the expense record for the payment
    const expense = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      person: 'Self',
      field: 'Debt Payment',
      amount: parsedAmount,
      notes: `Payment to ${debtPerson}`
    };

    // Ensure 'Debt Payment' category exists
    const newCategories = data.categories || initialDataStructure.categories;
    let updatedCategories = [...newCategories];
    if (!newCategories.includes(expense.field)) {
      updatedCategories.push(expense.field);
    }

    const newData = {
      ...data,
      expenses: [...data.expenses, expense],
      categories: updatedCategories,
      debts: data.debts.map(d => 
        d.id === debtId ? { ...d, paidAmount: (d.paidAmount || 0) + parsedAmount } : d
      )
    };
    await syncData(newData, sha, `Pay debt to ${debtPerson}`);
  };

  const setTargets = async (newTargets) => {
    const newData = { ...data, targets: newTargets };
    await syncData(newData, sha, 'Update targets');
  };

  const deletePerson = async (person) => {
    const pers = data.persons || initialDataStructure.persons;
    const newData = {
      ...data,
      persons: pers.filter(p => p !== person)
    };
    await syncData(newData, sha, `Delete person: ${person}`);
  };

  const deleteCategory = async (category) => {
    const cats = data.categories || initialDataStructure.categories;
    const newData = {
      ...data,
      categories: cats.filter(c => c !== category)
    };
    await syncData(newData, sha, `Delete category: ${category}`);
  };

  const addCategory = async (category) => {
    const cats = data.categories || initialDataStructure.categories;
    if (cats.includes(category)) return;
    const newData = {
      ...data,
      categories: [...cats, category]
    };
    await syncData(newData, sha, `Add category: ${category}`);
  };

  const addPerson = async (person) => {
    const pers = data.persons || initialDataStructure.persons;
    if (pers.includes(person)) return;
    const newData = {
      ...data,
      persons: [...pers, person]
    };
    await syncData(newData, sha, `Add person: ${person}`);
  };

  return (
    <AppContext.Provider value={{
      auth, data, loading, error, syncing,
      login, logout, fetchData,
      addExpense, deleteExpense, addCashTransaction, addDebt, payDebt, setTargets,
      deletePerson, deleteCategory, addCategory, addPerson
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
