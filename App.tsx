import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Login } from './components/Login';
import { MessageList } from './components/MessageList';
import { MessageInput } from './components/MessageInput';
import { UserList } from './components/UserList';
import { TypingIndicator } from './components/TypingIndicator';
import { ConnectionStatus, ConnectionState } from './components/ConnectionStatus';
import { ErrorBanner } from './components/ErrorBanner';
import { socketService, SocketConnectionState, SocketError } from './services/mockSocket';
import { Message, User } from './types';
import { APP_NAME } from './constants';
import { useNotificationSound } from './hooks/useNotificationSound';

function App() {
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  
  // Track if initial history is loaded (to not play sounds for old messages)
  const historyLoadedRef = useRef(false);
  
  // Notification sound hook
  const { playSoundIfHidden } = useNotificationSound({ enabled: true, volume: 0.4 });

  const handleConnect = useCallback(async (username: string) => {
    setIsLoadingHistory(true);
    setMessages([]); // Clear messages before loading history
    
    try {
      await socketService.connect(username);
      setCurrentUser(username);
      setLoginError(null);
    } catch (err) {
      // Error will be handled by the socket error event
      console.error('Connection failed:', err);
    }
  }, []);

  // Initialize Socket Events
  useEffect(() => {
    if (!currentUser) return;

    // Connection state handler
    const handleConnectionState = (state: SocketConnectionState) => {
      setConnectionState(state as ConnectionState);
      if (state === 'connected') {
        setIsLoadingHistory(true);
      }
    };

    // Error handler
    const handleError = (err: SocketError) => {
      if (err.code === 'ROOM_FULL') {
        setLoginError(err.message);
        setCurrentUser(null); // Force back to login
      } else {
        setError(err.message);
      }
    };

    // Message handler
    const handleMessage = (msg: Message) => {
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m.id === msg.id)) {
          return prev;
        }
        return [...prev, msg];
      });
      
      // Play notification sound for new messages from others (not during history load)
      if (historyLoadedRef.current && msg.username !== currentUser) {
        playSoundIfHidden();
      }
    };

    // User list handler
    const handleUserList = (updatedUsers: User[]) => {
      setUsers(updatedUsers);
    };

    // Typing handlers
    const handleTypingStart = (payload: { username: string }) => {
      if (payload.username !== currentUser) {
        setTypingUsers(prev => Array.from(new Set([...prev, payload.username])));
      }
    };

    const handleTypingStop = (payload: { username: string }) => {
      setTypingUsers(prev => prev.filter(u => u !== payload.username));
    };

    // History loaded handler
    const handleHistoryLoaded = () => {
      setIsLoadingHistory(false);
      historyLoadedRef.current = true;
    };

    // Register listeners
    socketService.on('connection_state', handleConnectionState);
    socketService.on('error', handleError);
    socketService.on('chat_message', handleMessage);
    socketService.on('user_list_update', handleUserList);
    socketService.on('typing_start', handleTypingStart);
    socketService.on('typing_stop', handleTypingStop);
    socketService.on('history_loaded', handleHistoryLoaded);

    return () => {
      socketService.off('connection_state', handleConnectionState);
      socketService.off('error', handleError);
      socketService.off('chat_message', handleMessage);
      socketService.off('user_list_update', handleUserList);
      socketService.off('typing_start', handleTypingStart);
      socketService.off('typing_stop', handleTypingStop);
      socketService.off('history_loaded', handleHistoryLoaded);
      socketService.disconnect();
    };
  }, [currentUser]);

  const handleLogin = (username: string) => {
    handleConnect(username);
  };

  const handleRetryConnection = () => {
    if (currentUser) {
      setError(null);
      handleConnect(currentUser);
    }
  };

  const handleSendMessage = (content: string, type: 'text' | 'voice') => {
    if (!currentUser || connectionState !== 'connected') return;
    socketService.emit('chat_message', { username: currentUser, content, type });
  };

  const handleTyping = (isTyping: boolean) => {
    if (!currentUser || connectionState !== 'connected') return;
    socketService.emit(isTyping ? 'typing_start' : 'typing_stop', { username: currentUser });
  };

  const handleDismissError = () => {
    setError(null);
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} connectionError={loginError} />;
  }

  const onlineCount = users.filter(u => u.isOnline).length;

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      {/* Error Banner */}
      <ErrorBanner 
        message={error} 
        type="error" 
        onDismiss={handleDismissError}
        autoDismiss={5000}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full relative">
        {/* Connection Status Bar */}
        <ConnectionStatus 
          state={connectionState} 
          onRetry={handleRetryConnection}
        />

        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-4 py-3 flex justify-between items-center shadow-sm z-10">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl flex items-center justify-center mr-3 font-bold shadow-md shadow-blue-500/20">
              W
            </div>
            <div>
              <h1 className="font-bold text-slate-800 leading-tight">{APP_NAME}</h1>
              <p className="text-xs text-green-500 font-medium flex items-center">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse"></span>
                {onlineCount} Online
              </p>
            </div>
          </div>
          
          {/* User List Toggle (Mobile) */}
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2.5 hover:bg-slate-100 rounded-xl md:hidden relative transition-colors"
            aria-label="View room members"
          >
            {users.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-blue-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                {onlineCount}
              </span>
            )}
            <svg className="w-6 h-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 flex flex-col min-h-0 relative">
          <MessageList 
            messages={messages} 
            currentUser={currentUser}
            isLoadingHistory={isLoadingHistory}
          />
          
          {/* Typing Indicator Overlay (positioned at bottom of list) */}
          <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-slate-50 via-slate-50/90 to-transparent pt-6 pb-1 pointer-events-none">
            <TypingIndicator typingUsers={typingUsers} />
          </div>
        </div>

        {/* Input */}
        <MessageInput 
          onSendMessage={handleSendMessage} 
          onTyping={handleTyping}
          disabled={connectionState !== 'connected'}
        />
      </div>

      {/* User List Sidebar */}
      <UserList 
        users={users} 
        currentUser={currentUser} 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
      />
    </div>
  );
}

export default App;
