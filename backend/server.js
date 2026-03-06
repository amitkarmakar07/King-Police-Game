const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mysql = require('mysql2/promise');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
});

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// In-memory state for fast realtime lookup
const rooms = {};

const ROLES_5 = ['King', 'Police', 'Robber', 'Thief', 'Snatcher'];
const ROLES_4 = ['King', 'Police', 'Robber', 'Thief'];
const POINTS = { 'King': 1200, 'Police': 800, 'Robber': 500, 'Thief': 300, 'Snatcher': 200 };

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('create_room', async ({ username, targetScore, maxPlayers }, callback) => {
        try {
            const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
            const mp = (maxPlayers === 4) ? 4 : 5;
            rooms[roomId] = {
                id: roomId,
                hostId: socket.id,
                targetScore: targetScore || 5000,
                maxPlayers: mp,
                status: 'lobby',
                players: [{ id: socket.id, username, score: 0, role: null }],
                chat: [],
                roundState: {}
            };

            socket.join(roomId);
            await pool.execute('INSERT INTO rooms (id, host_id, target_score) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE host_id=VALUES(host_id)', [roomId, null, targetScore]);
            await pool.execute('INSERT INTO players (id, username, room_id, is_host) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE username=VALUES(username), room_id=VALUES(room_id), score=0, role=NULL', [socket.id, username, roomId, true]);

            callback({ success: true, roomId, room: rooms[roomId] });
            // Also broadcast so App.jsx room_update handler fires
            io.to(roomId).emit('room_update', rooms[roomId]);
        } catch (error) {
            console.error(error);
            callback({ success: false, error: error.message });
        }
    });

    socket.on('join_room', async ({ roomId, username }, callback) => {
        try {
            roomId = roomId.toUpperCase();
            const room = rooms[roomId];
            if (!room) return callback({ success: false, error: 'Room not found' });
            if (room.status !== 'lobby') return callback({ success: false, error: 'Game already started' });
            if (room.players.length >= room.maxPlayers) return callback({ success: false, error: 'Room is full' });

            room.players.push({ id: socket.id, username, score: 0, role: null });
            socket.join(roomId);
            await pool.execute('INSERT INTO players (id, username, room_id, is_host) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE username=VALUES(username), room_id=VALUES(room_id), score=0, role=NULL', [socket.id, username, roomId, false]);

            io.to(roomId).emit('room_update', room);
            callback({ success: true, room });
        } catch (error) {
            callback({ success: false, error: error.message });
        }
    });

    socket.on('start_game', async ({ roomId }) => {
        const room = rooms[roomId];
        if (room && room.hostId === socket.id && room.players.length === room.maxPlayers) {
            await startRound(roomId);
        }
    });

    socket.on('show_winner', async ({ roomId }) => {
        const room = rooms[roomId];
        if (room && room.hostId === socket.id && room.status === 'result' && room.roundState.gameOver) {
            room.status = 'finished';
            io.to(roomId).emit('game_over', { winner: room.roundState.winner, room });
        }
    });

    socket.on('chat_message', async ({ roomId, message }) => {
        const room = rooms[roomId];
        if (!room) return;

        // Simple rate limit could be added here
        const player = room.players.find(p => p.id === socket.id);
        if (!player) return;

        const chatMsg = { id: Date.now(), playerId: socket.id, playerName: player.username, message, timestamp: new Date() };
        room.chat.push(chatMsg);
        if (room.chat.length > 50) room.chat.shift();

        io.to(roomId).emit('chat_message', chatMsg);

        io.to(roomId).emit('play_sound', 'message');
        // We can also save to DB asynchronously
        pool.execute('INSERT INTO chat_messages (room_id, player_id, player_name, message) VALUES (?, ?, ?, ?)',
            [roomId, socket.id, player.username, message]).catch(console.error);
    });

    socket.on('king_choice', ({ roomId, targetRole }) => {
        const room = rooms[roomId];
        if (room && room.status === 'playing' && room.roundState.kingId === socket.id) {
            room.roundState.targetRole = targetRole; // string e.g., 'Robber', 'Thief', or 'Snatcher'
            io.to(roomId).emit('police_turn', { targetRole });
            io.to(roomId).emit('room_update', room);
        }
    });

    socket.on('police_guess', async ({ roomId, targetPlayerId }) => {
        const room = rooms[roomId];
        if (room && room.status === 'playing' && room.roundState.policeId === socket.id && room.roundState.targetRole) {
            const targetPlayer = room.players.find(p => p.id === targetPlayerId);
            const isCorrect = targetPlayer && targetPlayer.role === room.roundState.targetRole;

            await handleRoundResult(roomId, isCorrect, targetPlayer);
        }
    });

    socket.on('next_round', async ({ roomId }) => {
        const room = rooms[roomId];
        if (room && room.hostId === socket.id && room.status === 'result') {
            await startRound(roomId);
        }
    });

    socket.on('disconnect', () => {
        for (const roomId in rooms) {
            const room = rooms[roomId];
            const pIdx = room.players.findIndex(p => p.id === socket.id);
            if (pIdx > -1) {
                room.players.splice(pIdx, 1);
                if (room.players.length === 0) {
                    delete rooms[roomId];
                } else {
                    if (room.hostId === socket.id) {
                        room.hostId = room.players[0].id; // transfer host
                    }
                    io.to(roomId).emit('room_update', room);
                }
            }
        }
    });
});

