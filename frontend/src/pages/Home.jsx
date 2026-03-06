import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { socket, useGameStore } from '../store';
import { toast } from 'react-hot-toast';
import { Crown, Shield, Target } from 'lucide-react';

export default function Home() {
    const { username, setUsername, setRoomId, setRoom } = useGameStore();
    const [targetScore, setTargetScore] = useState(5000);
    const [maxPlayers, setMaxPlayers] = useState(5);
    const [joinId, setJoinId] = useState('');
    const [tab, setTab] = useState('create'); // 'create' | 'join'
    const [loading, setLoading] = useState(false);

    const handleCreate = () => {
        if (!username.trim()) return toast.error('Enter your name first!');
        setLoading(true);
        socket.emit('create_room', { username: username.trim(), targetScore, maxPlayers }, (res) => {
            setLoading(false);
            if (res.success) { setRoomId(res.roomId); setRoom(res.room); }
            else toast.error(res.error || 'Failed to create room');
        });
    };

    const handleJoin = () => {
        if (!username.trim()) return toast.error('Enter your name first!');
        if (!joinId.trim()) return toast.error('Enter Room ID!');
        setLoading(true);
        socket.emit('join_room', { username: username.trim(), roomId: joinId.trim() }, (res) => {
            setLoading(false);
            if (res.success) { setRoomId(res.room.id); setRoom(res.room); }
            else toast.error(res.error || 'Room not found');
        });
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
            <motion.div
                initial={{ opacity: 0, y: 32 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="w-full max-w-sm"
            >
                {/* Logo area */}
                <div className="text-center mb-8">
                    <div className="flex justify-center gap-3 mb-3">
                        <span className="text-4xl">👑</span>
                        <span className="text-4xl">🚔</span>
                        <span className="text-4xl">🦹</span>
                    </div>
                    <h1 className="text-4xl font-black tracking-tight">
                        <span className="text-white">King</span>
                        <span className="text-indigo-400"> Police</span>
                        <span className="text-pink-400"> Thief</span>
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">5-player multiplayer bluffing game</p>
                </div>

                {/* Card */}
                <div className="glass rounded-3xl p-6 flex flex-col gap-5">
                    {/* Username */}
                    <div>
                        <label className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-2 block">Your Name</label>
                        <input
                            type="text"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            placeholder="Enter your name..."
                            maxLength={20}
                            className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-3.5 text-white text-base outline-none transition placeholder-slate-600"
                        />
                    </div>

                    {/* Tab switcher */}
                    <div className="flex rounded-xl overflow-hidden border border-white/10">
                        <button
                            onClick={() => setTab('create')}
                            className={`flex-1 py-2.5 text-sm font-bold transition ${tab === 'create' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            Create Room
                        </button>
                        <button
                            onClick={() => setTab('join')}
                            className={`flex-1 py-2.5 text-sm font-bold transition ${tab === 'join' ? 'bg-pink-600 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            Join Room
                        </button>
                    </div>

                    {/* Create panel */}
                    {tab === 'create' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                            <div>
                                <label className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-2 block">Players</label>
                                <div className="flex gap-2">
                                    {[4, 5].map(n => (
                                        <button key={n} onClick={() => setMaxPlayers(n)}
                                            className={`flex-1 py-3 rounded-xl text-sm font-bold border transition tap-btn flex flex-col items-center gap-0.5 ${maxPlayers === n ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300' : 'border-white/10 text-slate-400'}`}>
                                            <span className="text-lg">{n === 4 ? '4️⃣' : '5️⃣'}</span>
                                            <span>{n} Players</span>
                                            <span className="text-[10px] opacity-60">{n === 4 ? 'No Snatcher' : 'Full Roles'}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-2 block">Target Score</label>
                                <div className="flex gap-2 flex-wrap">
                                    {[2000, 5000, 10000].map(s => (
                                        <button key={s}
                                            onClick={() => setTargetScore(s)}
                                            className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition tap-btn ${targetScore === s ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300' : 'border-white/10 text-slate-400'}`}
                                        >{s.toLocaleString()}</button>
                                    ))}
                                </div>
                                <input type="number" value={targetScore} onChange={e => setTargetScore(Number(e.target.value))}
                                    className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-indigo-500 transition"
                                    placeholder="Custom score..."
                                />
                            </div>
                            <button onClick={handleCreate} disabled={loading}
                                className="btn-primary tap-btn w-full py-4 rounded-xl text-white font-black text-lg tracking-wide disabled:opacity-60">
                                {loading ? 'Creating...' : '✦ Create Room'}
                            </button>
                        </motion.div>
                    )}

                    {/* Join panel */}
                    {tab === 'join' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                            <div>
                                <label className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-2 block">Room ID</label>
                                <input
                                    type="text"
                                    value={joinId}
                                    onChange={e => setJoinId(e.target.value.toUpperCase())}
                                    placeholder="e.g. ABC123"
                                    maxLength={8}
                                    className="w-full bg-white/5 border border-white/10 focus:border-pink-500 rounded-xl px-4 py-3.5 text-white text-xl font-black text-center tracking-[0.3em] outline-none transition uppercase placeholder-slate-600"
                                />
                            </div>
                            <button onClick={handleJoin} disabled={loading}
                                className="w-full py-4 rounded-xl text-white font-black text-lg tracking-wide disabled:opacity-60 tap-btn"
                                style={{ background: 'linear-gradient(135deg,#ec4899,#db2777)', boxShadow: '0 4px 15px rgba(236,72,153,0.4)' }}>
                                {loading ? 'Joining...' : '⚡ Join Room'}
                            </button>
                        </motion.div>
                    )}
                </div>

                {/* Role legend */}
                <div className="mt-6 grid grid-cols-5 gap-1.5">
                    {[
                        { emoji: '👑', label: 'King', pts: '1200', cls: 'role-king' },
                        { emoji: '🚔', label: 'Police', pts: '800', cls: 'role-police' },
                        { emoji: '🦹', label: 'Robber', pts: '500', cls: 'role-robber' },
                        { emoji: '🔓', label: 'Thief', pts: '300', cls: 'role-thief' },
                        { emoji: '💨', label: 'Snatcher', pts: '200', cls: 'role-snatcher' },
                    ].map(r => (
                        <div key={r.label} className={`${r.cls} border rounded-xl p-2 text-center`}>
                            <div className="text-xl mb-1">{r.emoji}</div>
                            <div className="text-[9px] font-bold leading-tight">{r.label}</div>
                            <div className="text-[9px] font-black opacity-80">{r.pts}pt</div>
                        </div>
                    ))}
                </div>
            </motion.div>
        </div>
    );
}
