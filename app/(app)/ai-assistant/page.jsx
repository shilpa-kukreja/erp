// 'use client';
// import { useState, useRef, useEffect } from 'react';
// import { useMutation } from '@tanstack/react-query';
// import { 
//   Send, User, Sparkles, BrainCircuit, TrendingUp, PackageSearch, 
//   Users, IndianRupee, BarChart3, ShieldAlert, Activity, ShoppingCart, 
//   Truck, Zap, Clock, Skull, UserMinus, TrendingDown, Sun
// } from 'lucide-react';
// import ReactMarkdown from 'react-markdown';
// import remarkGfm from 'remark-gfm';
// import { aiApi } from '@/lib/api';
// import { Input } from '@/app/components/ui/input';
// import { Button } from '@/app/components/ui/button';

// const MarkdownComponents = {
//   table: ({ node, ...props }) => (
//     <div className="overflow-x-auto my-6 rounded-xl border border-zinc-200 shadow-lg">
//       <table className="w-full text-sm text-left" {...props} />
//     </div>
//   ),
//   thead: ({ node, ...props }) => <thead className="bg-zinc-900 text-white font-bold tracking-wide" {...props} />,
//   th: ({ node, ...props }) => <th className="px-5 py-4" {...props} />,
//   td: ({ node, ...props }) => <td className="px-5 py-4 border-t border-zinc-100 text-zinc-800 font-medium" {...props} />,
//   ul: ({ node, ...props }) => <ul className="space-y-2 my-4 list-disc list-outside ml-5" {...props} />,
//   li: ({ node, ...props }) => <li className="text-zinc-700 leading-relaxed pl-1" {...props} />,
//   strong: ({ node, ...props }) => <strong className="font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded-md" {...props} />,
//   h3: ({ node, ...props }) => <h3 className="text-xl font-black text-zinc-900 mt-8 mb-4 flex items-center gap-2 border-b-2 border-zinc-100 pb-2" {...props} />,
//   blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-rose-500 bg-rose-50 p-4 rounded-r-lg my-4 text-rose-900 font-medium" {...props} />,
//   p: ({ node, ...props }) => <p className="mb-4 leading-relaxed text-zinc-800 text-[15px]" {...props} />
// };

// export default function AIAssistantPage() {
//   const [messages, setMessages] = useState([
//     { role: 'assistant', content: 'Welcome, Boss. 👋\n\nI am your **Virtual CFO**. I have analyzed your live database. How can I help you strategize today?' }
//   ]);
//   const [input, setInput] = useState('');
//   const messagesEndRef = useRef(null);

//   const chatMut = useMutation({
//     mutationFn: (q) => aiApi.chat(q),
//     onSuccess: (res) => setMessages((prev) => [...prev, { role: 'assistant', content: res.data.answer }]),
//     onError: () => setMessages((prev) => [...prev, { role: 'assistant', content: '❌ Network error. Please check the backend.' }])
//   });

//   const handleSend = (e, customQuery = null) => {
//     if (e) e.preventDefault();
//     const q = customQuery || input;
//     if (!q.trim() || chatMut.isPending) return;
//     setMessages((prev) => [...prev, { role: 'user', content: q }]);
//     setInput('');
//     chatMut.mutate(q);
//   };

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
//   }, [messages, chatMut.isPending]);

