/**
 * Real Socket.io Client Service
 * 
 * This service wraps socket.io-client and provides the same interface as mockSocket.
 * To use real sockets:
 * 1. Install socket.io-client: npm install socket.io-client
 * 2. Set DEMO_MODE = false in constants.ts
 * 3. Ensure the backend server is running
 */

import { Message, User } from '../types';
import { SOCKET_URL, MAX_USERS, DEMO_MODE } from '../constants';

type EventHandler = (data: any) => void;

export type SocketConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error' | 'room_full';

export interface SocketError {
  code: string;
  message: string;
}

// Dynamic import for socket.io-client (only loaded when needed)
let io: any = null;

async function loadSocketIO() {
  if (!io) {
    try {
      // In a bundled environment, this would be:
      // import { io } from 'socket.io-client';
      // For CDN usage, socket.io would be loaded via script tag
      if (typeof window !== 'undefined' && (window as any).io) {
        io = (window as any).io;
      } else {
        // Fallback: try dynamic import
        const module = await import('socket.io-client');
        io = module.io;
      }
    } catch (err) {
      console.warn('socket.io-client not available, falling back to mock');
      return null;
    }
  }
  return io;
}

export class RealSocketClient {
  private socket: any = null;
  private listeners: Record<string, EventHandler[]> = {};
  private connectionState: SocketConnectionState = 'disconnected';
  private currentUser: string | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  constructor(private serverUrl: string = SOCKET_URL) {}

  getConnectionState(): SocketConnectionState {
    return this.connectionState;
  }

  async connect(username: string): Promise<void> {
    const socketIO = await loadSocketIO();
    
    if (!socketIO) {
      throw new Error('Socket.io client not available');
    }

    return new Promise((resolve, reject) => {
      this.connectionState = 'connecting';
      this.trigger('connection_state', this.connectionState);
      this.currentUser = username;

      // Create socket connection
      this.socket = socketIO(this.serverUrl, {
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
      });

      // Connection established
      this.socket.on('connect', () => {
        console.log('Socket connected:', this.socket.id);
        this.connectionState = 'connected';
        this.reconnectAttempts = 0;
        this.trigger('connection_state', this.connectionState);
        this.trigger('connect', {});
        
        // Join the room
        this.socket.emit('join_room', { username });
        resolve();
      });

      // Connection error
      this.socket.on('connect_error', (error: any) => {
        console.error('Socket connection error:', error);
        this.connectionState = 'error';
        this.trigger('connection_state', this.connectionState);
        this.trigger('error', { code: 'CONNECTION_ERROR', message: 'Failed to connect to server' });
        reject(error);
      });

      // Disconnected
      this.socket.on('disconnect', (reason: string) => {
        console.log('Socket disconnected:', reason);
        if (reason === 'io server disconnect') {
          // Server initiated disconnect (possibly room full)
          this.connectionState = 'disconnected';
        } else {
          // Client side disconnect, will auto-reconnect
          this.connectionState = 'disconnected';
        }
        this.trigger('connection_state', this.connectionState);
        this.trigger('disconnect', { reason });
      });

      // Reconnecting
      this.socket.on('reconnect_attempt', (attempt: number) => {
        this.reconnectAttempts = attempt;
        this.connectionState = 'connecting';
        this.trigger('connection_state', this.connectionState);
      });

      // Reconnect failed
      this.socket.on('reconnect_failed', () => {
        this.connectionState = 'error';
        this.trigger('connection_state', this.connectionState);
        this.trigger('error', { code: 'RECONNECT_FAILED', message: 'Failed to reconnect after multiple attempts' });
      });

      // Server error (room full, etc.)
      this.socket.on('error', (error: { code?: string; message?: string } | string) => {
        if (typeof error === 'string' && error.toLowerCase().includes('full')) {
          this.connectionState = 'room_full';
          this.trigger('connection_state', this.connectionState);
          this.trigger('error', { code: 'ROOM_FULL', message: `Room is full. Maximum ${MAX_USERS} users allowed.` });
        } else {
          const errorObj = typeof error === 'string' ? { code: 'SERVER_ERROR', message: error } : error;
          this.trigger('error', errorObj);
        }
      });

      // Chat message received
      this.socket.on('chat_message', (msg: Message) => {
        this.trigger('chat_message', msg);
      });

      // User list update
      this.socket.on('user_list_update', (users: User[]) => {
        this.trigger('user_list_update', users);
      });

      // Typing events
      this.socket.on('typing_start', (payload: { username: string }) => {
        this.trigger('typing_start', payload);
      });

      this.socket.on('typing_stop', (payload: { username: string }) => {
        this.trigger('typing_stop', payload);
      });

      // Connection timeout
      setTimeout(() => {
        if (this.connectionState === 'connecting') {
          this.connectionState = 'error';
          this.trigger('connection_state', this.connectionState);
          this.trigger('error', { code: 'TIMEOUT', message: 'Connection timed out' });
          reject(new Error('Connection timeout'));
        }
      }, 15000);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.currentUser = null;
    this.connectionState = 'disconnected';
    this.trigger('connection_state', this.connectionState);
    this.trigger('disconnect', {});
  }

  on(event: string, callback: EventHandler) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event: string, callback?: EventHandler) {
    if (!this.listeners[event]) return;
    if (callback) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    } else {
      this.listeners[event] = [];
    }
  }

  emit(event: string, payload: any) {
    if (!this.socket || this.connectionState !== 'connected') {
      console.warn('Cannot emit events when not connected');
      return;
    }

    this.socket.emit(event, payload);
  }

  private trigger(event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(data));
    }
  }

  // Utility: Check if connected
  isConnected(): boolean {
    return this.connectionState === 'connected' && this.socket?.connected;
  }
}

// Export a singleton - the actual socket service is determined by DEMO_MODE
import { MockSocket } from './mockSocket';

// Create appropriate socket service based on mode
export const createSocketService = () => {
  if (DEMO_MODE) {
    console.log('🎭 Running in DEMO mode (MockSocket)');
    return new MockSocket();
  } else {
    console.log('🔌 Running in LIVE mode (Real Socket.io)');
    return new RealSocketClient();
  }
};

// For backward compatibility, export a default service
// This will use MockSocket by default (DEMO_MODE = true)
export const realSocketService = new RealSocketClient();

