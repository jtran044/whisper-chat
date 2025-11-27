import React, { useState, useRef, useEffect } from 'react';
import { Button } from './Button';
import { useVoiceRecorder, blobToDataUri } from '../hooks/useVoiceRecorder';

interface MessageInputProps {
  onSendMessage: (content: string, type: 'text' | 'voice') => void;
  onTyping: (isTyping: boolean) => void;
  disabled?: boolean;
}

const EMOJI_LIST = [
  '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇',
  '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚',
  '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩',
  '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣',
  '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬',
  '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗',
  '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯',
  '👍', '👎', '👊', '✊', '🤛', '🤜', '🤞', '✌️', '🤟', '🤘',
  '👌', '🤏', '👈', '👉', '👆', '👇', '☝️', "✋", "🤚", "🖐",
  "👋", "🤙", "💪", "🦾", "🖕", "✍️", "🙏", "👀", "🧠", "🫀",
  "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔",
  "🔥", "✨", "⭐️", "🌟", "⚡️", "💥", "💯", "🎉", "🎊", "🎈"
];

export const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, onTyping, disabled = false }) => {
  const [text, setText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isSendingVoice, setIsSendingVoice] = useState(false);
  const typingTimeoutRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  const {
    isRecording,
    isPaused,
    duration,
    audioBlob,
    audioUrl,
    error: recorderError,
    isSupported: isVoiceSupported,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    cancelRecording,
    resetRecording
  } = useVoiceRecorder(60000); // 60 second max

  useEffect(() => {
    // Close picker when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    };

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showEmojiPicker]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || disabled) return;
    
    onSendMessage(text, 'text');
    setText('');
    handleTypingStop();
    setShowEmojiPicker(false);
  };

  const handleTypingStart = () => {
    if (disabled) return;
    onTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(handleTypingStop, 3000);
  };

  const handleTypingStop = () => {
    onTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const addEmoji = (emoji: string) => {
    setText(prev => prev + emoji);
    handleTypingStart();
    textareaRef.current?.focus();
  };

  // Voice Recording Handlers
  const handleMicClick = async () => {
    if (disabled) return;

    if (isRecording) {
      // Stop and send
      const blob = await stopRecording();
      if (blob) {
        await sendVoiceMessage(blob);
      }
    } else {
      // Start recording
      await startRecording();
    }
  };

  const handleCancelRecording = () => {
    cancelRecording();
  };

  const sendVoiceMessage = async (blob: Blob) => {
    setIsSendingVoice(true);
    try {
      // Convert to base64 data URI for transmission
      const dataUri = await blobToDataUri(blob);
      onSendMessage(dataUri, 'voice');
      resetRecording();
    } catch (err) {
      console.error('Failed to send voice message:', err);
    } finally {
      setIsSendingVoice(false);
    }
  };

  // Format duration as MM:SS
  const formatDuration = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white p-3 border-t border-slate-200 relative z-20">
      {/* Voice Recording Error */}
      {recorderError && (
        <div className="mb-2 px-4 py-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 animate-fadeIn">
          <div className="flex items-start gap-3">
            <div className="p-1.5 bg-red-100 rounded-lg flex-shrink-0">
              <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-medium">{recorderError}</p>
              {recorderError.includes('denied') && (
                <p className="text-red-500 text-xs mt-1">
                  Click the 🔒 icon in your browser's address bar to manage permissions.
                </p>
              )}
            </div>
            <button
              onClick={resetRecording}
              className="p-1 hover:bg-red-100 rounded-full transition-colors"
              title="Dismiss"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Recording UI */}
      {isRecording && (
        <div className="mb-3 px-4 py-3 bg-red-50 rounded-xl border border-red-100 flex items-center gap-3 animate-fadeIn">
          {/* Recording indicator */}
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-red-600 font-medium text-sm">
              {isPaused ? 'Paused' : 'Recording'}
            </span>
          </div>

          {/* Duration */}
          <span className="text-red-500 font-mono text-sm">
            {formatDuration(duration)}
          </span>

          {/* Waveform visualization (simplified) */}
          <div className="flex-1 flex items-center justify-center gap-0.5 h-6">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={i}
                className={`w-1 bg-red-400 rounded-full transition-all ${isPaused ? 'h-1' : ''}`}
                style={{
                  height: isPaused ? '4px' : `${Math.random() * 16 + 8}px`,
                  animationDelay: `${i * 50}ms`
                }}
              />
            ))}
          </div>

          {/* Pause/Resume */}
          <button
            onClick={isPaused ? resumeRecording : pauseRecording}
            className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
            title={isPaused ? 'Resume' : 'Pause'}
          >
            {isPaused ? (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
              </svg>
            )}
          </button>

          {/* Cancel */}
          <button
            onClick={handleCancelRecording}
            className="p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
            title="Cancel"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <form onSubmit={handleSend} className="flex items-end gap-2 max-w-4xl mx-auto relative">
        {/* Mic Button */}
        {isVoiceSupported && (
          <button
            type="button"
            onClick={handleMicClick}
            disabled={disabled || isSendingVoice}
            className={`p-3 rounded-full transition-all flex-shrink-0 ${
              isRecording 
                ? 'bg-red-500 text-white shadow-lg shadow-red-500/30 scale-110' 
                : disabled
                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'
            }`}
            title={isRecording ? "Stop & Send" : "Record Voice Message"}
          >
            {isSendingVoice ? (
              <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : isRecording ? (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
          </button>
        )}

        {/* Text Input - Hidden when recording */}
        {!isRecording && (
          <div className="flex-1 bg-slate-100 rounded-2xl flex items-center px-4 py-2 focus-within:ring-2 focus-within:ring-blue-100 transition-shadow relative">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                handleTypingStart();
              }}
              onKeyDown={handleKeyDown}
              placeholder={disabled ? "Connecting..." : "Type a message..."}
              className="w-full bg-transparent border-none outline-none resize-none text-slate-700 max-h-32 py-2 disabled:opacity-50"
              disabled={disabled}
              rows={1}
              style={{ minHeight: '44px' }}
            />
            
            {/* Emoji Trigger */}
            <button 
              type="button" 
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              disabled={disabled}
              className={`p-1 rounded-full transition-colors ${
                disabled 
                  ? 'text-slate-300 cursor-not-allowed'
                  : showEmojiPicker 
                    ? 'text-blue-500 bg-blue-50' 
                    : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>

            {/* Emoji Picker Popup */}
            {showEmojiPicker && (
              <div 
                ref={pickerRef}
                className="absolute bottom-full right-0 mb-3 w-72 md:w-80 bg-white rounded-xl shadow-2xl border border-slate-100 p-3 z-50 animate-fadeIn"
              >
                <div className="grid grid-cols-8 gap-1 max-h-64 overflow-y-auto">
                  {EMOJI_LIST.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => addEmoji(emoji)}
                      className="text-xl hover:bg-slate-100 rounded-lg p-1.5 transition-colors flex items-center justify-center"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Send Button */}
        {!isRecording && (
          <Button 
            type="submit" 
            disabled={(!text.trim() && !audioBlob) || disabled}
            className="rounded-full w-12 h-12 flex items-center justify-center p-0 flex-shrink-0"
          >
            <svg className="w-5 h-5 transform rotate-90 translate-x-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
            </svg>
          </Button>
        )}

        {/* Send Voice Button (shown when recording) */}
        {isRecording && (
          <Button 
            type="button"
            onClick={handleMicClick}
            disabled={duration < 500} // Minimum 0.5 seconds
            className="rounded-full w-12 h-12 flex items-center justify-center p-0 flex-shrink-0 bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/30"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
            </svg>
          </Button>
        )}
      </form>
    </div>
  );
};
