// 'use client';
// import { useState, useEffect, useRef, memo } from 'react';
// import { io } from 'socket.io-client';
// import { 
//   MessageCircle, X, Send, Image as ImageIcon, Search, ChevronLeft, 
//   CheckCheck, Check, Trash2, Smile, CornerUpLeft, Mic, FileText, 
//   Download, ArrowDown, Paperclip, StopCircle, Copy
// } from 'lucide-react';
// import EmojiPicker from 'emoji-picker-react';
// import { chatApi } from '@/lib/api';
// import { useAuth } from '@/app/components/providers/AuthProvider';
// import { useQuery } from '@tanstack/react-query';

// const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
// const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

// // 👇 MEMOIZED MESSAGE BUBBLE 👇
// const MessageBubble = memo(({ m, isMe, user, onReply, onDelete, onCopy, onReact }) => {
//   const isRead = m.readAt !== null;
//   const reactionGroups = (m.reactions || []).reduce((acc, r) => {
//     acc[r.emoji] = (acc[r.emoji] || 0) + 1;
//     return acc;
//   }, {});

//   return (
//     <div className={`flex group mb-4 ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-200 relative`}>
      
//       {/* 👇 ACTION MENU: Now floats ABOVE the bubble so it never gets cut off 👇 */}
//       <div className={`opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1 bg-white shadow-lg border border-zinc-100 rounded-full p-1 absolute bottom-full mb-2 z-50 ${isMe ? 'right-0' : 'left-0'}`}>
//         {QUICK_EMOJIS.map(e => (
//           <button key={e} onClick={() => onReact(m._id, e)} className="hover:bg-zinc-100 rounded-full p-1.5 text-sm transition-transform hover:scale-110">{e}</button>
//         ))}
//         <button onClick={() => onReply(m)} className="p-1.5 text-zinc-400 hover:text-blue-500 hover:bg-zinc-100 rounded-full" title="Reply"><CornerUpLeft className="h-4 w-4" /></button>
//         {m.type === 'text' && <button onClick={() => onCopy(m.content)} className="p-1.5 text-zinc-400 hover:text-emerald-500 hover:bg-zinc-100 rounded-full" title="Copy"><Copy className="h-4 w-4" /></button>}
//         {isMe && <button onClick={() => onDelete(m._id)} className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-zinc-100 rounded-full" title="Delete"><Trash2 className="h-4 w-4" /></button>}
//       </div>

//       <div className={`relative max-w-[75%] min-w-0 rounded-lg p-2 shadow-sm ${isMe ? 'bg-[#d9fdd3] rounded-tr-none' : 'bg-white rounded-tl-none'} ${m.reactions?.length > 0 ? 'mb-3' : ''}`}>
//         <div className={`absolute top-0 w-3 h-3 ${isMe ? '-right-2 bg-[#d9fdd3]' : '-left-2 bg-white'}`} style={{ clipPath: isMe ? 'polygon(0 0, 0% 100%, 100% 0)' : 'polygon(0 0, 100% 0, 100% 100%)' }} />

//         {m.replyTo && (
//           <div className="bg-black/5 rounded p-1.5 mb-1 border-l-4 border-[#00a884] text-xs">
//             <div className="font-semibold text-[#00a884]">{m.replyTo.senderId?.name || 'User'}</div>
//             <div className="text-zinc-600 truncate">{m.replyTo.type === 'image' ? '📷 Photo' : (m.replyTo.type === 'audio' ? '🎤 Audio' : (m.replyTo.type === 'file' ? '📄 Document' : m.replyTo.content))}</div>
//           </div>
//         )}

//         {!isMe && m.senderId?.name && <div className="text-[11px] font-semibold text-[#00a884] mb-1">{m.senderId.name}</div>}

//         {/* 👇 FIXED IMAGE SCALING: object-contain + max-w-full stops horizontal scrolling 👇 */}
//         {m.type === 'image' && (
//           <div className="max-w-full overflow-hidden rounded-md mb-1">
//             <img src={m.content} alt="attachment" className="max-w-full max-h-64 object-contain" loading="lazy" />
//           </div>
//         )}
        
//         {m.type === 'audio' && <div className="w-64 mt-1"><audio controls className="w-full h-10 custom-audio"><source src={m.content} type="audio/webm" /></audio></div>}
//         {m.type === 'file' && (
//           <a href={m.content} target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-black/5 p-2 rounded-md mb-1 hover:bg-black/10 transition">
//             <div className="h-10 w-10 bg-indigo-100 rounded-lg flex items-center justify-center shrink-0"><FileText className="h-5 w-5 text-indigo-600" /></div>
//             <div className="flex-1 min-w-0"><div className="text-sm font-medium text-zinc-800 truncate">{m.fileName || 'Document'}</div><div className="text-[10px] text-zinc-500">Click to download</div></div>
//             <Download className="h-4 w-4 text-zinc-500" />
//           </a>
//         )}
//         {m.type === 'text' && <p className="text-[14.5px] text-zinc-800 break-words whitespace-pre-wrap leading-relaxed px-1">{m.content}</p>}
        
//         <div className="flex items-center justify-end gap-1 mt-1 px-1">
//           <span className="text-[10px] text-zinc-500">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
//           {isMe && (isRead ? <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" /> : <Check className="h-3.5 w-3.5 text-zinc-400" />)}
//         </div>

//         {Object.keys(reactionGroups).length > 0 && (
//           <div className={`absolute -bottom-3 flex gap-1 ${isMe ? 'right-0' : 'left-0'}`}>
//             {Object.entries(reactionGroups).map(([emoji, count]) => (
//               <span key={emoji} className="bg-white border border-zinc-200 shadow-sm rounded-full px-1.5 py-0.5 text-[11px] flex items-center gap-0.5">
//                 {emoji} {count > 1 && <span className="text-zinc-500 font-medium">{count}</span>}
//               </span>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// });
// MessageBubble.displayName = 'MessageBubble';


