'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { getSocket } from '../../../lib/socket';
import { useAuth } from '../../../components/AuthProvider';

export default function ChatPage() {
  const params = useParams();
  const chatId = params.chatId;
  const { token, user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [otherUser, setOtherUser] = useState(null);
  const [input, setInput] = useState('');
  const [invite, setInvite] = useState(null);
  const [game, setGame] = useState(null);
  const [showGame, setShowGame] = useState(false);

  useEffect(() => {
    if (!token || !chatId) return;
    apiFetch(`/chats/${chatId}/messages`, token)
      .then((data) => setMessages(data.messages || []))
      .catch(() => {});

    apiFetch('/chats', token)
      .then((data) => {
        const chat = data.chats.find((item) => item._id === chatId);
        setOtherUser(chat?.otherUser || null);
      })
      .catch(() => {});
  }, [token, chatId]);

  useEffect(() => {
    if (!token || !chatId) return;
    const socket = getSocket(token);
    if (!socket) return;

    socket.emit('chat:join', chatId);

    const handler = (message) => {
      if (message.chatId === chatId) {
        setMessages((prev) => [...prev, message]);
      }
    };

    const handleInvite = (payload) => {
      if (otherUser && payload.from && payload.from !== otherUser._id) return;
      setInvite(payload);
      setShowGame(true);
    };

    const handleState = (payload) => {
      if (!payload?.players) return;
      if (
        payload.players.X === user?._id ||
        payload.players.O === user?._id
      ) {
        setGame(payload);
        setShowGame(true);
      }
    };

    socket.on('chat:new', handler);
    socket.on('game:invited', handleInvite);
    socket.on('game:state', handleState);

    return () => {
      socket.off('chat:new', handler);
      socket.off('game:invited', handleInvite);
      socket.off('game:state', handleState);
    };
  }, [token, chatId, otherUser, user]);

  const sendMessage = () => {
    if (!input.trim() || !token || !otherUser) return;
    const socket = getSocket(token);
    socket.emit('chat:send', { chatId, to: otherUser._id, body: input.trim() });
    setInput('');
  };

  const inviteToGame = () => {
    if (!token || !otherUser) return;
    const socket = getSocket(token);
    socket.emit('game:invite', { to: otherUser._id });
    setShowGame(true);
  };

  const acceptInvite = () => {
    if (!invite || !token) return;
    const socket = getSocket(token);
    socket.emit('game:join', { gameId: invite.gameId });
    setInvite(null);
    setShowGame(true);
  };

  const makeMove = (index) => {
    if (!game || !token) return;
    const socket = getSocket(token);
    socket.emit('game:move', { gameId: game.id, index });
  };

  const resetGame = () => {
    if (!game || !token) return;
    const socket = getSocket(token);
    socket.emit('game:reset', { gameId: game.id });
  };

  if (!token) {
    return <p className="text-white/70">Connecte-toi pour acceder au chat.</p>;
  }

  return (
    <div className="glass card-shadow rounded-3xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">
          {otherUser ? `${otherUser.name} ${otherUser.surname}` : 'Discussion'}
        </h2>
        <div className="flex items-center gap-2">
          <button className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/60">
            Appel
          </button>
          <button
            onClick={inviteToGame}
            disabled={!otherUser}
            className={`rounded-full px-3 py-1 text-xs text-white ${
              otherUser ? 'bg-blush' : 'bg-white/10 text-white/40'
            }`}
          >
            Inviter au jeu
          </button>
        </div>
      </div>

      <div className="h-[420px] overflow-y-auto space-y-3 pr-2">
        {messages.map((msg) => (
          <div
            key={msg._id}
            className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm ${
              msg.from === user?._id
                ? 'ml-auto bg-blush text-white'
                : 'bg-white/10 text-white'
            }`}
          >
            {msg.body}
          </div>
        ))}
      </div>

      {showGame && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Morpion</p>
            <button
              onClick={() => setShowGame(false)}
              className="text-xs text-white/50 hover:text-white"
            >
              Fermer
            </button>
          </div>

          {invite && (
            <div className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
              <span className="text-sm">Invitation au morpion</span>
              <button
                onClick={acceptInvite}
                className="rounded-full bg-neon text-night px-3 py-1 text-xs"
              >
                Accepter
              </button>
            </div>
          )}

          {!invite && !game && (
            <p className="text-xs text-white/60">
              Invitation envoyee. En attente de reponse.
            </p>
          )}

          {game && (
            <>
              <p className="text-xs text-white/60">
                Tu es{' '}
                <span className="text-white font-semibold">
                  {game.players.X === user?._id ? 'X' : 'O'}
                </span>{' '}
                - Tour: {game.turn}
              </p>
              <div className="grid grid-cols-3 gap-2 max-w-xs">
                {game.board.map((cell, idx) => (
                  <button
                    key={idx}
                    onClick={() => makeMove(idx)}
                    className="h-14 w-14 rounded-xl bg-white/10 text-lg font-semibold hover:bg-white/20"
                  >
                    {cell || ''}
                  </button>
                ))}
              </div>
              {game.winner && (
                <p className="text-sm text-white/70">Gagnant: {game.winner}</p>
              )}
              <button
                onClick={resetGame}
                className="rounded-full border border-white/20 px-3 py-1 text-xs"
              >
                Reinitialiser
              </button>
            </>
          )}
        </div>
      )}

      <div className="flex items-center gap-3">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              sendMessage();
            }
          }}
          className="flex-1 rounded-full bg-white/10 border border-white/10 px-4 py-3"
          placeholder="Ecris un message"
        />
        <button
          onClick={sendMessage}
          className="rounded-full bg-neon text-night px-5 py-3 font-medium"
        >
          Envoyer
        </button>
      </div>
    </div>
  );
}
