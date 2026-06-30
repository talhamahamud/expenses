import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Database, Lock } from 'lucide-react';

const Login = () => {
  const { login, loading, error } = useAppContext();
  const [token, setToken] = useState('');
  const [owner, setOwner] = useState('');
  const [repo, setRepo] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    login(token, owner, repo);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-color">
      <div className="glass-card w-full max-w-md animate-fade-in">
        <div className="flex flex-col items-center mb-6">
          <div className="p-3 bg-accent-primary bg-opacity-20 rounded-full mb-4">
            <Lock className="w-8 h-8 text-accent-primary" />
          </div>
          <h2 className="text-center">Secure Login</h2>
          <p className="text-muted text-center mt-2">
            Enter your GitHub details to access your private database.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-accent-danger bg-opacity-10 border border-accent-danger text-danger rounded-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="token">Personal Access Token (PAT)</label>
            <input
              type="password"
              id="token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
              required
            />
          </div>
          <div>
            <label htmlFor="owner">GitHub Username (Owner)</label>
            <input
              type="text"
              id="owner"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="e.g., octocat"
              required
            />
          </div>
          <div>
            <label htmlFor="repo">Repository Name</label>
            <input
              type="text"
              id="repo"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="e.g., my-expenses-db"
              required
            />
          </div>
          <button 
            type="submit" 
            className="btn btn-primary w-full mt-2"
            disabled={loading}
          >
            <Database className="w-5 h-5 mr-2" />
            {loading ? 'Authenticating...' : 'Connect to GitHub'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
