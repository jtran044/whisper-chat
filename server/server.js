/**
 * WHISPER CHAT BACKEND (Reference Implementation)
 * 
 * To run this server:
 * 1. Initialize project: npm init -y
 * 2. Install deps: npm install express socket.io sqlite3 cors
 * 3. Run: node server.js
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Database Setup
const db = new sqlite3.Database('./chat.db', (err) => {
  if (err) console.error(err.message);
  console.log('Connected to SQLite database.');
});

db.run(`CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT,
  type TEXT,
  content TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow all for dev
    methods: ["GET", "POST"]
  }
});

// State
let users = []; // { id: socket.id, username: string }
const MAX_USERS = 10;

io.on('connection', (socket) => {
  console.log('New connection:', socket.id);

  if (users.length >= MAX_USERS) {
    socket.emit('error', 'Room is full');
    socket.disconnect();
    return;
  }

  socket.on('join_room', ({ username }) => {
    users.push({ id: socket.id, username });
    
    // Broadcast updated user list
    const userList = users.map(u => ({ username: u.username, isOnline: true }));
    io.emit('user_list_update', userList);
    
    // Send history
    db.all("SELECT * FROM messages ORDER BY timestamp DESC LIMIT 50", [], (err, rows) => {
      if (err) return;
      rows.reverse().forEach(row => {
        socket.emit('chat_message', row);
      });
    });
  });

  socket.on('chat_message', (msg) => {
    // msg: { username, type, content }
    const stmt = db.prepare("INSERT INTO messages (username, type, content) VALUES (?, ?, ?)");
    stmt.run(msg.username, msg.type, msg.content, function(err) {
      if (!err) {
        const fullMsg = { ...msg, id: this.lastID, timestamp: new Date().toISOString() };
        io.emit('chat_message', fullMsg);
      }
    });
    stmt.finalize();
  });

  socket.on('typing_start', ({ username }) => {
    socket.broadcast.emit('typing_start', { username });
  });

  socket.on('typing_stop', ({ username }) => {
    socket.broadcast.emit('typing_stop', { username });
  });

  socket.on('disconnect', () => {
    users = users.filter(u => u.id !== socket.id);
    const userList = users.map(u => ({ username: u.username, isOnline: true }));
    io.emit('user_list_update', userList);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});