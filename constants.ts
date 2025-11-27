export const APP_NAME = "Whisper Chat";
export const GLOBAL_PASSWORD = "secret_whisper"; // In a real app, verify this on server
export const MAX_USERS = 10;

// Socket Configuration
// Set DEMO_MODE to false and start the server to use real Socket.io
export const DEMO_MODE = true;
export const SOCKET_URL = "http://localhost:3001"; // Backend server port (different from Vite dev server)

// API Endpoints
export const API_BASE_URL = SOCKET_URL;
export const UPLOAD_ENDPOINT = `${API_BASE_URL}/upload`;

// Colors for avatars
export const AVATAR_COLORS = [
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-500',
  'bg-green-500',
  'bg-emerald-500',
  'bg-teal-500',
  'bg-cyan-500',
  'bg-blue-500',
  'bg-indigo-500',
  'bg-violet-500',
  'bg-purple-500',
  'bg-fuchsia-500',
  'bg-pink-500',
  'bg-rose-500',
];