//   const SUGGESTIONS = {
//     "Executive Summary": [
//       { text: "Give me a full Morning Briefing of the business.", icon: <Sun className="h-4 w-4 text-amber-500" />, isPrimary: true },
//       { text: "What is my net profit and margin this month?", icon: <IndianRupee className="h-4 w-4 text-emerald-500" /> },
//       { text: "Compare this month's sales vs last month.", icon: <TrendingUp className="h-4 w-4 text-emerald-500" /> },
//       { text: "Who owes me the most money right now?", icon: <ShieldAlert className="h-4 w-4 text-rose-500" /> }
//     ],
//     "Risk Management": [
//       { text: "Which products are dead stock (zero sales in 30 days)?", icon: <Skull className="h-4 w-4 text-rose-500" /> },
//       { text: "Which dealers are at risk of churning (no orders in 60 days)?", icon: <UserMinus className="h-4 w-4 text-amber-500" /> },
//       { text: "Which products have a profit margin below 10%?", icon: <TrendingDown className="h-4 w-4 text-rose-500" /> },
//       { text: "Which products are low on stock and need reorder?", icon: <PackageSearch className="h-4 w-4 text-indigo-500" /> }
//     ],
//     "Growth & Sales": [
//       { text: "Show me my top 5 dealers by revenue.", icon: <Users className="h-4 w-4 text-indigo-500" /> },
//       { text: "Show me my top 5 best-selling products.", icon: <Zap className="h-4 w-4 text-indigo-500" /> },
//       { text: "What is my total stock valuation right now?", icon: <BarChart3 className="h-4 w-4 text-amber-500" /> },
//       { text: "What is the outstanding balance for Patel Traders?", icon: <User className="h-4 w-4 text-indigo-500" /> }
//     ],
//     "Predictions": [
//       { text: "When will Turmeric Powder run out of stock?", icon: <Clock className="h-4 w-4 text-purple-500" /> },
//       { text: "Show me daily sales for the last 7 days.", icon: <Activity className="h-4 w-4 text-purple-500" /> },
//       { text: "How much Garam Masala 100g is left in stock?", icon: <PackageSearch className="h-4 w-4 text-purple-500" /> },
//       { text: "Show me all pending orders that need dispatch.", icon: <Truck className="h-4 w-4 text-purple-500" /> }
//     ]
//   };

//   return (
//     <div className="flex flex-col h-[calc(100vh-80px)] max-w-[1500px] mx-auto bg-[#f8fafc] rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden relative">
//       <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 z-50" />

//       <div className="bg-white/80 backdrop-blur-xl px-8 py-5 flex items-center justify-between border-b border-zinc-200 z-40 sticky top-0">
//         <div className="flex items-center gap-4">
//           <div className="relative">
//             <div className="absolute inset-0 bg-indigo-500 rounded-full blur-xl opacity-50 animate-pulse" />
//             <div className="relative h-14 w-14 bg-zinc-900 rounded-full flex items-center justify-center border-2 border-white shadow-2xl">
//               <BrainCircuit className="h-7 w-7 text-indigo-400" />
//             </div>
//           </div>
//           <div>
//             <h1 className="font-extrabold text-2xl text-zinc-900 flex items-center gap-2 tracking-tight">
//               Virtual CFO <Sparkles className="h-5 w-5 text-amber-500" />
//             </h1>
//             <p className="text-sm font-semibold text-indigo-600 flex items-center gap-2">
//               <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" /> 
//               Predictive Engine Online
//             </p>
//           </div>
//         </div>
//       </div>

//       <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 custom-scrollbar scroll-smooth">
//         {messages.map((m, i) => (
//           <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
//             <div className={`flex gap-4 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
//               <div className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center shadow-md ${m.role === 'user' ? 'bg-zinc-800 text-white' : 'bg-zinc-900 text-indigo-400 ring-2 ring-indigo-100'}`}>
//                 {m.role === 'user' ? <User className="h-5 w-5" /> : <BrainCircuit className="h-5 w-5" />}
//               </div>
//               <div className={`p-6 rounded-3xl text-[15px] ${
//                 m.role === 'user' 
//                   ? 'bg-indigo-600 text-white rounded-tr-sm shadow-xl shadow-indigo-600/10' 
//                   : 'bg-white border border-zinc-200 text-zinc-800 rounded-tl-sm shadow-xl shadow-zinc-200/50'
//               }`}>
//                 {m.role === 'user' ? (
//                   <p className="whitespace-pre-wrap font-medium">{m.content}</p>
//                 ) : (
//                   <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>{m.content}</ReactMarkdown>
//                 )}
//               </div>
//             </div>
//           </div>
//         ))}
        
