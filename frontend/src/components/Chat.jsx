import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { socket, useGameStore } from '../store';
import { Send, MessageCircle, X } from 'lucide-react';

export default function Chat({ compact = false }) {
    const { chat, roomId, socketId } = useGameStore();
    const [msg, setMsg] = useState('');
    const [open, setOpen] = useState(false);
    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (open || !compact) {
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        }
    }, [chat, open]);

    const send = (e) => {
        e.preventDefault();
        if (!msg.trim()) return;
        socket.emit('chat_message', { roomId, message: msg.trim() });
        setMsg('');
    };

    const unread = chat.length;

    // ── DESKTOP: full inline chat ───────────────────────────────────────────────
    if (!compact) {
        return (
            <div className="flex flex-col h-full glass rounded-2xl overflow-hidden min-h-[350px]">
                <div className="px-4 py-3 border-b border-white/10 font-bold text-sm flex items-center gap-2">
                    <MessageCircle size={16} className="text-indigo-400" /> Party Chat
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {chat.length === 0 && (
                        <div className="text-center text-slate-600 text-xs mt-4">No messages yet. Say hi! 👋</div>
                    )}
                    {chat.map((c, i) => (
                        <div key={i} className={`flex flex-col ${c.playerId === socketId ? 'items-end' : 'items-start'}`}>
                            <span className="text-[10px] text-slate-600 px-1 mb-0.5">{c.playerName}</span>
                            <div className={`px-3 py-2 rounded-2xl text-sm max-w-[85%] break-words ${c.playerId === socketId ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white/10 text-white rounded-tl-sm'}`}>
                                {c.message}
                            </div>
                        </div>
                    ))}
                    <div ref={bottomRef} />
                </div>
                <form onSubmit={send} className="p-2 border-t border-white/10 flex gap-2">
                    <input ref={inputRef} value={msg} onChange={e => setMsg(e.target.value)}
                        placeholder="Message..." className="flex-1 bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-3 py-2.5 text-sm text-white outline-none transition" />
                    <button type="submit" className="p-2.5 bg-indigo-600 rounded-xl hover:bg-indigo-500 transition tap-btn">
                        <Send size={16} />
                    </button>
                </form>
            </div>
        );
    }

    // ── MOBILE: floating bottom sheet ─────────────────────────────────────────
    return (
        <>
            {/* Toggle button */}
            <button onClick={() => setOpen(v => !v)}
                className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-indigo-600 shadow-2xl flex items-center justify-center tap-btn"
                style={{ boxShadow: '0 0 20px rgba(99,102,241,0.5)' }}>
                <MessageCircle size={24} />
                {chat.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-pink-500 rounded-full text-[10px] font-black flex items-center justify-center">
                        {chat.length > 9 ? '9+' : chat.length}
                    </span>
                )}
            </button>

            {/* Bottom sheet */}
            <AnimatePresence>
                {open && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/60 z-40" onClick={() => setOpen(false)} />
                        <motion.div
                            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
                            className="fixed bottom-0 left-0 right-0 z-50 flex flex-col rounded-t-3xl overflow-hidden"
                            style={{ height: '70vh', background: '#13131f', borderTop: '1px solid rgba(255,255,255,0.1)' }}
                        >
                            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10 flex-shrink-0">
                                <div className="flex items-center gap-2 font-bold"><MessageCircle size={16} className="text-indigo-400" /> Party Chat</div>
                                <button onClick={() => setOpen(false)} className="p-1 tap-btn"><X size={20} className="text-slate-400" /></button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-3 space-y-2">
                                {chat.length === 0 && (
                                    <div className="text-center text-slate-600 text-sm mt-6">No messages yet. Say hi! 👋</div>
                                )}
                                {chat.map((c, i) => (
                                    <div key={i} className={`flex flex-col ${c.playerId === socketId ? 'items-end' : 'items-start'}`}>
                                        <span className="text-[10px] text-slate-600 px-1 mb-0.5">{c.playerName}</span>
                                        <div className={`px-3 py-2 rounded-2xl text-sm max-w-[80%] break-words ${c.playerId === socketId ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white/10 text-white rounded-tl-sm'}`}>
                                            {c.message}
                                        </div>
                                    </div>
                                ))}
                                <div ref={bottomRef} />
                            </div>
                            <form onSubmit={send} className="p-3 border-t border-white/10 flex gap-2 flex-shrink-0 pb-safe">
                                <input ref={inputRef} value={msg} onChange={e => setMsg(e.target.value)} autoFocus
                                    placeholder="Type a message..." className="flex-1 bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-3 text-base text-white outline-none" />
                                <button type="submit" className="p-3 bg-indigo-600 rounded-xl tap-btn">
                                    <Send size={20} />
                                </button>
                            </form>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