// export function ChatWidget() {
//   const { user, loading: authLoading } = useAuth();
//   const [isOpen, setIsOpen] = useState(false);
//   const [socket, setSocket] = useState(null);
//   const [isSocketConnected, setIsSocketConnected] = useState(false);
//   const [activeChat, setActiveChat] = useState(null);
//   const [messages, setMessages] = useState([]);
//   const [input, setInput] = useState('');
//   const [onlineUsers, setOnlineUsers] = useState([]);
  
//   const [searchTerm, setSearchTerm] = useState('');
//   const [chatSearch, setChatSearch] = useState('');
  
//   const [isTyping, setIsTyping] = useState(false);
//   const [replyTo, setReplyTo] = useState(null);
//   const [showEmoji, setShowEmoji] = useState(false);
//   const [unreadCounts, setUnreadCounts] = useState({});
//   const [isRecording, setIsRecording] = useState(false);
//   const [mediaRecorder, setMediaRecorder] = useState(null);
//   const [showScrollBottom, setShowScrollBottom] = useState(false);
//   const [isDragging, setIsDragging] = useState(false);
  
//   const audioChunksRef = useRef([]);
//   const messagesEndRef = useRef(null);
//   const typingTimeoutRef = useRef(null);
//   const activeChatRef = useRef(null);

//   useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

//   const contactsQ = useQuery({ queryKey: ['chat-contacts'], queryFn: chatApi.getContacts, enabled: isOpen && !!user });

//   const playPopSound = () => {
//     try {
//       const audio = new Audio('https://cdn.pixabay.com/audio/2022/03/15/audio_224c9b18ca.mp3');
//       audio.volume = 0.5;
//       audio.play();
//     } catch (e) { }
//   };

//   useEffect(() => {
//     if (!user || authLoading) return;
//     const newSocket = io(SOCKET_URL, { withCredentials: true, transports: ['websocket', 'polling'] });

//     newSocket.on('connect', () => setIsSocketConnected(true));
//     newSocket.on('disconnect', () => setIsSocketConnected(false));
//     newSocket.on('online_users', setOnlineUsers);

//     newSocket.on('receive_message', (msg) => {
//       const senderId = typeof msg.senderId === 'object' ? msg.senderId._id : msg.senderId;
//       if (activeChatRef.current && activeChatRef.current._id === senderId) {
//         setMessages((prev) => prev.find(m => m._id === msg._id) ? prev : [...prev, msg]);
//         newSocket.emit('mark_read', { senderId });
//       } else {
//         setUnreadCounts(prev => ({ ...prev, [senderId]: (prev[senderId] || 0) + 1 }));
//       }
//       if (document.hidden || !activeChatRef.current || activeChatRef.current._id !== senderId) playPopSound();
//     });

//     newSocket.on('message_sent', (msg) => setMessages((prev) => [...prev, msg]));
//     newSocket.on('message_deleted', (msgId) => setMessages((prev) => prev.filter(m => m._id !== msgId)));
//     newSocket.on('message_reaction_updated', (updatedMsg) => {
//       setMessages((prev) => prev.map(m => m._id === updatedMsg._id ? updatedMsg : m));
//     });
//     newSocket.on('user_typing', ({ senderId }) => {
//       if (activeChatRef.current && activeChatRef.current._id === senderId) setIsTyping(true);
//     });
//     newSocket.on('user_stop_typing', () => setIsTyping(false));
//     newSocket.on('messages_read', ({ by }) => {
//       if (activeChatRef.current && activeChatRef.current._id === by) {
//         setMessages((prev) => prev.map(m => {
//           const senderId = typeof m.senderId === 'object' ? m.senderId._id : m.senderId;
//           return senderId === user.id ? { ...m, readAt: new Date() } : m;
//         }));
//       }
//     });

//     setSocket(newSocket);
//     return () => newSocket.close();
//   }, [user, authLoading]);

//   const messagesQ = useQuery({ 
//     queryKey: ['chat-messages', activeChat?._id], 
//     queryFn: () => chatApi.getMessages(activeChat._id),
//     enabled: !!activeChat 
//   });

//   useEffect(() => {
//     if (messagesQ.data) {
//       setMessages(messagesQ.data.data);
//       if (socket && activeChat) socket.emit('mark_read', { senderId: activeChat._id });
//       setUnreadCounts(prev => ({ ...prev, [activeChat._id]: 0 }));
//       setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
//     }
//   }, [messagesQ.data, activeChat, socket]);

//   const handleScroll = (e) => {
//     const { scrollTop, scrollHeight, clientHeight } = e.target;
//     setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 200);
//   };

//   const handleInput = (e) => {
//     setInput(e.target.value);
//     if (!socket || !activeChat) return;
//     socket.emit('typing', { receiverId: activeChat._id });
//     if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
//     typingTimeoutRef.current = setTimeout(() => socket.emit('stop_typing', { receiverId: activeChat._id }), 1500);
//   };

//   const handleSend = (e) => {
//     if (e) e.preventDefault();
//     if ((!input.trim() && !replyTo) || !socket || !activeChat) return;
    
//     socket.emit('send_message', { receiverId: activeChat._id, content: input, type: 'text', replyTo: replyTo ? replyTo._id : null });
//     setInput('');
//     setReplyTo(null);
//     setShowEmoji(false);
//     socket.emit('stop_typing', { receiverId: activeChat._id });
//   };

//   const handleDrop = async (e) => {
//     e.preventDefault();
//     setIsDragging(false);
//     const file = e.dataTransfer.files[0];
//     if (!file) return;
//     handleFileUpload(file, file.type.startsWith('image/') ? 'image' : 'file');
//   };

//   const handleFileUpload = async (file, type) => {
//     if (!file || !socket || !activeChat) return;
//     try {
//       const res = await chatApi.uploadFile(file);
//       socket.emit('send_message', { receiverId: activeChat._id, content: `${SOCKET_URL}${res.data.url}`, type: type, fileName: res.data.name, replyTo: replyTo ? replyTo._id : null });
//       setReplyTo(null);
//     } catch (err) { alert('Upload failed'); }
//   };

//   const toggleReaction = (msgId, emoji) => {
//     if (!socket || !activeChat) return;
//     socket.emit('toggle_reaction', { messageId: msgId, emoji, receiverId: activeChat._id });
//   };

