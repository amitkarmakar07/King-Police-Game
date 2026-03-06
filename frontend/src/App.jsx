import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import { socket, useGameStore } from './store';
import Home from './pages/Home';
import Lobby from './pages/Lobby';
import Game from './pages/Game';
import Winner from './pages/Winner';

function AppLogic() {
    const { setSocketId, setRoom, addChatMessage } = useGameStore();
    const navigate = useNavigate();

    useEffect(() => {
        // Set socketId eagerly in case socket already connected before mount
        if (socket.id) setSocketId(socket.id);


        socket.on('room_update', (room) => {
            setRoom(room);
            if (room.status === 'lobby') {
                navigate(`/lobby/${room.id}`, { replace: true });
            }
            if (room.status === 'playing' || room.status === 'result') {
                navigate(`/game/${room.id}`, { replace: true });
            }
        });

        socket.on('roles_assigned', () => {
            toast.success('Roles have been assigned!', { icon: '🎲' });
        });

        socket.on('round_result', ({ room }) => {
            setRoom(room);
        });

        socket.on('game_over', ({ winner, room }) => {
            setRoom(room);
            navigate(`/winner/${room.id}`, { state: { winner }, replace: true });
        });

        socket.on('chat_message', (msg) => {
            addChatMessage(msg);
        });

        return () => {
            socket.off('room_update');
            socket.off('roles_assigned');
            socket.off('round_result');
            socket.off('game_over');
            socket.off('chat_message');
        };
    }, [navigate, setRoom, setSocketId, addChatMessage]);

    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/lobby/:id" element={<Lobby />} />
            <Route path="/game/:id" element={<Game />} />
            <Route path="/winner/:id" element={<Winner />} />
        </Routes>
    );
}

export default function App() {
    return (
        <Router>
            <div className="min-h-screen flex flex-col items-center justify-center p-4">
                <AppLogic />
                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: {
                            background: '#1E293B',
                            color: '#fff',
                            border: '1px solid rgba(255,255,255,0.1)'
                        }
                    }}
                />
            </div>
            <div className="fixed bottom-2 left-0 right-0 text-center text-[10px] text-white/30 font-bold pointer-events-none z-0 tracking-widest uppercase mix-blend-overlay">
                MADE FOR 😀 BY AMIT:)
            </div>
        </Router>
    );
}
