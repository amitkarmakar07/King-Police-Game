import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { socket, useGameStore } from '../store';
import Chat from '../components/Chat';

const ROLES = {
    'King': { emoji: '👑', cls: 'role-king', label: 'The King sees all roles' },
    'Police': { emoji: '🚔', cls: 'role-police', label: 'Find the criminal!' },
    'Robber': { emoji: '🦹', cls: 'role-robber', label: 'Stay hidden!' },
    'Thief': { emoji: '🔓', cls: 'role-thief', label: 'Stay hidden!' },
    'Snatcher': { emoji: '💨', cls: 'role-snatcher', label: 'Stay hidden!' },
};

export default function Game() {
    const { room, socketId } = useGameStore();
    const [guessed, setGuessed] = useState(false);

    useEffect(() => {
        if (room?.status === 'playing' && !room?.roundState?.targetRole) {
            setGuessed(false);
        }
    }, [room?.status, room?.roundState?.targetRole]);

    if (!room) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-slate-400 animate-pulse text-lg">Loading game...</div>
            </div>
        );
    }

    const me = room.players.find(p => p.id === socketId);
    const isKing = me?.role === 'King';
    const isPolice = me?.role === 'Police';
    const isHost = room.hostId === socketId;
    const targetRole = room.roundState?.targetRole;
    const myInfo = ROLES[me?.role] || {};

    const handleKingChoice = (role) => socket.emit('king_choice', { roomId: room.id, targetRole: role });

    const handlePoliceGuess = (targetId) => {
        if (guessed) return;
        setGuessed(true);
        socket.emit('police_guess', { roomId: room.id, targetPlayerId: targetId });
    };

    // ── RESULT SCREEN ───────────────────────────────────────────────────────────
    if (room.status === 'result') {
        const { isCorrect, guessedPlayer, roundPoints } = room.roundState || {};
        return (
            <div className="min-h-screen flex flex-col px-4 pt-6 pb-28 max-w-lg mx-auto w-full">
                <motion.div initial={{ opacity: 0, scale: 0.85, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                    className="glass rounded-3xl p-6 flex flex-col items-center gap-5 mb-4">
                    <div className="text-center">
                        <div className="text-7xl mb-2">{isCorrect ? '✅' : '❌'}</div>
                        <h2 className={`text-4xl font-black mb-1 ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                            {isCorrect ? 'POLICE WINS!' : 'WRONG!'}
                        </h2>
                        <p className="text-slate-400 text-sm">
                            {isCorrect
                                ? `Police found the ${room.roundState?.targetRole}!`
                                : `Wrong guess — criminal escapes!`}
                        </p>
                        {room.roundState?.gameOver && (
                            <div className="mt-3 text-yellow-400 font-black animate-pulse bg-yellow-400/10 px-4 py-2 rounded-xl inline-block">
                                🏆 TARGET SCORE REACHED!
                            </div>
                        )}
                    </div>

                    {/* Points breakdown */}
                    <div className="w-full flex flex-col gap-2">
                        {[...room.players].sort((a, b) => b.score - a.score).map((p, idx) => {
                            const pts = roundPoints?.[p.id] ?? 0;
                            const info = ROLES[p.role] || {};

                            // Highlight styles for top 3 if game over, or just top 3 currently
                            let highlightCls = 'border-white/10';
                            let rankLabel = '';
                            if (idx === 0) { highlightCls = 'border-yellow-400/50 bg-yellow-400/10'; rankLabel = '🥇'; }
                            else if (idx === 1) { highlightCls = 'border-slate-300/50 bg-slate-300/10'; rankLabel = '🥈'; }
                            else if (idx === 2) { highlightCls = 'border-amber-600/50 bg-amber-600/10'; rankLabel = '🥉'; }
                            else { highlightCls = info.cls || 'border-white/10'; }

                            return (
                                <div key={p.id} className={`flex items-center gap-3 p-3 rounded-xl border ${highlightCls}`}>
                                    <span className="text-2xl">{info.emoji || '?'}</span>
                                    <div className="flex-1">
                                        <div className="font-bold text-white text-sm flex gap-2 items-center">
                                            {p.username} {rankLabel && <span className="text-lg">{rankLabel}</span>}
                                        </div>
                                        <div className="text-xs text-slate-400">{p.role}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className={`font-black text-lg ${pts > 0 ? 'text-green-400' : pts < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                                            {pts > 0 ? '+' : ''}{pts}
                                        </div>
                                        <div className="text-[10px] text-slate-500 font-mono">Total: {p.score}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {isHost ? (
                        room.roundState?.gameOver ? (
                            <button onClick={() => socket.emit('show_winner', { roomId: room.id })}
                                className="w-full tap-btn py-4 rounded-2xl font-black text-xl text-white block text-center"
                                style={{ background: 'linear-gradient(135deg, #eab308, #d97706)' }}>
                                🏆 Show Final Results
                            </button>
                        ) : (
                            <button onClick={() => socket.emit('next_round', { roomId: room.id })}
                                className="w-full tap-btn btn-primary py-4 rounded-2xl font-black text-xl text-white">
                                ▶ Next Round
                            </button>
                        )
                    ) : (
                        <div className="text-slate-400 animate-pulse font-semibold text-sm">Waiting for host...</div>
                    )}
                </motion.div>
                <Chat compact={true} />
            </div>
        );
    }

    // ── PLAYING SCREEN ──────────────────────────────────────────────────────────
    const suspects = room.players.filter(p => !['King', 'Police'].includes(p.role));

    return (
        <div className="min-h-screen flex flex-col px-4 pt-6 pb-28 max-w-lg mx-auto w-full">

            {/* Scoreboard */}
            <div className="glass rounded-2xl p-3 mb-4">
                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">Scoreboard</div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                    {room.players.map(p => (
                        <div key={p.id}
                            className={`flex-shrink-0 text-center px-3 py-2 rounded-xl min-w-[72px] border ${p.id === socketId ? 'border-indigo-500/60 bg-indigo-500/10' : 'border-white/10 bg-white/5'}`}>
                            <div className="font-black text-lg">{p.score}</div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[60px]">{p.username}</div>
                            {p.id === socketId && <div className="text-[8px] text-indigo-400 font-black mt-0.5">YOU</div>}
                        </div>
                    ))}
                </div>
                <div className="text-[10px] text-slate-600 mt-1.5">Target: {room.targetScore.toLocaleString()} pts</div>
            </div>

            {/* Role reveal card */}
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                className={`glass rounded-2xl p-5 mb-4 border-2 ${myInfo.cls || 'border-white/10'}`}>
                <div className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-2">Your Secret Role</div>
                <div className="flex items-center gap-4">
                    <span className="text-6xl">{myInfo.emoji}</span>
                    <div>
                        <div className={`text-3xl font-black ${myInfo.cls ? myInfo.cls.replace('role-', 'text-') : 'text-white'}`}>{me?.role}</div>
                        <div className="text-slate-400 text-sm mt-1">{myInfo.label}</div>
                    </div>
                </div>
                {isKing && (
                    <div className="mt-3 pt-3 border-t border-white/10">
                        <div className="text-xs text-slate-400 font-bold mb-2">ALL ROLES:</div>
                        <div className="flex gap-2 flex-wrap">
                            {room.players.filter(p => p.id !== socketId).map(p => {
                                const info = ROLES[p.role] || {};
                                return (
                                    <span key={p.id} className={`text-xs px-2 py-1 rounded-lg border font-bold ${info.cls}`}>
                                        {info.emoji} {p.username} = {p.role}
                                    </span>
                                );
                            })}
                        </div>
                    </div>
                )}
            </motion.div>

            {/* Status bar */}
            <div className="glass rounded-xl px-4 py-3 mb-4 text-center text-sm font-semibold">
                {isKing && !targetRole && <span className="text-yellow-400">👑 Choose which criminal to hunt!</span>}
                {isKing && targetRole && <span className="text-blue-400">🚔 Police is hunting the {targetRole}...</span>}
                {isPolice && !targetRole && <span className="text-slate-400 animate-pulse">⏳ Waiting for King's order...</span>}
                {isPolice && targetRole && <span className="text-red-400">🔍 Find the <strong>{targetRole}</strong>!</span>}
                {!isKing && !isPolice && !targetRole && <span className="text-slate-400">🤫 King is deciding...</span>}
                {!isKing && !isPolice && targetRole && <span className="text-orange-400">⚠️ Police hunts the <strong>{targetRole}</strong> — blend in!</span>}
            </div>

            {/* KING: pick target */}
            {isKing && !targetRole && (
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
                    <div className="text-sm text-slate-400 text-center font-bold mb-1">Order Police to find:</div>
                    {suspects.map(p => {
                        const info = ROLES[p.role] || {};
                        return (
                            <button key={p.id} onClick={() => handleKingChoice(p.role)}
                                className={`tap-btn w-full flex items-center gap-4 p-4 rounded-2xl border-2 ${info.cls}`}>
                                <span className="text-4xl">{info.emoji}</span>
                                <div className="text-left flex-1">
                                    <div className="font-black text-white text-lg">{p.username}</div>
                                    <div className={`text-sm font-bold ${info.cls.replace(/bg[^ ]* border[^ ]*/, '')}`}>{p.role}</div>
                                </div>
                                <span className="text-2xl">→</span>
                            </button>
                        );
                    })}
                </motion.div>
            )}

            {/* POLICE: guess suspect */}
            {isPolice && targetRole && (
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
                    <div className="text-sm text-slate-400 text-center font-bold mb-1">
                        Who is the <span className="text-white font-black">{targetRole}</span>?
                    </div>
                    {suspects.map(p => (
                        <button key={p.id} onClick={() => handlePoliceGuess(p.id)} disabled={guessed}
                            className="tap-btn w-full flex items-center gap-4 p-4 rounded-2xl glass border border-white/10 hover:border-indigo-500/50 disabled:opacity-50 transition">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center font-black text-xl flex-shrink-0">
                                {p.username[0].toUpperCase()}
                            </div>
                            <div className="text-left flex-1">
                                <div className="font-black text-white text-lg">{p.username}</div>
                                <div className="text-xs text-slate-500">Click to accuse</div>
                            </div>
                            <span className="text-2xl">🎯</span>
                        </button>
                    ))}
                    {guessed && <div className="text-center text-yellow-400 font-bold animate-pulse text-sm">Guess sent! Waiting for result...</div>}
                </motion.div>
            )}

            {/* OTHERS: waiting area */}
            {!isKing && !isPolice && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="glass rounded-2xl p-8 flex flex-col items-center gap-3 text-center">
                    <div className="text-6xl animate-bounce">{myInfo.emoji}</div>
                    <div className="font-bold text-slate-300 text-lg">
                        {targetRole ? `Stay hidden! Police are hunting...` : 'Waiting for King...'}
                    </div>
                </motion.div>
            )}

            <Chat compact={true} />
        </div>
    );
}