//   const copyToClipboard = (text) => {
//     navigator.clipboard.writeText(text);
//   };

//   const startRecording = async () => {
//     try {
//       const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
//       const recorder = new MediaRecorder(stream);
//       audioChunksRef.current = [];
//       recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
//       recorder.onstop = () => {
//         const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
//         handleFileUpload(new File([audioBlob], 'voice-note.webm', { type: 'audio/webm' }), 'audio');
//         stream.getTracks().forEach(track => track.stop());
//       };
//       recorder.start();
//       setMediaRecorder(recorder);
//       setIsRecording(true);
//     } catch (err) { alert('Microphone access denied.'); }
//   };

//   const stopRecording = () => {
//     if (mediaRecorder && mediaRecorder.state !== 'inactive') {
//       mediaRecorder.stop();
//       setIsRecording(false);
//     }
//   };

//   const formatDate = (dateString) => {
//     const date = new Date(dateString);
//     const today = new Date();
//     const yesterday = new Date();
//     yesterday.setDate(today.getDate() - 1);
//     if (date.toDateString() === today.toDateString()) return 'TODAY';
//     if (date.toDateString() === yesterday.toDateString()) return 'YESTERDAY';
//     return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
//   };

//   if (authLoading || !user) return null;

//   const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);
//   const contacts = contactsQ.data?.data || [];
//   const filteredContacts = contacts.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
//   const displayMessages = messages.filter(m => chatSearch ? (m.type === 'text' && m.content.toLowerCase().includes(chatSearch.toLowerCase())) : true);

//   let lastDate = null;

//   return (
//     <>
//       <button onClick={() => setIsOpen(!isOpen)} className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#00a884] text-white shadow-xl hover:scale-105 transition-transform">
//         {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
//         {!isOpen && totalUnread > 0 && <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-white animate-bounce">{totalUnread}</span>}
//       </button>

//       {isOpen && (
//         <div 
//           className="fixed bottom-24 right-6 z-50 flex h-[600px] w-[380px] md:w-[900px] overflow-hidden rounded-xl bg-white shadow-2xl border border-zinc-200"
//           onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
//           onDragLeave={() => setIsDragging(false)}
//           onDrop={handleDrop}
//         >
//           {isDragging && (
//             <div className="absolute inset-0 z-50 bg-[#00a884]/20 backdrop-blur-sm border-4 border-dashed border-[#00a884] flex flex-col items-center justify-center text-[#00a884]">
//               <Download className="h-12 w-12 mb-2 animate-bounce" />
//               <h2 className="text-xl font-bold">Drop file to send</h2>
//             </div>
//           )}

//           <div className={`w-full md:w-80 border-r border-zinc-200 bg-white flex flex-col ${activeChat ? 'hidden md:flex' : 'flex'}`}>
//             <div className="bg-[#00a884] px-4 py-3 flex items-center justify-between">
//               <h3 className="font-semibold text-white text-lg">Chats</h3>
//               <span className={`text-[10px] px-2 py-0.5 rounded-full ${isSocketConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
//                 {isSocketConnected ? 'Connected' : 'Connecting...'}
//               </span>
//             </div>
//             <div className="p-2 border-b border-zinc-100 bg-white">
//               <div className="relative">
//                 <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
//                 <input className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#00a884]" placeholder="Search contacts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
//               </div>
//             </div>
//             <div className="flex-1 overflow-y-auto custom-scrollbar bg-white">
//               {filteredContacts.map((c) => (
//                 <div key={c._id} onClick={() => { setActiveChat(c); setChatSearch(''); }} className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-zinc-50 transition-colors ${activeChat?._id === c._id ? 'bg-zinc-100' : ''}`}>
//                   <div className="relative shrink-0">
//                     <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center font-bold text-indigo-700 text-lg border border-zinc-200">{c.name.charAt(0)}</div>
//                     {onlineUsers.includes(c._id) && <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-[#25d366] border-2 border-white" />}
//                   </div>
//                   <div className="flex-1 min-w-0">
//                     <div className="font-medium text-zinc-900 truncate flex justify-between items-center">
//                       {c.name}
//                       {unreadCounts[c._id] > 0 && <span className="bg-[#25d366] text-white text-[10px] px-2 py-0.5 rounded-full">{unreadCounts[c._id]}</span>}
//                     </div>
//                     <div className="text-xs text-zinc-500 capitalize truncate">{c.role}</div>
//                   </div>
//                 </div>
//               ))}
//             </div>
//           </div>

//           <div className={`flex-1 flex flex-col bg-[#efeae2] relative ${!activeChat ? 'hidden md:flex' : 'flex'}`}>
//             <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundSize: 'cover' }} />

//             {activeChat ? (
//               <>
//                 <div className="bg-[#00a884] px-4 py-3 flex items-center justify-between text-white z-10 shadow-sm">
//                   <div className="flex items-center gap-3">
//                     <button className="md:hidden" onClick={() => setActiveChat(null)}><ChevronLeft className="h-6 w-6" /></button>
//                     <div className="h-10 w-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-white border border-white/30">{activeChat.name.charAt(0)}</div>
//                     <div>
//                       <div className="font-medium text-base">{activeChat.name}</div>
//                       <div className="text-xs text-white/80 h-4">
//                         {isTyping ? <span className="text-[#d9fdd3] animate-pulse">typing...</span> : (onlineUsers.includes(activeChat._id) ? 'online' : 'offline')}
//                       </div>
//                     </div>
//                   </div>
//                   <div className="relative">
//                     <Search className="absolute left-2 top-1.5 h-4 w-4 text-white/70" />
//                     <input type="text" placeholder="Search in chat..." value={chatSearch} onChange={(e) => setChatSearch(e.target.value)} className="bg-white/20 text-white placeholder-white/70 text-sm rounded-full pl-8 pr-3 py-1.5 focus:outline-none focus:bg-white/30 w-32 focus:w-48 transition-all" />
//                   </div>
//                 </div>

