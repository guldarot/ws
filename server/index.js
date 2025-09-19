
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const passport = require('passport');
const http = require('http');
const { Server } = require("socket.io");
const authRouter = require('./routes/auth');
const inventoryRouter = require('./routes/inventory');
const ordersRouter = require('./routes/orders');
const customersRouter = require('./routes/customers');
const chatRouter = require('./routes/chat');
const shopsRouter = require('./routes/shops');
const db = require('./db');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads')); // Serve static files from the 'uploads' directory
app.use(passport.initialize());

app.use('/auth', authRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/customers', customersRouter);
app.use('/api/chat', chatRouter);
app.use('/api/shops', shopsRouter);

app.get('/', (req, res) => {
  res.send('Hello from ShopFlow Connect API!');
});

let users = {}; // to store userId and socketId

io.on('connection', (socket) => {
  console.log('a user connected', socket.id);

  socket.on('storeUserId', (userId) => {
    users[userId] = socket.id;
    console.log('users', users);
  });

  socket.on('sendMessage', async ({ senderId, receiverId, message }) => {
    try {
      const newMessage = await db.query(
        'INSERT INTO chat_messages (sender_id, receiver_id, message) VALUES ($1, $2, $3) RETURNING *',
        [senderId, receiverId, message]
      );

      const receiverSocketId = users[receiverId];
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('receiveMessage', newMessage.rows[0]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // Optionally, emit an error event back to the sender
      // socket.emit('sendMessageError', { message: 'Failed to send message.' });
    }
  });

  socket.on('disconnect', () => {
    console.log('user disconnected');
    for (let userId in users) {
      if (users[userId] === socket.id) {
        delete users[userId];
        break;
      }
    }
  });
});

if (require.main === module) {
  server.listen(port, () => {
    console.log(`Server is running on port: ${port}`);
  });
}

module.exports = server;