//         {chatMut.isPending && (
//           <div className="flex justify-start">
//              <div className="flex gap-4 max-w-[85%]">
//                 <div className="h-10 w-10 rounded-full bg-zinc-900 text-indigo-400 ring-2 ring-indigo-100 flex items-center justify-center shadow-md">
//                   <BrainCircuit className="h-5 w-5" />
//                 </div>
//                 <div className="p-6 rounded-3xl bg-white border border-zinc-200 rounded-tl-sm shadow-xl flex gap-1.5 items-center">
//                   <span className="h-2.5 w-2.5 bg-indigo-500 rounded-full animate-bounce"></span>
//                   <span className="h-2.5 w-2.5 bg-indigo-500 rounded-full animate-bounce delay-150"></span>
//                   <span className="h-2.5 w-2.5 bg-indigo-500 rounded-full animate-bounce delay-300"></span>
//                   <span className="ml-3 text-sm font-bold text-zinc-500 animate-pulse">Running predictive models...</span>
//                 </div>
//              </div>
//           </div>
//         )}
//         <div ref={messagesEndRef} />
//       </div>

//       {messages.length === 1 && (
//         <div className="px-8 pb-8 pt-4 bg-white border-t border-zinc-200">
//           <div className="max-w-7xl mx-auto">
//             <p className="text-sm font-extrabold text-zinc-400 uppercase tracking-widest mb-6 flex items-center gap-2">
//               <Sparkles className="h-4 w-4" /> Strategic Queries
//             </p>
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
//               {Object.entries(SUGGESTIONS).map(([category, items]) => (
//                 <div key={category} className="space-y-3">
//                   <h3 className="font-bold text-zinc-800 text-sm border-b pb-2">{category}</h3>
//                   {items.map((s, idx) => (
//                     <button 
//                       key={idx} 
//                       onClick={() => handleSend(null, s.text)}
//                       className={`w-full group flex items-start gap-3 p-3.5 border rounded-xl text-left transition-all duration-200 ${
//                         s.isPrimary ? 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700 shadow-lg shadow-indigo-600/20' : 'bg-zinc-50 border-zinc-200 hover:border-indigo-300 hover:shadow-md'
//                       }`}
//                     >
//                       <div className={`p-1.5 rounded-lg ${s.isPrimary ? 'bg-white/20 text-white' : 'bg-white shadow-sm group-hover:bg-indigo-50'}`}>{s.icon}</div>
//                       <div className={`text-sm font-semibold leading-snug ${s.isPrimary ? 'text-white' : 'text-zinc-700 group-hover:text-zinc-900'}`}>{s.text}</div>
//                     </button>
//                   ))}
//                 </div>
//               ))}
//             </div>
//           </div>
//         </div>
//       )}

//       <div className="p-6 bg-white border-t border-zinc-200 z-50">
//         <form onSubmit={handleSend} className="relative max-w-5xl mx-auto shadow-2xl shadow-indigo-500/10 rounded-2xl">
//           <Input 
//             value={input} 
//             onChange={(e) => setInput(e.target.value)} 
//             placeholder="Ask about profit, predictions, risks, or operations..." 
//             className="w-full pr-16 h-16 rounded-2xl bg-zinc-50 border-zinc-300 focus-visible:ring-4 focus-visible:ring-indigo-500/20 text-lg shadow-inner transition-all"
//             disabled={chatMut.isPending}
//           />
//           <Button 
//             type="submit" 
//             disabled={chatMut.isPending || !input.trim()} 
//             className="absolute right-2.5 top-2.5 h-11 w-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 p-0 shadow-xl shadow-indigo-600/30 transition-all active:scale-90"
//           >
//             <Send className="h-5 w-5" />
//           </Button>
//         </form>
//         <p className="text-center text-xs font-medium text-zinc-400 mt-3">AI analyzes live database. Please verify critical financial decisions.</p>
//       </div>
//     </div>
//   );
// }

