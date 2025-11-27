import { useRef, useCallback, useEffect } from 'react';

// Simple notification sound as a base64-encoded WAV
// This is a short, pleasant "pop" sound
const NOTIFICATION_SOUND_BASE64 = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleQASR5/NxXxaHgA3keHYl1YAAECP4OKUWQAHPozm6ZtZBRIwfubsmWIJHCly6u2YawsSJGrw8ph0DhkhZfLzkXwNGx1i9POPgQ0cG2H084+DDxscYPPzj4QQGxtf8/OPhREaGl7084+GEhkZXfTzj4cSGRle9POPhxIZGV708/+GEhkZXvTzj4cSGRle9POPhxIZGV708/+GEhkZXvTzj4cSGRld9POPhxIZGV308/+HEhkZXfTzj4cSGRld9POPhxIZGV308/+HEhkZXfTzj4cSGRld8/P/hxIYGV3z84+HEhgZXfPzj4cSGBld8/OPhxIYGV3z84+HEhgYXfPzj4cSGBhd8/OPhxIYGF3z84+HEhgYXfPzj4cTGBhd8/OPhxMYGF3z84+HExgYXfPz/4cTGBhd8/OPhxMYGF3z84+HExgYXfPz/4cTGBhd8/OPhxMYGFzz8/+HExgYXPPzj4cTGBhc8/P/hxMXGFzz84+HExcYXPPz/4cTFxdc8/OPhxMXF1zz8/+HExcXXPPzj4cTFxdc8/P/hxMXF1zy84+HExcXXPLz/4cTFxdc8vOPhxMXF1zy8/+HExcXW/Lzj4cTFxdb8vP/hxMXF1vy84+HExcXW/Lzj4cTFhZb8vOPhxMWFlvy8/+HExYWW/Lzj4cTFhZb8vOPhxMWFlvy84+HExYWW/Lzj4cTFhZb8vOPhxMWFlry84+HExYWWvLzj4cTFhZa8vOPhxMWFlry84+HExYWWvLzj4cTFhZa8vOPhxMWFlry84+HExYWWvLzj4cTFhZa8vOPhxMWFlry84+HExYWWvLzj4cTFhZa8vOPhxMWFlry84+HExYWWvLzj4cTFhZa8vOPhxMWFlry84+HExYWWvLzj4cTFhZa8vOPhxMWFlry84+HExYWWvLz';

interface UseNotificationSoundOptions {
  enabled?: boolean;
  volume?: number;
}

export function useNotificationSound(options: UseNotificationSoundOptions = {}) {
  const { enabled = true, volume = 0.5 } = options;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isPageVisibleRef = useRef(true);

  // Initialize audio element
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const audio = new Audio(NOTIFICATION_SOUND_BASE64);
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.preload = 'auto';
    audioRef.current = audio;

    // Track page visibility
    const handleVisibilityChange = () => {
      isPageVisibleRef.current = !document.hidden;
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      audioRef.current = null;
    };
  }, [volume]);

  // Play notification sound
  const playSound = useCallback(() => {
    if (!enabled || !audioRef.current) return;

    // Only play if page is not visible (user is looking elsewhere)
    // or always play if you prefer
    try {
      // Reset to beginning
      audioRef.current.currentTime = 0;
      
      // Play (may fail if user hasn't interacted with page yet)
      const playPromise = audioRef.current.play();
      
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          // Autoplay was prevented - this is fine, user hasn't interacted yet
          console.debug('Notification sound blocked:', error.message);
        });
      }
    } catch (error) {
      console.debug('Failed to play notification sound:', error);
    }
  }, [enabled]);

  // Play sound only when page is not visible
  const playSoundIfHidden = useCallback(() => {
    if (!isPageVisibleRef.current) {
      playSound();
    }
  }, [playSound]);

  return {
    playSound,
    playSoundIfHidden,
    isEnabled: enabled
  };
}

/**
 * Hook to request notification permission
 * (For browser notifications, separate from sound)
 */
export function useNotificationPermission() {
  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      return 'unsupported';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission === 'denied') {
      return 'denied';
    }

    const permission = await Notification.requestPermission();
    return permission;
  }, []);

  const showNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (!('Notification' in window)) return null;
    if (Notification.permission !== 'granted') return null;

    try {
      return new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options
      });
    } catch (error) {
      console.debug('Failed to show notification:', error);
      return null;
    }
  }, []);

  return {
    permission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
    requestPermission,
    showNotification
  };
}

