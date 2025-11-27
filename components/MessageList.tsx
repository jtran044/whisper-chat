import React, { useEffect, useRef } from 'react';
import { Message } from '../types';
import { AVATAR_COLORS } from '../constants';
import { sanitizeMessage, sanitizeUsername, isValidMediaUrl } from '../utils/sanitize';

interface MessageListProps {
  messages: Message[];
  currentUser: string;
  isLoadingHistory?: boolean;
}

export const MessageList: React.FC<MessageListProps> = ({ 
  messages, 
  currentUser,
  isLoadingHistory = false 
}) => {
  const endRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    endRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    // Instant scroll on initial load, smooth for new messages
    scrollToBottom(messages.length <= 5 ? 'instant' : 'smooth');
  }, [messages]);

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      if (date.toDateString() === today.toDateString()) {
        return 'Today';
      } else if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
      } else {
        return date.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
      }
    } catch {
      return '';
    }
  };

  // Group messages by date
  const groupedMessages: { date: string; messages: Message[] }[] = [];
  let currentDate = '';

  messages.forEach((msg) => {
    const msgDate = formatDate(msg.timestamp);
    if (msgDate !== currentDate) {
      currentDate = msgDate;
      groupedMessages.push({ date: msgDate, messages: [msg] });
    } else {
      groupedMessages[groupedMessages.length - 1].messages.push(msg);
    }
  });

  if (messages.length === 0 && !isLoadingHistory) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50">
        <div className="text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <p className="text-slate-500 font-medium">No messages yet</p>
          <p className="text-slate-400 text-sm mt-1">Be the first to say hello! 👋</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
      {isLoadingHistory && (
        <div className="flex justify-center py-4">
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading message history...
          </div>
        </div>
      )}

      {groupedMessages.map((group, groupIndex) => (
        <div key={group.date}>
          {/* Date Separator */}
          <div className="flex items-center justify-center my-4">
            <div className="bg-white px-3 py-1 rounded-full text-xs font-medium text-slate-500 shadow-sm border border-slate-100">
              {group.date}
            </div>
          </div>

          {/* Messages in this date group */}
          <div className="space-y-3">
            {group.messages.map((msg, index) => {
              const isMe = sanitizeUsername(msg.username) === currentUser;
              const prevMsg = index > 0 ? group.messages[index - 1] : null;
              const showHeader = !prevMsg || 
                prevMsg.username !== msg.username || 
                (new Date(msg.timestamp).getTime() - new Date(prevMsg.timestamp).getTime() > 300000);
              
              // Deterministic color based on username
              const safeUsername = sanitizeUsername(msg.username);
              const colorIndex = safeUsername.length % AVATAR_COLORS.length;
              const avatarBg = AVATAR_COLORS[colorIndex];

              return (
                <div 
                  key={msg.id} 
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-fadeIn`}
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  {showHeader && (
                    <div className={`flex items-center mb-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                      {!isMe && (
                        <div className={`w-6 h-6 rounded-full ${avatarBg} flex items-center justify-center text-[10px] text-white font-bold mr-2 shadow-sm`}>
                          {safeUsername.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span className="text-xs text-slate-500 font-medium">{safeUsername}</span>
                      <span className="text-[10px] text-slate-400 ml-2">{formatTime(msg.timestamp)}</span>
                    </div>
                  )}
                  
                  <div 
                    className={`max-w-[80%] px-4 py-2.5 rounded-2xl shadow-sm relative transition-transform hover:scale-[1.01] ${
                      isMe 
                        ? 'bg-blue-600 text-white rounded-tr-sm' 
                        : 'bg-white text-slate-800 border border-slate-100 rounded-tl-sm'
                    }`}
                  >
                    {msg.type === 'voice' ? (
                      <VoiceMessage content={msg.content} isMe={isMe} />
                    ) : (
                      <p className="whitespace-pre-wrap leading-relaxed break-words">
                        {sanitizeMessage(msg.content)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      
      <div ref={endRef} className="h-4" />
    </div>
  );
};

// Voice Message Component
const VoiceMessage: React.FC<{ content: string; isMe: boolean }> = ({ content, isMe }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [duration, setDuration] = React.useState<number | null>(null);
  const [currentTime, setCurrentTime] = React.useState(0);

  // Validate the audio URL for security
  const isValidUrl = isValidMediaUrl(content);

  const togglePlay = () => {
    if (!audioRef.current || !isValidUrl) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;

  if (!isValidUrl) {
    return (
      <div className="flex items-center gap-2 text-sm opacity-70">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        Invalid audio
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-3 min-w-[180px]">
      <audio
        ref={audioRef}
        src={content}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        preload="metadata"
      />
      
      <button 
        onClick={togglePlay}
        className={`p-2 rounded-full transition-colors flex-shrink-0 ${
          isMe 
            ? 'bg-blue-500 hover:bg-blue-400' 
            : 'bg-slate-100 hover:bg-slate-200'
        }`}
      >
        {isPlaying ? (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z"/>
          </svg>
        )}
      </button>

      <div className="flex-1 flex flex-col gap-1">
        {/* Progress bar */}
        <div className={`h-1 rounded-full overflow-hidden ${isMe ? 'bg-blue-400/30' : 'bg-slate-200'}`}>
          <div 
            className={`h-full rounded-full transition-all ${isMe ? 'bg-white' : 'bg-blue-500'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        
        {/* Duration */}
        <span className="text-[10px] opacity-70">
          {duration ? `${formatDuration(currentTime)} / ${formatDuration(duration)}` : 'Voice message'}
        </span>
      </div>
    </div>
  );
};