//                 {/* 👇 ADDED overflow-x-hidden HERE to fix horizontal scrollbar 👇 */}
//                 <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-1 z-10 custom-scrollbar relative" onScroll={handleScroll}>
//                   {displayMessages.map((m) => {
//                     const senderId = typeof m.senderId === 'object' ? m.senderId._id : m.senderId;
//                     const isMe = senderId === user.id || senderId === user._id;
                    
//                     const msgDate = new Date(m.createdAt).toDateString();
//                     const showDate = msgDate !== lastDate;
//                     if (showDate) lastDate = msgDate;

//                     return (
//                       <div key={m._id}>
//                         {showDate && <div className="flex justify-center my-4"><span className="bg-white/90 text-zinc-500 text-[11px] font-medium px-3 py-1 rounded-lg shadow-sm uppercase tracking-wide">{formatDate(m.createdAt)}</span></div>}
                        
//                         <MessageBubble 
//                           m={m} 
//                           isMe={isMe} 
//                           user={user} 
//                           onReply={setReplyTo} 
//                           onDelete={(id) => socket.emit('delete_message', { messageId: id, receiverId: activeChat._id })} 
//                           onCopy={copyToClipboard} 
//                           onReact={toggleReaction} 
//                         />
//                       </div>
//                     );
//                   })}
//                   <div ref={messagesEndRef} />
//                 </div>

//                 {showScrollBottom && (
//                   <button onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })} className="absolute bottom-24 right-6 bg-white text-zinc-600 p-2 rounded-full shadow-lg border border-zinc-200 z-20 hover:bg-zinc-50"><ArrowDown className="h-5 w-5" /></button>
//                 )}

//                 {replyTo && (
//                   <div className="bg-[#f0f2f5] px-3 py-2 border-l-4 border-[#00a884] flex justify-between items-center z-10">
//                     <div className="truncate">
//                       <div className="text-xs font-semibold text-[#00a884]">Replying to {replyTo.senderId?.name || 'User'}</div>
//                       <div className="text-sm text-zinc-600 truncate">{replyTo.type === 'image' ? '📷 Photo' : (replyTo.type === 'audio' ? '🎤 Audio' : (replyTo.type === 'file' ? '📄 Document' : replyTo.content))}</div>
//                     </div>
//                     <button onClick={() => setReplyTo(null)} className="text-zinc-500 hover:text-zinc-800"><X className="h-5 w-5" /></button>
//                   </div>
//                 )}

//                 <div className="bg-[#f0f2f5] p-3 flex items-end gap-1 z-10 relative">
//                   {showEmoji && (
//                     <div className="absolute bottom-16 left-2 z-50 shadow-2xl rounded-lg">
//                       <EmojiPicker onEmojiClick={(e) => setInput(prev => prev + e.emoji)} height={350} width={300} />
//                     </div>
//                   )}

//                   <button onClick={() => setShowEmoji(!showEmoji)} className="cursor-pointer text-zinc-500 hover:text-zinc-700 p-2 mb-0.5"><Smile className="h-6 w-6" /></button>
                  
//                   <div className="relative group">
//                      <button className="cursor-pointer text-zinc-500 hover:text-zinc-700 p-2 mb-0.5"><Paperclip className="h-6 w-6" /></button>
//                      <div className="absolute bottom-12 left-0 bg-white border rounded-lg shadow-lg hidden group-hover:block w-32 z-50 overflow-hidden">
//                         <label className="flex items-center gap-2 p-3 hover:bg-zinc-50 cursor-pointer text-sm"><ImageIcon className="h-4 w-4 text-indigo-500" /> Photo<input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e.target.files[0], 'image')} /></label>
//                         <label className="flex items-center gap-2 p-3 hover:bg-zinc-50 cursor-pointer text-sm border-t"><FileText className="h-4 w-4 text-emerald-500" /> Document<input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.txt" className="hidden" onChange={(e) => handleFileUpload(e.target.files[0], 'file')} /></label>
//                      </div>
//                   </div>

//                   {isRecording ? (
//                     <div className="flex-1 flex items-center gap-3 bg-red-50 rounded-lg px-4 py-2 border border-red-200">
//                       <div className="h-3 w-3 bg-red-500 rounded-full animate-pulse" />
//                       <span className="text-red-500 text-sm font-medium flex-1">Recording audio...</span>
//                       <button onClick={stopRecording} className="text-red-500 hover:text-red-700"><StopCircle className="h-6 w-6" /></button>
//                     </div>
//                   ) : (
//                     <form onSubmit={handleSend} className="flex-1 flex items-end gap-2">
//                       <input type="text" value={input} onChange={handleInput} placeholder="Type a message" className="flex-1 rounded-lg px-4 py-2.5 text-sm focus:outline-none bg-white shadow-sm border border-transparent focus:border-[#00a884]" />
//                     </form>
//                   )}

//                   {input.trim() || replyTo ? (
//                     <button onClick={handleSend} className="bg-[#00a884] text-white p-2.5 rounded-full hover:bg-[#008f6f] transition shadow-sm mb-0.5"><Send className="h-5 w-5" /></button>
//                   ) : (
//                     !isRecording && <button onClick={startRecording} className="bg-[#00a884] text-white p-2.5 rounded-full hover:bg-[#008f6f] transition shadow-sm mb-0.5"><Mic className="h-5 w-5" /></button>
//                   )}
//                 </div>
//               </>
//             ) : (
//               <div className="flex h-full flex-col items-center justify-center text-zinc-500 text-sm z-10 bg-[#f0f2f5]/80 backdrop-blur-sm">
//                 <div className="h-24 w-24 rounded-full bg-zinc-200 flex items-center justify-center mb-4"><MessageCircle className="h-10 w-10 text-zinc-400" /></div>
//                 <h2 className="text-xl font-light text-zinc-600 mb-2">ERP Web Chat</h2>
//                 <p className="text-zinc-400">Send messages, files, or voice notes securely.</p>
//               </div>
//             )}
//           </div>
//         </div>
//       )}
//     </>
//   );
// }


