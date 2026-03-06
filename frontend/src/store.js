import { create } from 'zustand';
import { io } from 'socket.io-client';

export const socket = io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000', {
    autoConnect: true,
});

export const useGameStore = create((set) => ({
    username: '',
    roomId: '',
    room: null,
    // Initialize socketId from socket.id immediately (socket may already be connected)
    socketId: socket.id || null,
    chat: [],
    setUsername: (name) => set({ username: name }),
    setRoomId: (id) => set({ roomId: id }),
    setRoom: (room) => set({ room }),
    setSocketId: (id) => set({ socketId: id }),
    addChatMessage: (msg) => set((state) => ({ chat: [...state.chat, msg] })),
    clearChat: () => set({ chat: [] }),
}));

// Keep socketId in sync whenever socket (re)connects
socket.on('connect', () => {
    useGameStore.getState().setSocketId(socket.id);
});
