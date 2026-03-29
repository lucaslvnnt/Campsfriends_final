'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { formatCampsiteLabel } from '../../lib/campsites';
import { useAuth } from '../../components/AuthProvider';

export default function SwipePage() {
  const { token } = useAuth();
  const [feed, setFeed] = useState([]);
  const [index, setIndex] = useState(0);
  const [anim, setAnim] = useState('');
  const [status, setStatus] = useState('');

  const baseUrl = useMemo(() => {
    const api = process.env.NEXT_PUBLIC_API_URL || '';
    return api.replace('/api', '');
  }, []);

  useEffect(() => {
    if (!token) return;
    apiFetch('/users/swipe-feed', token)
      .then((data) => setFeed(data.users || []))
      .catch(() => setStatus('Echec du chargement'));
  }, [token]);

  const current = feed[index];

  const advance = () => {
    setTimeout(() => {
      setAnim('');
      setIndex((prev) => prev + 1);
    }, 250);
  };

  const handleLike = async () => {
    if (!current) return;
    setAnim('translate-x-16 opacity-0');
    try {
      const data = await apiFetch(`/users/${current._id}/like`, token, { method: 'POST' });
      if (data.matched) {
        setStatus('Match! Commence a discuter.');
      }
    } catch (err) {
      setStatus('Echec du like');
    }
    advance();
  };

  const handleDislike = async () => {
    if (!current) return;
    setAnim('-translate-x-16 opacity-0');
    try {
      await apiFetch(`/users/${current._id}/dislike`, token, { method: 'POST' });
    } catch (err) {
      setStatus('Echec du skip');
    }
    advance();
  };

  const handleBlock = async () => {
    if (!current) return;
    await apiFetch(`/users/${current._id}/block`, token, { method: 'POST' });
    advance();
  };

  const handleReport = async () => {
    if (!current) return;
    const reason = window.prompt('Pourquoi signaler cet utilisateur ?') || '';
    await apiFetch(`/users/${current._id}/report`, token, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
    setStatus('Signalement envoye.');
  };

  if (!token) {
    return <p className="text-white/70">Connecte-toi pour commencer a swiper.</p>;
  }

  if (!current) {
    return <p className="text-white/70">Plus de campeurs a proximite. Reviens plus tard.</p>;
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        className={`glass card-shadow rounded-[2.5rem] w-full max-w-md p-6 transition-all duration-300 ${anim}`}
      >
        <div className="h-72 rounded-3xl overflow-hidden bg-white/10">
          {current.profilePicUrl ? (
            <img
              src={`${baseUrl}${current.profilePicUrl}`}
              alt={current.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-white/50">
              Pas de photo
            </div>
          )}
        </div>
        <div className="mt-4 space-y-2">
          <h3 className="text-2xl font-semibold">
            {current.name} {current.surname}{' '}
            <span className="text-white/60 text-lg">{current.age || ''}</span>
          </h3>
          <p className="text-white/70">{current.bio || 'Pas de bio pour le moment.'}</p>
          <p className="text-sm text-white/50">
            Camping: {formatCampsiteLabel(current.campsiteCompany, current.campsite)}
          </p>
          <p className="text-sm text-white/50">Hobbies: {(current.hobbies || []).join(', ')}</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={handleDislike}
          className="px-6 py-3 rounded-full border border-white/20 hover:bg-white/10 transition"
        >
          Refuser / passer
        </button>
        <button
          onClick={handleLike}
          className="px-6 py-3 rounded-full bg-blush hover:opacity-90 transition"
        >
          Ajouter en ami
        </button>
      </div>

      <div className="flex items-center gap-4 text-sm text-white/60">
        <button onClick={handleBlock} className="hover:text-white">Bloquer</button>
        <button onClick={handleReport} className="hover:text-white">Signaler</button>
      </div>

      {status && <p className="text-white/70">{status}</p>}
    </div>
  );
}