'use client';
import { useState, useEffect, useRef, memo } from 'react';
import { io } from 'socket.io-client';
import {
  MessageCircle, X, Send, Image as ImageIcon, Search, ChevronLeft,
  CheckCheck, Check, Trash2, Smile, CornerUpLeft, Mic, FileText,
  Download, ArrowDown, Paperclip, StopCircle, Copy,
} from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import { chatApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useQuery } from '@tanstack/react-query';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

// 👇 MEMOIZED MESSAGE BUBBLE 👇
const MessageBubble = memo(({ m, isMe, user, onReply, onDelete, onCopy, onReact }) => {
  const isRead = m.readAt !== null;
  const reactionGroups = (m.reactions || []).reduce((acc, r) => {
    acc[r.emoji] = (acc[r.emoji] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className={`flex group mb-4 ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-200 relative`}>
      {/* Action menu */}
      <div className={`opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1 bg-white shadow-lg border border-zinc-100 rounded-full p-1 absolute bottom-full mb-2 z-50 ${isMe ? 'right-0' : 'left-0'}`}>
        {QUICK_EMOJIS.map(e => (
          <button key={e} onClick={() => onReact(m._id, e)} className="hover:bg-zinc-100 rounded-full p-1.5 text-sm transition-transform hover:scale-110">{e}</button>
        ))}
        <button onClick={() => onReply(m)} className="p-1.5 text-zinc-400 hover:text-blue-500 hover:bg-zinc-100 rounded-full" title="Reply"><CornerUpLeft className="h-4 w-4" /></button>
        {m.type === 'text' && <button onClick={() => onCopy(m.content)} className="p-1.5 text-zinc-400 hover:text-emerald-500 hover:bg-zinc-100 rounded-full" title="Copy"><Copy className="h-4 w-4" /></button>}
        {isMe && <button onClick={() => onDelete(m._id)} className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-zinc-100 rounded-full" title="Delete"><Trash2 className="h-4 w-4" /></button>}
      </div>

      <div className={`relative max-w-[75%] min-w-0 rounded-lg p-2 shadow-sm ${isMe ? 'bg-[#d9fdd3] rounded-tr-none' : 'bg-white rounded-tl-none'} ${m.reactions?.length > 0 ? 'mb-3' : ''}`}>
        <div className={`absolute top-0 w-3 h-3 ${isMe ? '-right-2 bg-[#d9fdd3]' : '-left-2 bg-white'}`} style={{ clipPath: isMe ? 'polygon(0 0, 0% 100%, 100% 0)' : 'polygon(0 0, 100% 0, 100% 100%)' }} />

        {m.replyTo && (
          <div className="bg-black/5 rounded p-1.5 mb-1 border-l-4 border-[#00a884] text-xs">
            <div className="font-semibold text-[#00a884]">{m.replyTo.senderId?.name || 'User'}</div>
            <div className="text-zinc-600 truncate">{m.replyTo.type === 'image' ? '📷 Photo' : (m.replyTo.type === 'audio' ? '🎤 Audio' : (m.replyTo.type === 'file' ? '📄 Document' : m.replyTo.content))}</div>
          </div>
        )}

        {!isMe && m.senderId?.name && <div className="text-[11px] font-semibold text-[#00a884] mb-1">{m.senderId.name}</div>}

        {m.type === 'image' && (
          <div className="max-w-full overflow-hidden rounded-md mb-1">
            <img src={m.content} alt="attachment" className="max-w-full max-h-64 object-contain" loading="lazy" />
          </div>
        )}

        {m.type === 'audio' && <div className="w-64 mt-1"><audio controls className="w-full h-10 custom-audio"><source src={m.content} type="audio/webm" /></audio></div>}
        {m.type === 'file' && (
          <a href={m.content} target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-black/5 p-2 rounded-md mb-1 hover:bg-black/10 transition">
            <div className="h-10 w-10 bg-indigo-100 rounded-lg flex items-center justify-center shrink-0"><FileText className="h-5 w-5 text-indigo-600" /></div>
            <div className="flex-1 min-w-0"><div className="text-sm font-medium text-zinc-800 truncate">{m.fileName || 'Document'}</div><div className="text-[10px] text-zinc-500">Click to download</div></div>
            <Download className="h-4 w-4 text-zinc-500" />
          </a>
        )}
        {m.type === 'text' && <p className="text-[14.5px] text-zinc-800 break-words whitespace-pre-wrap leading-relaxed px-1">{m.content}</p>}

        <div className="flex items-center justify-end gap-1 mt-1 px-1">
          <span className="text-[10px] text-zinc-500">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          {isMe && (isRead ? <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" /> : <Check className="h-3.5 w-3.5 text-zinc-400" />)}
        </div>

        {Object.keys(reactionGroups).length > 0 && (
          <div className={`absolute -bottom-3 flex gap-1 ${isMe ? 'right-0' : 'left-0'}`}>
            {Object.entries(reactionGroups).map(([emoji, count]) => (
              <span key={emoji} className="bg-white border border-zinc-200 shadow-sm rounded-full px-1.5 py-0.5 text-[11px] flex items-center gap-0.5">
                {emoji} {count > 1 && <span className="text-zinc-500 font-medium">{count}</span>}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
MessageBubble.displayName = 'MessageBubble';


export function ChatWidget() {
  const { user, loading: authLoading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [socket, setSocket] = useState(null);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [chatSearch, setChatSearch] = useState('');

  const [isTyping, setIsTyping] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // ✨ New states for FAB animations + hover preview
  const [pulseNew, setPulseNew] = useState(false);
  const [lastPreview, setLastPreview] = useState(null);

  const audioChunksRef = useRef([]);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const activeChatRef = useRef(null);

  useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

  const contactsQ = useQuery({
    queryKey: ['chat-contacts'],
    queryFn: chatApi.getContacts,
    enabled: isOpen && !!user,
  });

  const playPopSound = () => {
    try {
      const audio = new Audio('https://cdn.pixabay.com/audio/2022/03/15/audio_224c9b18ca.mp3');
      audio.volume = 0.5;
      audio.play();
    } catch (e) {}
  };

  useEffect(() => {
    if (!user || authLoading) return;
    const newSocket = io(SOCKET_URL, { withCredentials: true, transports: ['websocket', 'polling'] });

    newSocket.on('connect', () => setIsSocketConnected(true));
    newSocket.on('disconnect', () => setIsSocketConnected(false));
    newSocket.on('online_users', setOnlineUsers);

    newSocket.on('receive_message', (msg) => {
      const senderId = typeof msg.senderId === 'object' ? msg.senderId._id : msg.senderId;
      if (activeChatRef.current && activeChatRef.current._id === senderId) {
        setMessages((prev) => (prev.find((m) => m._id === msg._id) ? prev : [...prev, msg]));
        newSocket.emit('mark_read', { senderId });
      } else {
        setUnreadCounts((prev) => ({ ...prev, [senderId]: (prev[senderId] || 0) + 1 }));

        // ✨ Capture the last unread message for the hover preview
        setLastPreview({
          senderId,
          senderName: typeof msg.senderId === 'object' ? msg.senderId.name || 'Someone' : 'Someone',
          content: msg.content,
          type: msg.type,
          fileName: msg.fileName,
          at: new Date(),
        });
      }

      if (document.hidden || !activeChatRef.current || activeChatRef.current._id !== senderId) {
        playPopSound();
        // ✨ Trigger ripple animation on the FAB
        setPulseNew(true);
        setTimeout(() => setPulseNew(false), 1200);
      }
    });

    newSocket.on('message_sent', (msg) => setMessages((prev) => [...prev, msg]));
    newSocket.on('message_deleted', (msgId) => setMessages((prev) => prev.filter((m) => m._id !== msgId)));
    newSocket.on('message_reaction_updated', (updatedMsg) => {
      setMessages((prev) => prev.map((m) => (m._id === updatedMsg._id ? updatedMsg : m)));
    });
    newSocket.on('user_typing', ({ senderId }) => {
      if (activeChatRef.current && activeChatRef.current._id === senderId) setIsTyping(true);
    });
    newSocket.on('user_stop_typing', () => setIsTyping(false));
    newSocket.on('messages_read', ({ by }) => {
      if (activeChatRef.current && activeChatRef.current._id === by) {
        setMessages((prev) =>
          prev.map((m) => {
            const senderId = typeof m.senderId === 'object' ? m.senderId._id : m.senderId;
            return senderId === user.id ? { ...m, readAt: new Date() } : m;
          })
        );
      }
    });

    setSocket(newSocket);
    return () => newSocket.close();
  }, [user, authLoading]);

  const messagesQ = useQuery({
    queryKey: ['chat-messages', activeChat?._id],
    queryFn: () => chatApi.getMessages(activeChat._id),
    enabled: !!activeChat,
  });

  useEffect(() => {
    if (messagesQ.data) {
      setMessages(messagesQ.data.data);
      if (socket && activeChat) socket.emit('mark_read', { senderId: activeChat._id });
      setUnreadCounts((prev) => ({ ...prev, [activeChat._id]: 0 }));

      // ✨ Clear preview if it matches the now-read conversation
      setLastPreview((lp) => (lp && lp.senderId === activeChat._id ? null : lp));

      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [messagesQ.data, activeChat, socket]);

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 200);
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    if (!socket || !activeChat) return;
    socket.emit('typing', { receiverId: activeChat._id });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => socket.emit('stop_typing', { receiverId: activeChat._id }), 1500);
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    if ((!input.trim() && !replyTo) || !socket || !activeChat) return;

    socket.emit('send_message', {
      receiverId: activeChat._id,
      content: input,
      type: 'text',
      replyTo: replyTo ? replyTo._id : null,
    });
    setInput('');
    setReplyTo(null);
    setShowEmoji(false);
    socket.emit('stop_typing', { receiverId: activeChat._id });
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    handleFileUpload(file, file.type.startsWith('image/') ? 'image' : 'file');
  };

  const handleFileUpload = async (file, type) => {
    if (!file || !socket || !activeChat) return;
    try {
      const res = await chatApi.uploadFile(file);
      socket.emit('send_message', {
        receiverId: activeChat._id,
        content: `${SOCKET_URL}${res.data.url}`,
        type: type,
        fileName: res.data.name,
        replyTo: replyTo ? replyTo._id : null,
      });
      setReplyTo(null);
    } catch (err) {
      alert('Upload failed');
    }
  };

  const toggleReaction = (msgId, emoji) => {
    if (!socket || !activeChat) return;
    socket.emit('toggle_reaction', { messageId: msgId, emoji, receiverId: activeChat._id });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        handleFileUpload(new File([audioBlob], 'voice-note.webm', { type: 'audio/webm' }), 'audio');
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      alert('Microphone access denied.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return 'TODAY';
    if (date.toDateString() === yesterday.toDateString()) return 'YESTERDAY';
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (authLoading || !user) return null;

  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);
  const contacts = contactsQ.data?.data || [];
  const filteredContacts = contacts.filter((c) => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
  const displayMessages = messages.filter((m) =>
    chatSearch ? m.type === 'text' && m.content.toLowerCase().includes(chatSearch.toLowerCase()) : true
  );

  // ✨ Toggle handler — clears the tooltip preview on open
  const toggleChat = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) setLastPreview(null);
  };

  // ✨ Human-readable preview text for the tooltip
  const previewText = (() => {
    if (!lastPreview) return '';
    if (lastPreview.type === 'image') return '📷 Photo';
    if (lastPreview.type === 'audio') return '🎤 Voice note';
    if (lastPreview.type === 'file') return `📄 ${lastPreview.fileName || 'Document'}`;
    return lastPreview.content || '';
  })();

  const showPreview = !isOpen && lastPreview && totalUnread > 0;

  let lastDate = null;

  return (
    <>
      {/* ===== FAB WRAPPER (with hover preview) ===== */}
      <div className="fixed bottom-6 right-6 z-50 group">

        {/* ===== HOVER PREVIEW TOOLTIP ===== */}
        {showPreview && (
          <button
            type="button"
            onClick={toggleChat}
            aria-label={`Open chat — new from ${lastPreview.senderName}`}
            className="absolute right-full top-1/2 mr-3 -translate-y-1/2 cursor-pointer text-left opacity-0 translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 animate-[chat-tooltip-in_0.25s_ease-out]"
          >
            <div className="relative flex max-w-[300px] items-center gap-2.5 rounded-xl bg-zinc-900 px-3 py-2.5 shadow-xl shadow-black/40 ring-1 ring-white/10">
              {/* Avatar */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 text-[11px] font-bold text-white ring-1 ring-white/20">
                {lastPreview.senderName?.charAt(0)?.toUpperCase() || '?'}
              </div>

              {/* Content */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[11px] font-semibold text-white">
                    {lastPreview.senderName}
                  </span>
                  <span className="shrink-0 rounded-full bg-[#25d366] px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-zinc-300">
                  {previewText}
                </div>
              </div>

              {/* Arrow pointing right toward FAB */}
              <span className="absolute -right-1 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 bg-zinc-900" />
            </div>
          </button>
        )}

        {/* ===== FLOATING ACTION BUTTON ===== */}
        <button
          onClick={toggleChat}
          aria-label={isOpen ? 'Close chat' : 'Open chat'}
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#25d366] to-[#00a884] text-white shadow-xl shadow-[#00a884]/40 transition-all duration-300 hover:scale-110 hover:shadow-2xl hover:shadow-[#00a884]/60 active:scale-95 animate-[chat-fab-pop_0.6s_cubic-bezier(0.34,1.56,0.64,1)]"
        >
          {/* Pulse rings when closed + has unread */}
          {!isOpen && totalUnread > 0 && (
            <>
              <span className="pointer-events-none absolute inset-0 rounded-full bg-[#25d366] opacity-30 animate-ping" />
              <span className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#25d366] animate-[chat-pulse-ring_2s_ease-out_infinite]" />
              <span className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#25d366] animate-[chat-pulse-ring_2s_ease-out_infinite_1s]" />
            </>
          )}

          {/* One-shot ripple on new message */}
          {pulseNew && (
            <span className="pointer-events-none absolute inset-0 rounded-full bg-white/40 animate-[chat-ripple_1.2s_ease-out_forwards]" />
          )}

          {/* Icon morph: MessageCircle ⇄ X */}
          <span className="relative flex h-6 w-6 items-center justify-center">
            <MessageCircle
              className={`absolute h-6 w-6 transition-all duration-300 ease-out ${
                isOpen ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
              }`}
            />
            <X
              className={`absolute h-6 w-6 transition-all duration-300 ease-out ${
                isOpen ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'
              }`}
            />
          </span>

          {/* Unread badge — bounces gently */}
          {!isOpen && totalUnread > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white shadow-lg shadow-red-500/50 ring-2 ring-white animate-[chat-badge-bounce_1.2s_ease-in-out_infinite]">
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          )}

          {/* Soft inner sheen on hover */}
          <span className="pointer-events-none absolute inset-0 rounded-full bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-15" />
        </button>
      </div>

      {/* ===== WIDGET PANEL ===== */}
      {isOpen && (
        <div
          className="fixed bottom-24 right-6 z-50 flex h-[600px] w-[380px] md:w-[900px] overflow-hidden rounded-xl bg-white shadow-2xl border border-zinc-200 animate-[chat-widget-open_0.35s_cubic-bezier(0.34,1.56,0.64,1)] origin-bottom-right"
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          {isDragging && (
            <div className="absolute inset-0 z-50 bg-[#00a884]/20 backdrop-blur-sm border-4 border-dashed border-[#00a884] flex flex-col items-center justify-center text-[#00a884]">
              <Download className="h-12 w-12 mb-2 animate-bounce" />
              <h2 className="text-xl font-bold">Drop file to send</h2>
            </div>
          )}

          <div className={`w-full md:w-80 border-r border-zinc-200 bg-white flex flex-col ${activeChat ? 'hidden md:flex' : 'flex'}`}>
            <div className="bg-[#00a884] px-4 py-3 flex items-center justify-between">
              <h3 className="font-semibold text-white text-lg">Chats</h3>
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${isSocketConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {isSocketConnected ? 'Connected' : 'Connecting...'}
              </span>
            </div>
            <div className="p-2 border-b border-zinc-100 bg-white">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <input
                  className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#00a884]"
                  placeholder="Search contacts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar bg-white">
              {filteredContacts.map((c) => (
                <div
                  key={c._id}
                  onClick={() => { setActiveChat(c); setChatSearch(''); }}
                  className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-zinc-50 transition-colors ${activeChat?._id === c._id ? 'bg-zinc-100' : ''}`}
                >
                  <div className="relative shrink-0">
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center font-bold text-indigo-700 text-lg border border-zinc-200">
                      {c.name.charAt(0)}
                    </div>
                    {onlineUsers.includes(c._id) && (
                      <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-[#25d366] border-2 border-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-zinc-900 truncate flex justify-between items-center">
                      {c.name}
                      {unreadCounts[c._id] > 0 && (
                        <span className="bg-[#25d366] text-white text-[10px] px-2 py-0.5 rounded-full">
                          {unreadCounts[c._id]}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500 capitalize truncate">{c.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`flex-1 flex flex-col bg-[#efeae2] relative ${!activeChat ? 'hidden md:flex' : 'flex'}`}>
            <div
              className="absolute inset-0 opacity-[0.06] pointer-events-none"
              style={{
                backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")',
                backgroundSize: 'cover',
              }}
            />

            {activeChat ? (
              <>
                <div className="bg-[#00a884] px-4 py-3 flex items-center justify-between text-white z-10 shadow-sm">
                  <div className="flex items-center gap-3">
                    <button className="md:hidden" onClick={() => setActiveChat(null)}>
                      <ChevronLeft className="h-6 w-6" />
                    </button>
                    <div className="h-10 w-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-white border border-white/30">
                      {activeChat.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-medium text-base">{activeChat.name}</div>
                      <div className="text-xs text-white/80 h-4">
                        {isTyping ? (
                          <span className="text-[#d9fdd3] animate-pulse">typing...</span>
                        ) : onlineUsers.includes(activeChat._id) ? (
                          'online'
                        ) : (
                          'offline'
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-2 top-1.5 h-4 w-4 text-white/70" />
                    <input
                      type="text"
                      placeholder="Search in chat..."
                      value={chatSearch}
                      onChange={(e) => setChatSearch(e.target.value)}
                      className="bg-white/20 text-white placeholder-white/70 text-sm rounded-full pl-8 pr-3 py-1.5 focus:outline-none focus:bg-white/30 w-32 focus:w-48 transition-all"
                    />
                  </div>
                </div>

                <div
                  className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-1 z-10 custom-scrollbar relative"
                  onScroll={handleScroll}
                >
                  {displayMessages.map((m) => {
                    const senderId = typeof m.senderId === 'object' ? m.senderId._id : m.senderId;
                    const isMe = senderId === user.id || senderId === user._id;

                    const msgDate = new Date(m.createdAt).toDateString();
                    const showDate = msgDate !== lastDate;
                    if (showDate) lastDate = msgDate;

                    return (
                      <div key={m._id}>
                        {showDate && (
                          <div className="flex justify-center my-4">
                            <span className="bg-white/90 text-zinc-500 text-[11px] font-medium px-3 py-1 rounded-lg shadow-sm uppercase tracking-wide">
                              {formatDate(m.createdAt)}
                            </span>
                          </div>
                        )}

                        <MessageBubble
                          m={m}
                          isMe={isMe}
                          user={user}
                          onReply={setReplyTo}
                          onDelete={(id) => socket.emit('delete_message', { messageId: id, receiverId: activeChat._id })}
                          onCopy={copyToClipboard}
                          onReact={toggleReaction}
                        />
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {showScrollBottom && (
                  <button
                    onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    className="absolute bottom-24 right-6 bg-white text-zinc-600 p-2 rounded-full shadow-lg border border-zinc-200 z-20 hover:bg-zinc-50"
                  >
                    <ArrowDown className="h-5 w-5" />
                  </button>
                )}

                {replyTo && (
                  <div className="bg-[#f0f2f5] px-3 py-2 border-l-4 border-[#00a884] flex justify-between items-center z-10">
                    <div className="truncate">
                      <div className="text-xs font-semibold text-[#00a884]">
                        Replying to {replyTo.senderId?.name || 'User'}
                      </div>
                      <div className="text-sm text-zinc-600 truncate">
                        {replyTo.type === 'image'
                          ? '📷 Photo'
                          : replyTo.type === 'audio'
                          ? '🎤 Audio'
                          : replyTo.type === 'file'
                          ? '📄 Document'
                          : replyTo.content}
                      </div>
                    </div>
                    <button onClick={() => setReplyTo(null)} className="text-zinc-500 hover:text-zinc-800">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                )}

                <div className="bg-[#f0f2f5] p-3 flex items-end gap-1 z-10 relative">
                  {showEmoji && (
                    <div className="absolute bottom-16 left-2 z-50 shadow-2xl rounded-lg">
                      <EmojiPicker onEmojiClick={(e) => setInput((prev) => prev + e.emoji)} height={350} width={300} />
                    </div>
                  )}

                  <button onClick={() => setShowEmoji(!showEmoji)} className="cursor-pointer text-zinc-500 hover:text-zinc-700 p-2 mb-0.5">
                    <Smile className="h-6 w-6" />
                  </button>

                  <div className="relative group/attach">
                    <button className="cursor-pointer text-zinc-500 hover:text-zinc-700 p-2 mb-0.5">
                      <Paperclip className="h-6 w-6" />
                    </button>
                    <div className="absolute bottom-12 left-0 bg-white border rounded-lg shadow-lg hidden group-hover/attach:block w-32 z-50 overflow-hidden">
                      <label className="flex items-center gap-2 p-3 hover:bg-zinc-50 cursor-pointer text-sm">
                        <ImageIcon className="h-4 w-4 text-indigo-500" /> Photo
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e.target.files[0], 'image')} />
                      </label>
                      <label className="flex items-center gap-2 p-3 hover:bg-zinc-50 cursor-pointer text-sm border-t">
                        <FileText className="h-4 w-4 text-emerald-500" /> Document
                        <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.txt" className="hidden" onChange={(e) => handleFileUpload(e.target.files[0], 'file')} />
                      </label>
                    </div>
                  </div>

                  {isRecording ? (
                    <div className="flex-1 flex items-center gap-3 bg-red-50 rounded-lg px-4 py-2 border border-red-200">
                      <div className="h-3 w-3 bg-red-500 rounded-full animate-pulse" />
                      <span className="text-red-500 text-sm font-medium flex-1">Recording audio...</span>
                      <button onClick={stopRecording} className="text-red-500 hover:text-red-700">
                        <StopCircle className="h-6 w-6" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSend} className="flex-1 flex items-end gap-2">
                      <input
                        type="text"
                        value={input}
                        onChange={handleInput}
                        placeholder="Type a message"
                        className="flex-1 rounded-lg px-4 py-2.5 text-sm focus:outline-none bg-white shadow-sm border border-transparent focus:border-[#00a884]"
                      />
                    </form>
                  )}

                  {input.trim() || replyTo ? (
                    <button onClick={handleSend} className="bg-[#00a884] text-white p-2.5 rounded-full hover:bg-[#008f6f] transition shadow-sm mb-0.5">
                      <Send className="h-5 w-5" />
                    </button>
                  ) : (
                    !isRecording && (
                      <button onClick={startRecording} className="bg-[#00a884] text-white p-2.5 rounded-full hover:bg-[#008f6f] transition shadow-sm mb-0.5">
                        <Mic className="h-5 w-5" />
                      </button>
                    )
                  )}
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-zinc-500 text-sm z-10 bg-[#f0f2f5]/80 backdrop-blur-sm">
                <div className="h-24 w-24 rounded-full bg-zinc-200 flex items-center justify-center mb-4">
                  <MessageCircle className="h-10 w-10 text-zinc-400" />
                </div>
                <h2 className="text-xl font-light text-zinc-600 mb-2">ERP Web Chat</h2>
                <p className="text-zinc-400">Send messages, files, or voice notes securely.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}