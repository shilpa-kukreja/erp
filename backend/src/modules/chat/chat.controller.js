import asyncHandler from '../../utils/asyncHandler.js';
import Message from '../../models/Message.js';
import User from '../../models/User.js';

export const getContacts = asyncHandler(async (req, res) => {
  const users = await User.find({ _id: { $ne: req.user._id }, isActive: true })
    .select('name role')
    .lean();
  res.json({ success: true, data: users });
});

export const getMessages = asyncHandler(async (req, res) => {
  const { userId } = req.query;
  const myId = req.user._id;

  const messages = await Message.find({
    $or: [
      { senderId: myId, receiverId: userId },
      { senderId: userId, receiverId: myId },
    ],
  })
  .populate('senderId', 'name')
  .populate('reactions.userId', 'name')
  .populate({
    path: 'replyTo',
    select: 'content type senderId',
    populate: { path: 'senderId', select: 'name' }
  })
  .sort({ createdAt: 1 })
  .lean();

  await Message.updateMany(
    { senderId: userId, receiverId: myId, readAt: null },
    { $set: { readAt: new Date() } }
  );

  res.json({ success: true, data: messages });
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const msg = await Message.findById(req.params.id);
  if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
  if (msg.senderId.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Not authorized' });

  await Message.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Message deleted' });
});

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file provided' });
  res.json({ 
    success: true, 
    data: { 
      url: `/uploads/chat/${req.file.filename}`, 
      name: req.file.originalname 
    } 
  });
});