async function startRound(roomId) {
    const room = rooms[roomId];
    room.status = 'playing';
    room.roundState = { kingId: null, policeId: null, targetRole: null };

    // assign roles based on maxPlayers
    const roleSet = room.maxPlayers === 4 ? ROLES_4 : ROLES_5;
    let shuffledRoles = [...roleSet].sort(() => Math.random() - 0.5);
    let playerRoles = {}; // for DB

    room.players.forEach((p, idx) => {
        p.role = shuffledRoles[idx];
        playerRoles[p.role] = p.id;
        if (p.role === 'King') room.roundState.kingId = p.id;
        if (p.role === 'Police') room.roundState.policeId = p.id;
    });

    io.to(roomId).emit('room_update', room);
    io.to(roomId).emit('roles_assigned', { players: room.players });

    try {
        await pool.execute('INSERT INTO game_rounds (room_id, king_id, police_id, robber_id, thief_id, snatcher_id) VALUES (?, ?, ?, ?, ?, ?)',
            [roomId, playerRoles['King'], playerRoles['Police'], playerRoles['Robber'], playerRoles['Thief'], playerRoles['Snatcher']]
        );
    } catch (e) { console.error(e); }
}

async function handleRoundResult(roomId, isCorrect, guessedPlayer) {
    const room = rooms[roomId];
    const roundPoints = {};
    room.players.forEach(p => roundPoints[p.id] = 0);

    const king = room.players.find(p => p.role === 'King');
    const police = room.players.find(p => p.role === 'Police');
    const actualTarget = room.players.find(p => p.role === room.roundState.targetRole);

    if (isCorrect) {
        // Police found the right criminal:
        // Police +800, King +1200
        // Guilty criminal: LOSES their own role points (negative)
        // ALL other non-police non-king players: still earn their own role points
        roundPoints[police.id] = 800;
        roundPoints[king.id] = 1200;
        room.players.forEach(p => {
            if (p.role === room.roundState.targetRole) {
                roundPoints[p.id] = -POINTS[p.role]; // criminal loses their points
            } else if (p.role !== 'Police' && p.role !== 'King') {
                roundPoints[p.id] = POINTS[p.role]; // other criminals still earn their points
            }
        });
    } else {
        // Police guessed wrong:
        // Police -800, King +1000 (less than usual), everyone else gets their own role points
        roundPoints[police.id] = -800;
        room.players.forEach(p => {
            if (p.role === 'King') {
                roundPoints[p.id] = 1000;
            } else if (p.role !== 'Police') {
                roundPoints[p.id] = POINTS[p.role];
            }
        });
    }

    // apply points
    room.players.forEach(p => p.score += (roundPoints[p.id] || 0));
    room.status = 'result';
    room.roundState.isCorrect = isCorrect;
    room.roundState.guessedPlayer = guessedPlayer;
    room.roundState.roundPoints = roundPoints;

    // DB updates
    for (const p of room.players) {
        if (roundPoints[p.id] !== 0) {
            pool.execute('INSERT INTO scores (room_id, player_id, points, reason) VALUES (?, ?, ?, ?)',
                [roomId, p.id, roundPoints[p.id], isCorrect ? 'correct' : 'wrong']).catch(console.error);
            pool.execute('UPDATE players SET score = score + ? WHERE id = ?', [roundPoints[p.id], p.id]).catch(console.error);
        }
    }

    // check win status
    const winner = room.players.find(p => p.score >= room.targetScore);
    if (winner) {
        room.roundState.gameOver = true;
        room.roundState.winner = winner;
    }

    io.to(roomId).emit('round_result', { isCorrect, room, roundPoints });
}

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
