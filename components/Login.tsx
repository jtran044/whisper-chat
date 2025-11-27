import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { APP_NAME, GLOBAL_PASSWORD, MAX_USERS } from '../constants';

interface LoginProps {
  onLogin: (username: string) => void;
  connectionError?: string | null;
}

export const Login: React.FC<LoginProps> = ({ onLogin, connectionError }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Animate in on mount
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate a brief loading state for better UX
    setTimeout(() => {
      if (password === GLOBAL_PASSWORD) {
        setStep(2);
        setError(null);
      } else {
        setError("Incorrect global password.");
      }
      setIsLoading(false);
    }, 400);
  };

  const handleUsernameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = username.trim();
    
    if (cleanName.length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }
    
    if (cleanName.length > 15) {
      setError("Username must be 15 characters or less.");
      return;
    }
    
    // Check for invalid characters
    if (!/^[a-zA-Z0-9_-]+$/.test(cleanName)) {
      setError("Username can only contain letters, numbers, underscores, and dashes.");
      return;
    }
    
    setIsLoading(true);
    onLogin(cleanName);
  };

  const handleBack = () => {
    setStep(1);
    setError(null);
    setPassword('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDuration: '4s' }} />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDuration: '5s', animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }} />
      </div>

      {/* Login Card */}
      <div 
        className={`relative max-w-md w-full bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl shadow-slate-200/50 p-8 border border-white/50 transition-all duration-700 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div 
            className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-blue-500/30 transition-transform hover:scale-105"
            style={{ animationDelay: '200ms' }}
          >
            <span className="text-4xl">🤫</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">{APP_NAME}</h1>
          <p className="text-slate-500 text-sm mt-2">Secure Team Communication</p>
          <div className="flex items-center justify-center gap-2 mt-3">
            <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
              Private Room
            </span>
            <span className="px-2.5 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
              Max {MAX_USERS} users
            </span>
          </div>
        </div>

        {/* Error Display */}
        {(error || connectionError) && (
          <div className="mb-5 p-3.5 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 flex items-start animate-fadeIn">
            <svg className="w-5 h-5 mr-2.5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{connectionError || error}</span>
          </div>
        )}

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className={`flex items-center gap-2 ${step === 1 ? 'text-blue-600' : 'text-slate-400'}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
              step === 1 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
            }`}>
              {step > 1 ? '✓' : '1'}
            </div>
            <span className="text-sm font-medium hidden sm:inline">Password</span>
          </div>
          
          <div className={`w-8 h-0.5 rounded ${step === 2 ? 'bg-blue-600' : 'bg-slate-200'} transition-colors`} />
          
          <div className={`flex items-center gap-2 ${step === 2 ? 'text-blue-600' : 'text-slate-400'}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
              step === 2 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
            }`}>
              2
            </div>
            <span className="text-sm font-medium hidden sm:inline">Username</span>
          </div>
        </div>

        {/* Step 1: Password */}
        {step === 1 && (
          <form onSubmit={handlePasswordSubmit} className="space-y-5 animate-fadeIn">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Room Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  className="w-full px-4 py-3 pl-11 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all bg-white/50"
                  placeholder="Enter room password..."
                  autoFocus
                  disabled={isLoading}
                />
                <svg className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
            </div>
            
            <Button type="submit" className="w-full py-3 text-base" isLoading={isLoading}>
              Access Room
            </Button>
            
            <p className="text-xs text-center text-slate-400 mt-4">
              Hint: The password is <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono">secret_whisper</code>
            </p>
          </form>
        )}

        {/* Step 2: Username */}
        {step === 2 && (
          <form onSubmit={handleUsernameSubmit} className="space-y-5 animate-fadeIn">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Choose Your Alias
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError(null);
                  }}
                  className="w-full px-4 py-3 pl-11 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all bg-white/50"
                  placeholder="e.g. Agent_K"
                  maxLength={15}
                  autoFocus
                  disabled={isLoading}
                />
                <svg className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                2-15 characters • Letters, numbers, underscores, dashes
              </p>
            </div>
            
            <Button type="submit" className="w-full py-3 text-base" isLoading={isLoading}>
              Join Channel
            </Button>
            
            <button 
              type="button" 
              onClick={handleBack}
              disabled={isLoading}
              className="w-full text-sm text-slate-500 hover:text-slate-700 py-2 transition-colors disabled:opacity-50"
            >
              ← Back to password
            </button>
          </form>
        )}
      </div>

      {/* Footer */}
      <p className="text-xs text-slate-400 mt-6 text-center">
        End-to-end encrypted • No data stored externally
      </p>
    </div>
  );
};
