require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const http = require('http');
const path = require('path');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const { randomUUID } = require('crypto');

const connectDB = require('./config/db');
const Chat = require('./models/Chat');
const Message = require('./models/Message');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const friendRoutes = require('./routes/friends');
const chatRoutes = require('./routes/chats');
const adminRoutes = require('./routes/admin');
const campsiteRoutes = require('./routes/campsites');

const app = express();
const server = http.createServer(app);

// Socket.IO for realtime chat + game events
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    credentials: true
  }
});

app.set('io', io);

app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/campsites', campsiteRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// In-memory game state for MVP (swap for Redis in production)
const games = new Map();

const checkWinner = (board) => {
  const combos = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];
  for (const [a, b, c] of combos) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
};

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error('Missing token'));
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = payload.id;
    return next();
  } catch (err) {
    return next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  socket.join(`user:${socket.userId}`);

  socket.on('chat:join', (chatId) => {
    if (!chatId) return;
    socket.join(`chat:${chatId}`);
  });

  socket.on('chat:send', async ({ chatId, to, body }) => {
    try {
      if (!chatId || !to || !body) return;
      const chat = await Chat.findById(chatId);
      if (!chat) return;
      const isParticipant = chat.participants.some(
        (p) => p.toString() === socket.userId.toString()
      );
      if (!isParticipant) return;

      const message = await Message.create({
        chatId,
        from: socket.userId,
        to,
        body
      });

      chat.lastMessage = body;
      await chat.save();

      io.to(`chat:${chatId}`).emit('chat:new', message);
    } catch (err) {
      // swallow for MVP
    }
  });

  socket.on('game:invite', ({ to }) => {
    if (!to) return;
    const gameId = randomUUID();
    const game = {
      id: gameId,
      players: { X: socket.userId, O: to },
      board: Array(9).fill(null),
      turn: 'X',
      winner: null,
      createdAt: Date.now()
    };
    games.set(gameId, game);
    socket.join(`game:${gameId}`);
    io.to(`user:${to}`).emit('game:invited', { gameId, from: socket.userId });
    io.to(`game:${gameId}`).emit('game:state', game);
  });

  socket.on('game:join', ({ gameId }) => {
    const game = games.get(gameId);
    if (!game) return;
    if (![game.players.X, game.players.O].includes(socket.userId)) return;
    socket.join(`game:${gameId}`);
    io.to(`game:${gameId}`).emit('game:state', game);
  });

  socket.on('game:move', ({ gameId, index }) => {
    const game = games.get(gameId);
    if (!game || game.winner || index === undefined) return;

    const symbol =
      game.players.X === socket.userId
        ? 'X'
        : game.players.O === socket.userId
          ? 'O'
          : null;

    if (!symbol || game.turn !== symbol) return;
    if (game.board[index]) return;

    game.board[index] = symbol;
    const winner = checkWinner(game.board);

    if (winner) {
      game.winner = winner;
    } else if (game.board.every(Boolean)) {
      game.winner = 'draw';
    } else {
      game.turn = symbol === 'X' ? 'O' : 'X';
    }

    io.to(`game:${gameId}`).emit('game:state', game);
  });

  socket.on('game:reset', ({ gameId }) => {
    const game = games.get(gameId);
    if (!game) return;
    game.board = Array(9).fill(null);
    game.turn = 'X';
    game.winner = null;
    io.to(`game:${gameId}`).emit('game:state', game);
  });
});

const PORT = process.env.PORT || 4000;

connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server', err);
    process.exit(1);
  });