'use client';
import { useState, useRef, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { 
  Send, User, Sparkles, BrainCircuit, TrendingUp, PackageSearch, 
  Users, IndianRupee, BarChart3, ShieldAlert, Activity, ShoppingCart, 
  Truck, Zap, Clock, Skull, UserMinus, TrendingDown, Sun, Trash2
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { aiApi } from '@/lib/api';
import { Input } from '@/app/components/ui/input';
import { Button } from '@/app/components/ui/button';

const MarkdownComponents = {
  table: ({ node, ...props }) => (
    <div className="overflow-x-auto my-6 rounded-xl border border-zinc-200 shadow-lg">
      <table className="w-full text-sm text-left" {...props} />
    </div>
  ),
  thead: ({ node, ...props }) => <thead className="bg-zinc-900 text-white font-bold tracking-wide" {...props} />,
  th: ({ node, ...props }) => <th className="px-5 py-4" {...props} />,
  td: ({ node, ...props }) => <td className="px-5 py-4 border-t border-zinc-100 text-zinc-800 font-medium" {...props} />,
  ul: ({ node, ...props }) => <ul className="space-y-2 my-4 list-disc list-outside ml-5" {...props} />,
  li: ({ node, ...props }) => <li className="text-zinc-700 leading-relaxed pl-1" {...props} />,
  strong: ({ node, ...props }) => <strong className="font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded-md" {...props} />,
  h3: ({ node, ...props }) => <h3 className="text-xl font-black text-zinc-900 mt-8 mb-4 flex items-center gap-2 border-b-2 border-zinc-100 pb-2" {...props} />,
  blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-rose-500 bg-rose-50 p-4 rounded-r-lg my-4 text-rose-900 font-medium" {...props} />,
  p: ({ node, ...props }) => <p className="mb-4 leading-relaxed text-zinc-800 text-[15px]" {...props} />
};

const STORAGE_KEY = 'erp_ai_chat_history';
const EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 Hours in milliseconds
const DEFAULT_MESSAGE = { 
  role: 'assistant', 
  content: 'Welcome, Boss. 👋\n\nI am your **Virtual CFO**. I have analyzed your live database. How can I help you strategize today?' 
};

export default function AIAssistantPage() {
  const [messages, setMessages] = useState([DEFAULT_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const messagesEndRef = useRef(null);

  // 👇 1. LOAD CHAT FROM LOCAL STORAGE ON MOUNT 👇
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const { timestamp, data } = JSON.parse(stored);
        // Check if less than 24 hours old
        if (Date.now() - timestamp < EXPIRY_MS && Array.isArray(data) && data.length > 0) {
          setMessages(data);
        } else {
          // Expired: clean it up
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch (e) {
      console.error('Failed to load chat history', e);
    }
    setIsLoaded(true);
  }, []);

  // 👇 2. SAVE CHAT TO LOCAL STORAGE WHEN MESSAGES CHANGE 👇
  useEffect(() => {
    if (!isLoaded) return; // Don't save the default state before loading existing data
    try {
      const payload = {
        timestamp: Date.now(),
        data: messages
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.error('Failed to save chat history', e);
    }
  }, [messages, isLoaded]);

  const chatMut = useMutation({
    mutationFn: (q) => aiApi.chat(q),
    onSuccess: (res) => setMessages((prev) => [...prev, { role: 'assistant', content: res.data.answer }]),
    onError: () => setMessages((prev) => [...prev, { role: 'assistant', content: '❌ Network error. Please check the backend.' }])
  });

  const handleSend = (e, customQuery = null) => {
    if (e) e.preventDefault();
    const q = customQuery || input;
    if (!q.trim() || chatMut.isPending) return;
    setMessages((prev) => [...prev, { role: 'user', content: q }]);
    setInput('');
    chatMut.mutate(q);
  };

  const clearChat = () => {
    if (confirm('Are you sure you want to clear this chat?')) {
      setMessages([DEFAULT_MESSAGE]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatMut.isPending]);

  const SUGGESTIONS = {
    "Executive Summary": [
      { text: "Give me a full Morning Briefing of the business.", icon: <Sun className="h-4 w-4 text-amber-500" />, isPrimary: true },
      { text: "What is my net profit and margin this month?", icon: <IndianRupee className="h-4 w-4 text-emerald-500" /> },
      { text: "Compare this month's sales vs last month.", icon: <TrendingUp className="h-4 w-4 text-emerald-500" /> },
      { text: "Who owes me the most money right now?", icon: <ShieldAlert className="h-4 w-4 text-rose-500" /> }
    ],
    "Risk Management": [
      { text: "Which products are dead stock (zero sales in 30 days)?", icon: <Skull className="h-4 w-4 text-rose-500" /> },
      { text: "Which dealers are at risk of churning (no orders in 60 days)?", icon: <UserMinus className="h-4 w-4 text-amber-500" /> },
      { text: "Which products have a profit margin below 10%?", icon: <TrendingDown className="h-4 w-4 text-rose-500" /> },
      { text: "Which products are low on stock and need reorder?", icon: <PackageSearch className="h-4 w-4 text-indigo-500" /> }
    ],
    "Growth & Sales": [
      { text: "Show me my top 5 dealers by revenue.", icon: <Users className="h-4 w-4 text-indigo-500" /> },
      { text: "Show me my top 5 best-selling products.", icon: <Zap className="h-4 w-4 text-indigo-500" /> },
      { text: "What is my total stock valuation right now?", icon: <BarChart3 className="h-4 w-4 text-amber-500" /> },
      { text: "What is the outstanding balance for Patel Traders?", icon: <User className="h-4 w-4 text-indigo-500" /> }
    ],
    "Predictions": [
      { text: "When will Turmeric Powder run out of stock?", icon: <Clock className="h-4 w-4 text-purple-500" /> },
      { text: "Show me daily sales for the last 7 days.", icon: <Activity className="h-4 w-4 text-purple-500" /> },
      { text: "How much Garam Masala 100g is left in stock?", icon: <PackageSearch className="h-4 w-4 text-purple-500" /> },
      { text: "Show me all pending orders that need dispatch.", icon: <Truck className="h-4 w-4 text-purple-500" /> }
    ]
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] max-w-[1500px] mx-auto bg-[#f8fafc] rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden relative">
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 z-50" />

      <div className="bg-white/80 backdrop-blur-xl px-8 py-5 flex items-center justify-between border-b border-zinc-200 z-40 sticky top-0">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-indigo-500 rounded-full blur-xl opacity-50 animate-pulse" />
            <div className="relative h-14 w-14 bg-zinc-900 rounded-full flex items-center justify-center border-2 border-white shadow-2xl">
              <BrainCircuit className="h-7 w-7 text-indigo-400" />
            </div>
          </div>
          <div>
            <h1 className="font-extrabold text-2xl text-zinc-900 flex items-center gap-2 tracking-tight">
              Virtual CFO <Sparkles className="h-5 w-5 text-amber-500" />
            </h1>
            <p className="text-sm font-semibold text-indigo-600 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" /> 
              Predictive Engine Online
            </p>
          </div>
        </div>
        
        {/* Clear Chat Button */}
        <Button 
          variant="outline" 
          size="sm" 
          onClick={clearChat}
          className="text-zinc-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
          title="Clear Chat History"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Clear Chat
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 custom-scrollbar scroll-smooth">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-4 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center shadow-md ${m.role === 'user' ? 'bg-zinc-800 text-white' : 'bg-zinc-900 text-indigo-400 ring-2 ring-indigo-100'}`}>
                {m.role === 'user' ? <User className="h-5 w-5" /> : <BrainCircuit className="h-5 w-5" />}
              </div>
              <div className={`p-6 rounded-3xl text-[15px] ${
                m.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-sm shadow-xl shadow-indigo-600/10' 
                  : 'bg-white border border-zinc-200 text-zinc-800 rounded-tl-sm shadow-xl shadow-zinc-200/50'
              }`}>
                {m.role === 'user' ? (
                  <p className="whitespace-pre-wrap font-medium">{m.content}</p>
                ) : (
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>{m.content}</ReactMarkdown>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {chatMut.isPending && (
          <div className="flex justify-start">
             <div className="flex gap-4 max-w-[85%]">
                <div className="h-10 w-10 rounded-full bg-zinc-900 text-indigo-400 ring-2 ring-indigo-100 flex items-center justify-center shadow-md">
                  <BrainCircuit className="h-5 w-5" />
                </div>
                <div className="p-6 rounded-3xl bg-white border border-zinc-200 rounded-tl-sm shadow-xl flex gap-1.5 items-center">
                  <span className="h-2.5 w-2.5 bg-indigo-500 rounded-full animate-bounce"></span>
                  <span className="h-2.5 w-2.5 bg-indigo-500 rounded-full animate-bounce delay-150"></span>
                  <span className="h-2.5 w-2.5 bg-indigo-500 rounded-full animate-bounce delay-300"></span>
                  <span className="ml-3 text-sm font-bold text-zinc-500 animate-pulse">Running predictive models...</span>
                </div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {messages.length === 1 && (
        <div className="px-8 pb-8 pt-4 bg-white border-t border-zinc-200">
          <div className="max-w-7xl mx-auto">
            <p className="text-sm font-extrabold text-zinc-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <Sparkles className="h-4 w-4" /> Strategic Queries
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Object.entries(SUGGESTIONS).map(([category, items]) => (
                <div key={category} className="space-y-3">
                  <h3 className="font-bold text-zinc-800 text-sm border-b pb-2">{category}</h3>
                  {items.map((s, idx) => (
                    <button 
                      key={idx} 
                      onClick={() => handleSend(null, s.text)}
                      className={`w-full group flex items-start gap-3 p-3.5 border rounded-xl text-left transition-all duration-200 ${
                        s.isPrimary ? 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700 shadow-lg shadow-indigo-600/20' : 'bg-zinc-50 border-zinc-200 hover:border-indigo-300 hover:shadow-md'
                      }`}
                    >
                      <div className={`p-1.5 rounded-lg ${s.isPrimary ? 'bg-white/20 text-white' : 'bg-white shadow-sm group-hover:bg-indigo-50'}`}>{s.icon}</div>
                      <div className={`text-sm font-semibold leading-snug ${s.isPrimary ? 'text-white' : 'text-zinc-700 group-hover:text-zinc-900'}`}>{s.text}</div>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="p-6 bg-white border-t border-zinc-200 z-50">
        <form onSubmit={handleSend} className="relative max-w-5xl mx-auto shadow-2xl shadow-indigo-500/10 rounded-2xl">
          <Input 
            value={input} 
            onChange={(e) => setInput(e.target.value)} 
            placeholder="Ask about profit, predictions, risks, or operations..." 
            className="w-full pr-16 h-16 rounded-2xl bg-zinc-50 border-zinc-300 focus-visible:ring-4 focus-visible:ring-indigo-500/20 text-lg shadow-inner transition-all"
            disabled={chatMut.isPending}
          />
          <Button 
            type="submit" 
            disabled={chatMut.isPending || !input.trim()} 
            className="absolute right-2.5 top-2.5 h-11 w-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 p-0 shadow-xl shadow-indigo-600/30 transition-all active:scale-90"
          >
            <Send className="h-5 w-5" />
          </Button>
        </form>
        <p className="text-center text-xs font-medium text-zinc-400 mt-3">AI analyzes live database. Please verify critical financial decisions.</p>
      </div>
    </div>
  );
}