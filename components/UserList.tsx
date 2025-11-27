import React, { useEffect, useState } from 'react';
import { User } from '../types';
import { AVATAR_COLORS, MAX_USERS } from '../constants';

interface UserListProps {
  users: User[];
  currentUser: string;
  isOpen: boolean;
  onClose: () => void;
}

export const UserList: React.FC<UserListProps> = ({ users, currentUser, isOpen, onClose }) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);

  const onlineUsers = users.filter(u => u.isOnline);
  const offlineUsers = users.filter(u => !u.isOnline);

  // Handle open/close animation
  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsAnimating(true);
        });
      });
    } else {
      setIsAnimating(false);
      const timer = setTimeout(() => setShouldRender(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const UserItem = ({ user, index }: { user: User; index: number }) => {
    // Deterministic color based on username
    const colorIndex = user.username.length % AVATAR_COLORS.length;
    const bgClass = AVATAR_COLORS[colorIndex];
    const isCurrentUser = user.username === currentUser;

    return (
      <div 
        className="flex items-center p-2.5 rounded-xl hover:bg-slate-50 transition-all duration-200 group"
        style={{ 
          animationDelay: `${index * 50}ms`,
          animation: 'fadeIn 0.3s ease-out forwards',
          opacity: 0
        }}
      >
        <div className={`w-9 h-9 rounded-full ${bgClass} flex items-center justify-center text-white text-xs font-bold mr-3 relative shadow-sm transition-transform group-hover:scale-105`}>
          {user.username.substring(0, 2).toUpperCase()}
          {user.isOnline && (
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full animate-pulse"></span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-700 truncate flex items-center gap-1.5">
            {user.username}
            {isCurrentUser && (
              <span className="px-1.5 py-0.5 bg-blue-100 text-blue-600 text-[10px] font-semibold rounded-full">
                You
              </span>
            )}
          </p>
          <p className="text-xs text-slate-400 flex items-center gap-1">
            {user.isOnline ? (
              <>
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                Active now
              </>
            ) : (
              'Offline'
            )}
          </p>
        </div>
      </div>
    );
  };

  // Desktop Sidebar (Always visible on md+)
  const DesktopSidebar = () => (
    <div className="h-full flex flex-col bg-white border-l border-slate-200 w-64 hidden md:flex">
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-700">Room Members</h2>
          <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded-full">
            {onlineUsers.length}/{MAX_USERS}
          </span>
        </div>
      </div>
      
      <div className="p-2 overflow-y-auto flex-1">
        {/* Online Users */}
        <div className="mb-4">
          <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
            Online ({onlineUsers.length})
          </h3>
          <div className="space-y-1">
            {onlineUsers.map((u, i) => <UserItem key={u.username} user={u} index={i} />)}
          </div>
        </div>
        
        {/* Offline Users */}
        {offlineUsers.length > 0 && (
          <div>
            <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2">
              Offline ({offlineUsers.length})
            </h3>
            <div className="space-y-1 opacity-60">
              {offlineUsers.map((u, i) => <UserItem key={u.username} user={u} index={i + onlineUsers.length} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Mobile Modal/Slide-out
  const MobileModal = () => {
    if (!shouldRender) return null;

    return (
      <div className="fixed inset-0 z-50 md:hidden">
        {/* Backdrop */}
        <div 
          className={`absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity duration-300 ${
            isAnimating ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={onClose}
        />
        
        {/* Panel */}
        <div 
          className={`absolute right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
            isAnimating ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Header */}
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-blue-50 to-white">
            <div>
              <h2 className="font-bold text-slate-800">Room Members</h2>
              <p className="text-xs text-slate-500">{onlineUsers.length} of {MAX_USERS} online</p>
            </div>
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* User List */}
          <div className="p-3 overflow-y-auto flex-1">
            {/* Online Section */}
            <div className="mb-4">
              <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                Online ({onlineUsers.length})
              </h3>
              <div className="space-y-1">
                {onlineUsers.map((u, i) => <UserItem key={u.username} user={u} index={i} />)}
              </div>
            </div>
            
            {/* Offline Section */}
            {offlineUsers.length > 0 && (
              <div>
                <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2">
                  Offline ({offlineUsers.length})
                </h3>
                <div className="space-y-1 opacity-60">
                  {offlineUsers.map((u, i) => <UserItem key={u.username} user={u} index={i + onlineUsers.length} />)}
                </div>
              </div>
            )}
          </div>
          
          {/* Footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50">
            <p className="text-xs text-slate-400 text-center">
              Max {MAX_USERS} users • Real-time presence
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <DesktopSidebar />
      <MobileModal />
    </>
  );
};
