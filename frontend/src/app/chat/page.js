'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../components/AuthProvider';

export default function ChatListPage() {
  const { token } = useAuth();
  const [chats, setChats] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!token) return;
    apiFetch('/chats', token)
      .then((data) => setChats(data.chats || []))
      .catch(() => setStatus('Echec du chargement'));
  }, [token]);

  if (!token) {
    return <p className="text-white/70">Connecte-toi pour voir tes messages.</p>;
  }

  return (
    <div className="glass card-shadow rounded-3xl p-6 space-y-4">
      <h2 className="text-xl font-semibold">Messages</h2>
      {status && <p className="text-white/60">{status}</p>}
      {chats.length === 0 && <p className="text-white/60">Aucune discussion pour le moment.</p>}
      {chats.map((chat) => (
        <Link
          key={chat._id}
          href={`/chat/${chat._id}`}
          className="block bg-white/5 rounded-2xl p-4 hover:bg-white/10 transition"
        >
          <p className="font-medium">
            {chat.otherUser?.name} {chat.otherUser?.surname}
          </p>
          <p className="text-sm text-white/60">{chat.lastMessage || 'Commence a discuter...'}</p>
        </Link>
      ))}
    </div>
  );
}
