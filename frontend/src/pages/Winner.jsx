import React from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Trophy, Home as HomeIcon, Star } from 'lucide-react';

export default function Winner() {
    const { state } = useLocation();
    const navigate = useNavigate();
    const winner = state?.winner;

    const confettiEmojis = ['🎉', '🥳', '🎊', '✨', '🌟', '💫', '🎈'];

    return (
        <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
            {/* Background glow */}
            <div className="fixed inset-0 pointer-events-none" style={{
                background: 'radial-gradient(ellipse at 50% 40%, rgba(250,204,21,0.15) 0%, transparent 60%)'
            }} />

            <motion.div
                initial={{ opacity: 0, scale: 0.7, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 100, damping: 15 }}
                className="w-full max-w-sm relative"
            >
                {/* Floating emojis */}
                {confettiEmojis.map((e, i) => (
                    <motion.div key={i}
                        className="fixed text-3xl pointer-events-none select-none"
                        initial={{ opacity: 0, y: '100vh', x: `${10 + i * 13}vw` }}
                        animate={{ opacity: [0, 1, 1, 0], y: '-10vh' }}
                        transition={{ duration: 3, delay: i * 0.3, repeat: Infinity, repeatDelay: 2 }}
                    >{e}</motion.div>
                ))}

                {/* Card */}
                <div className="glass rounded-3xl p-8 flex flex-col items-center gap-6 text-center relative overflow-hidden">
                    {/* Gold shimmer bg */}
                    <div className="absolute inset-0 opacity-20" style={{
                        background: 'radial-gradient(ellipse at 50% 0%, rgba(250,204,21,0.6) 0%, transparent 70%)'
                    }} />

                    {/* Trophy */}
                    <motion.div
                        animate={{ scale: [1, 1.1, 1], rotate: [-5, 5, -5, 0] }}
                        transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
                        className="relative z-10 text-8xl"
                    >🏆</motion.div>

                    <div className="relative z-10">
                        <div className="text-xs uppercase tracking-[0.4em] text-yellow-500 font-black mb-2">Game Champion</div>
                        <h1 className="text-5xl font-black text-white mb-1">
                            {winner?.username || 'Winner!'}
                        </h1>
                        <div className="text-3xl font-black text-yellow-400 font-mono">
                            {winner?.score?.toLocaleString()} pts
                        </div>
                    </div>

                    {/* Stars */}
                    <div className="flex gap-2 relative z-10">
                        {[...Array(5)].map((_, i) => (
                            <motion.div key={i} initial={{ opacity: 0, scale: 0 }}
                                animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + i * 0.1 }}>
                                <Star fill="#fbbf24" className="text-yellow-400" size={28} />
                            </motion.div>
                        ))}
                    </div>

                    <button
                        onClick={() => navigate('/')}
                        className="relative z-10 w-full tap-btn btn-primary py-4 rounded-2xl font-black text-xl text-white flex items-center justify-center gap-2"
                    >
                        <HomeIcon size={22} /> Play Again
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
