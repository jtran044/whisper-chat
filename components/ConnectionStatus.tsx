import React from 'react';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error' | 'room_full';

interface ConnectionStatusProps {
  state: ConnectionState;
  onRetry?: () => void;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ state, onRetry }) => {
  if (state === 'connected') return null;

  const config = {
    connecting: {
      bg: 'bg-blue-500',
      text: 'Connecting to server...',
      showSpinner: true,
      showRetry: false
    },
    disconnected: {
      bg: 'bg-slate-500',
      text: 'Connection lost. Reconnecting...',
      showSpinner: true,
      showRetry: true
    },
    error: {
      bg: 'bg-red-500',
      text: 'Connection error',
      showSpinner: false,
      showRetry: true
    },
    room_full: {
      bg: 'bg-amber-500',
      text: 'Room is full (10/10 users)',
      showSpinner: false,
      showRetry: true
    }
  };

  const { bg, text, showSpinner, showRetry } = config[state];

  return (
    <div className={`${bg} text-white px-4 py-2 flex items-center justify-center gap-3 text-sm font-medium`}>
      {showSpinner && (
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      <span>{text}</span>
      {showRetry && onRetry && (
        <button
          onClick={onRetry}
          className="ml-2 px-3 py-1 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
        >
          Retry
        </button>
      )}
    </div>
  );
};

