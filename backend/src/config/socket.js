import { Server } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt.js';
import User from '../models/User.js';
import Message from '../models/Message.js';

let io;
const onlineUsers = new Map();

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL?.split(',') || ['http://localhost:3000'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const cookies = socket.handshake.headers.cookie;
      if (!cookies) return next(new Error('No cookies found'));

      let token = null;
      const cookieArray = cookies.split(';');
      for (let i = 0; i < cookieArray.length; i++) {
        const [key, ...val] = cookieArray[i].trim().split('=');
        if (key === 'access_token') {
          token = val.join('=');
          break;
        }
      }

      if (!token) return next(new Error('No access token found'));

      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub).lean();
      if (!user) return next(new Error('User not found'));

      socket.userId = user._id.toString();
      socket.userName = user.name;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    onlineUsers.set(socket.userId, socket.id);
    io.emit('online_users', Array.from(onlineUsers.keys()));

    socket.on('typing', ({ receiverId }) => {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) io.to(receiverSocketId).emit('user_typing', { senderId: socket.userId });
    });

    socket.on('stop_typing', ({ receiverId }) => {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) io.to(receiverSocketId).emit('user_stop_typing', { senderId: socket.userId });
    });

        // ... inside io.on('connection', (socket) => {
    
    socket.on('toggle_reaction', async ({ messageId, emoji, receiverId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg) return;

        const existingIdx = msg.reactions.findIndex(r => r.userId.toString() === socket.userId && r.emoji === emoji);
        
        if (existingIdx > -1) {
          msg.reactions.splice(existingIdx, 1); // Remove if already exists
        } else {
          // Remove previous reaction by this user (only 1 reaction per user)
          msg.reactions = msg.reactions.filter(r => r.userId.toString() !== socket.userId);
          msg.reactions.push({ emoji, userId: socket.userId });
        }

        await msg.save();
        
        const populatedMsg = await Message.findById(msg._id).populate('senderId', 'name').populate('replyTo').lean();
        
        // Emit to both parties
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) io.to(receiverSocketId).emit('message_reaction_updated', populatedMsg);
        socket.emit('message_reaction_updated', populatedMsg);
        
      } catch (err) { console.error(err); }
    });

    socket.on('mark_read', ({ senderId }) => {
      const senderSocketId = onlineUsers.get(senderId);
      if (senderSocketId) io.to(senderSocketId).emit('messages_read', { by: socket.userId });
    });

    socket.on('send_message', async (data) => {
      const { receiverId, content, type, replyTo } = data;
      try {
        // Inside socket.on('send_message', ...)
        const msg = await Message.create({
          senderId: socket.userId,
          receiverId,
          content,
          type: type || 'text',
          fileName: data.fileName || null, // 👈 Add this
          replyTo: replyTo || null
        });

        const populatedMsg = await Message.findById(msg._id)
          .populate('senderId', 'name')
          .populate({
            path: 'replyTo',
            select: 'content type senderId',
            populate: { path: 'senderId', select: 'name' }
          })
          .lean();

        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) io.to(receiverSocketId).emit('receive_message', populatedMsg);
        socket.emit('message_sent', populatedMsg);
      } catch (err) { console.error(err); }
    });

    socket.on('delete_message', async (data) => {
      const { messageId, receiverId } = data;
      try {
        await Message.findByIdAndDelete(messageId);
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) io.to(receiverSocketId).emit('message_deleted', messageId);
        socket.emit('message_deleted', messageId);
      } catch (err) { console.error(err); }
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(socket.userId);
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });
  });

  return io;
}