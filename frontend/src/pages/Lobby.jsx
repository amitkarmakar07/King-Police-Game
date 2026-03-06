import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, Copy, Play, Users } from 'lucide-react';
import { socket, useGameStore } from '../store';
import { toast } from 'react-hot-toast';
import Chat from '../components/Chat';

const ROLES = [
    { name: 'King', emoji: '👑', cls: 'role-king' },
    { name: 'Police', emoji: '🚔', cls: 'role-police' },
    { name: 'Robber', emoji: '🦹', cls: 'role-robber' },
    { name: 'Thief', emoji: '🔓', cls: 'role-thief' },
    { name: 'Snatcher', emoji: '💨', cls: 'role-snatcher' },
];

function getRoleInfo(role) {
    return ROLES.find(r => r.name === role) || { emoji: '?', cls: '' };
}

export default function Lobby() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { room, socketId, username } = useGameStore();

    useEffect(() => {
        if (!room && id && username) {
            socket.emit('join_room', { username, roomId: id }, (res) => {
                if (res.success) {
                    useGameStore.getState().setRoom(res.room);
                    useGameStore.getState().setRoomId(res.room.id);
                } else {
                    toast.error(res.error || 'Could not join room');
                    navigate('/');
                }
            });
        } else if (!room && id && !username) {
            navigate('/');
        }
    }, []);

    if (!room) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-slate-400 text-lg animate-pulse">Connecting to room...</div>
            </div>
        );
    }

    const isHost = room.hostId === socketId;
    const canStart = isHost && room.players.length === room.maxPlayers;

    const copyId = () => {
        navigator.clipboard.writeText(room.id);
        toast.success('Room ID copied!');
    };

    const handleStart = () => {
        if (!canStart) return toast.error(`Need ${room.maxPlayers} players!`);
        socket.emit('start_game', { roomId: room.id });
    };

    return (
        <div className="min-h-screen flex flex-col px-4 pt-6 pb-28 max-w-lg mx-auto w-full">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-4 mb-4">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-xs text-slate-500 uppercase tracking-widest font-bold mb-1">Room ID</div>
                        <div className="text-3xl font-black font-mono text-indigo-400 tracking-[0.2em]">{room.id}</div>
                    </div>
                    <button onClick={copyId} className="tap-btn p-3 glass rounded-xl">
                        <Copy size={20} className="text-slate-300" />
                    </button>
                </div>
                <div className="flex gap-4 mt-3 text-sm text-slate-400">
                    <span className="flex items-center gap-1.5"><Trophy size={14} className="text-yellow-400" />{room.targetScore.toLocaleString()} pts</span>
                    <span className="flex items-center gap-1.5"><Users size={14} className="text-indigo-400" />{room.players.length}/{room.maxPlayers} Players</span>
                </div>
            </motion.div>

            {/* Progress bar */}
            <div className="mb-5">
                <div className="flex justify-between text-xs text-slate-500 mb-1.5 font-semibold">
                    <span>Players joined</span><span>{room.players.length}/{room.maxPlayers}</span>
                </div>
                <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden">
                    <motion.div animate={{ width: `${(room.players.length / room.maxPlayers) * 100}%` }} transition={{ duration: 0.4 }}
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" />
                </div>
            </div>

            {/* Player cards */}
            <div className="flex flex-col gap-3 mb-5">
                {Array.from({ length: room.maxPlayers }).map((_, i) => {
                    const p = room.players[i];
                    return (
                        <motion.div key={i}
                            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }}
                            className={`flex items-center gap-3 p-3.5 rounded-2xl border transition ${p
                                ? 'glass border-white/10'
                                : 'border-dashed border-white/10 bg-white/2 opacity-40'}`}
                        >
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-xl flex-shrink-0 ${p ? 'bg-gradient-to-br from-indigo-500 to-purple-600' : 'bg-white/5'}`}>
                                {p ? p.username[0].toUpperCase() : <span className="text-slate-600">?</span>}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="font-bold truncate">{p ? p.username : 'Waiting...'}</div>
                                {p && (
                                    <div className="flex gap-1.5 mt-0.5 flex-wrap">
                                        {p.id === room.hostId && <span className="text-[10px] font-black px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded-full border border-yellow-500/30">HOST</span>}
                                        {p.id === socketId && <span className="text-[10px] font-black px-2 py-0.5 bg-indigo-500/20 text-indigo-400 rounded-full border border-indigo-500/30">YOU</span>}
                                    </div>
                                )}
                            </div>
                            {p && (
                                <div className="text-xl">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🎮'}</div>
                            )}
                        </motion.div>
                    );
                })}
            </div>

            {/* Start / Waiting button */}
            {isHost ? (
                <motion.button
                    onClick={handleStart} disabled={!canStart}
                    className={`w-full tap-btn py-5 rounded-2xl font-black text-xl tracking-wide flex items-center justify-center gap-3 transition-all ${canStart
                        ? 'btn-success text-white'
                        : 'bg-white/5 text-slate-500 border border-dashed border-white/10 cursor-not-allowed'}`}
                >
                    <Play fill="currentColor" size={24} />
                    {canStart ? 'START GAME' : `Need ${room.maxPlayers - room.players.length} more player${room.maxPlayers - room.players.length !== 1 ? 's' : ''}`}
                </motion.button>
            ) : (
                <div className="w-full py-5 rounded-2xl glass border border-white/10 text-center text-slate-400 font-semibold animate-pulse">
                    ⏳ Waiting for host to start...
                </div>
            )}

            {/* Mobile floating chat */}
            <Chat compact={true} />
        </div>
    );
}
