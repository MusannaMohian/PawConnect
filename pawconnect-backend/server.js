require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/error');
const { buildConvId } = require('./controllers/messageController');
const Message = require('./models/Message');

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Allow all origins in development; restrict to CLIENT_URL in production
const corsOrigin = process.env.NODE_ENV === 'production' ? process.env.CLIENT_URL : '*';

// Socket.io
const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors({ origin: corsOrigin }));
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'PawConnect API is running' });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/pets', require('./routes/pets'));
app.use('/api/adoptions', require('./routes/adoptions'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/users', require('./routes/users'));
app.use('/api/admin', require('./routes/admin'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Central error handler
app.use(errorHandler);

// Socket.io Real-time Chat
const onlineUsers = new Set();

io.on('connection', (socket) => {
  // User comes online
  socket.on('user:online', (userId) => {
    socket.userId = userId;
    onlineUsers.add(userId);
    io.emit('users:online', Array.from(onlineUsers));
  });

  // Join a conversation room
  socket.on('room:join', (conversationId) => {
    socket.join(conversationId);
  });

  // Send a message
  socket.on('message:send', async ({ conversationId, senderId, receiverId, text, adoptionRef }) => {
    try {
      const message = await Message.create({
        conversationId,
        sender: senderId,
        receiver: receiverId,
        text,
        adoptionRef: adoptionRef || null,
      });

      // Emit to both participants
      io.to(conversationId).emit('message:receive', message);
      socket.emit('message:sent', message);
    } catch (err) {
      socket.emit('message:error', { error: err.message });
    }
  });

  // Typing indicators
  socket.on('typing:start', ({ senderId, receiverId }) => {
    const convId = buildConvId(senderId, receiverId);
    socket.to(convId).emit('typing:start', { senderId });
  });

  socket.on('typing:stop', ({ senderId, receiverId }) => {
    const convId = buildConvId(senderId, receiverId);
    socket.to(convId).emit('typing:stop', { senderId });
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      io.emit('users:online', Array.from(onlineUsers));
    }
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`PawConnect server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
