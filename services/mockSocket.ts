import { Message, User } from '../types';
import { MAX_USERS } from '../constants';

// Simulates a backend socket connection for the MVP Demo
// This allows the UI to be fully functional in a frontend-only environment.
// It uses localStorage to persist messages across reloads.

type EventHandler = (data: any) => void;

export type SocketConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error' | 'room_full';

export interface SocketError {
  code: string;
  message: string;
}

export class MockSocket {
  private listeners: Record<string, EventHandler[]> = {};
  private users: User[] = [];
  private currentUser: string | null = null;
  private connectionState: SocketConnectionState = 'disconnected';
  private simulationTimers: number[] = [];

  constructor() {
    // Initialize mock data if not exists
    this.initializeStorage();
  }

  private initializeStorage() {
    const storedMessages = localStorage.getItem('whisper_messages');
    if (!storedMessages) {
      const initialMessages: Message[] = [
        {
          id: 1,
          username: 'System',
          type: 'text',
          content: 'Welcome to the secure Whisper Chat room. 🤫',
          timestamp: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
        }
      ];
      localStorage.setItem('whisper_messages', JSON.stringify(initialMessages));
    }

    // Initialize mock connected users (simulating others in room)
    const storedUsers = localStorage.getItem('whisper_users');
    if (!storedUsers) {
      localStorage.setItem('whisper_users', JSON.stringify([]));
    }
  }

  getConnectionState(): SocketConnectionState {
    return this.connectionState;
  }

  connect(username: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.connectionState = 'connecting';
      this.trigger('connection_state', this.connectionState);

      // Simulate connection delay
      setTimeout(() => {
        // Check room capacity
        const existingUsers = this.getMockUsers();
        
        // Simulate room being full for demo (uncomment to test)
        // if (existingUsers.length >= MAX_USERS) {
        if (existingUsers.filter(u => u.isOnline).length >= MAX_USERS) {
          this.connectionState = 'room_full';
          this.trigger('connection_state', this.connectionState);
          this.trigger('error', { 
            code: 'ROOM_FULL', 
            message: `Room is full. Maximum ${MAX_USERS} users allowed.` 
          });
          reject(new Error('Room is full'));
          return;
        }

        // Add current user
        this.currentUser = username;
        this.users = this.addUserToRoom(username, existingUsers);
        
        this.connectionState = 'connected';
        this.trigger('connection_state', this.connectionState);
        this.trigger('connect', {});
        this.trigger('user_list_update', this.users);

        // Load and emit message history
        this.loadMessageHistory();
        
        // Start simulation of other users
        this.startSimulation();
        
        resolve();
      }, 800);
    });
  }

  private loadMessageHistory() {
    const history: Message[] = JSON.parse(localStorage.getItem('whisper_messages') || '[]');
    
    // Emit each message with a slight delay for visual effect
    history.forEach((msg, index) => {
      setTimeout(() => {
        this.trigger('chat_message', msg);
      }, index * 50); // Stagger by 50ms each
    });

    // After history is loaded, emit a special event
    setTimeout(() => {
      this.trigger('history_loaded', { count: history.length });
    }, history.length * 50 + 100);
  }

  disconnect() {
    // Clear all simulation timers
    this.simulationTimers.forEach(timer => clearTimeout(timer));
    this.simulationTimers = [];

    if (this.currentUser) {
      // Remove user from mock room
      this.users = this.users.filter(u => u.username !== this.currentUser);
      localStorage.setItem('whisper_users', JSON.stringify(this.users));
    }

    this.currentUser = null;
    this.connectionState = 'disconnected';
    this.trigger('disconnect', {});
    this.trigger('connection_state', this.connectionState);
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
    if (this.connectionState !== 'connected') {
      console.warn('Cannot emit events when not connected');
      return;
    }

    // Simulate server handling
    if (event === 'chat_message') {
      const msg: Message = {
        id: Date.now(),
        username: payload.username,
        type: payload.type,
        content: payload.content,
        timestamp: new Date().toISOString()
      };
      
      // Save to "DB"
      const history: Message[] = JSON.parse(localStorage.getItem('whisper_messages') || '[]');
      history.push(msg);
      localStorage.setItem('whisper_messages', JSON.stringify(history));

      // Broadcast back (simulate network latency)
      setTimeout(() => this.trigger('chat_message', msg), 100);
    } 
    
    else if (event === 'typing_start') {
      // In real app, server would broadcast to others
      // Here we just acknowledge it
    }

    else if (event === 'typing_stop') {
      // In real app, server would broadcast to others
    }

    else if (event === 'join_room') {
      this.connect(payload.username);
    }
  }

  // Internal helper to trigger listeners
  private trigger(event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(data));
    }
  }

  private getMockUsers(): User[] {
    try {
      return JSON.parse(localStorage.getItem('whisper_users') || '[]');
    } catch {
      return [];
    }
  }

  private addUserToRoom(username: string, existingUsers: User[]): User[] {
    const newUsers = [
      { username, isOnline: true, lastActive: Date.now() },
      // Add some mock users for demo
      { username: 'Sarah_Field', isOnline: true, lastActive: Date.now() },
      { username: 'Mike_Ops', isOnline: false, lastActive: Date.now() - 3600000 },
    ];

    localStorage.setItem('whisper_users', JSON.stringify(newUsers));
    return newUsers;
  }

  private startSimulation() {
    // Simulate someone else typing after 5 seconds
    const typingTimer = window.setTimeout(() => {
      if (this.connectionState !== 'connected') return;
      
      this.trigger('typing_start', { username: 'Sarah_Field' });
      
      const stopTypingTimer = window.setTimeout(() => {
        if (this.connectionState !== 'connected') return;
        
        this.trigger('typing_stop', { username: 'Sarah_Field' });
        this.trigger('chat_message', {
          id: Date.now() + 1,
          username: 'Sarah_Field',
          type: 'text',
          content: 'Systems look green on my end. Ready for deployment? 🚀',
          timestamp: new Date().toISOString()
        });
      }, 3000);
      
      this.simulationTimers.push(stopTypingTimer);
    }, 5000);

    this.simulationTimers.push(typingTimer);
  }

  // Utility method to clear chat history (for testing)
  clearHistory() {
    localStorage.removeItem('whisper_messages');
    this.initializeStorage();
  }

  // Utility to simulate room full (for testing)
  simulateRoomFull(isFull: boolean) {
    if (isFull) {
      const fullRoom: User[] = Array.from({ length: MAX_USERS }, (_, i) => ({
        username: `User_${i + 1}`,
        isOnline: true,
        lastActive: Date.now()
      }));
      localStorage.setItem('whisper_users', JSON.stringify(fullRoom));
    } else {
      localStorage.setItem('whisper_users', JSON.stringify([]));
    }
  }
}

export const socketService = new MockSocket();
