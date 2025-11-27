export interface User {
  username: string;
  isOnline: boolean;
  lastActive: number;
}

export interface Message {
  id: number;
  username: string;
  type: 'text' | 'voice';
  content: string; // Text content or base64 audio URI
  timestamp: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  globalPasswordVerified: boolean;
  username: string | null;
  error: string | null;
}

export interface ServerEvent {
  type: 'message' | 'user_list' | 'typing_update' | 'error';
  payload: any;
}

export interface TypingStatus {
  [username: string]: boolean;
}