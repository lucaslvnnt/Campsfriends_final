'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { formatCampsiteLabel } from '../../lib/campsites';
import { useAuth } from '../../components/AuthProvider';

export default function FriendsPage() {
  const { token } = useAuth();
  const [requests, setRequests] = useState({ sent: [], received: [] });
  const [friends, setFriends] = useState([]);
  const [status, setStatus] = useState('');

  const formatStatus = (value) => {
    if (value === 'accepted') return 'accepte';
    if (value === 'refused') return 'refuse';
    if (value === 'pending') return 'en attente';
    return value || '';
  };

  const loadData = async () => {
    if (!token) return;
    try {
      const reqData = await apiFetch('/friends/requests', token);
      const friendsData = await apiFetch('/friends/list', token);
      setRequests(reqData);
      setFriends(friendsData.friends || []);
    } catch (err) {
      setStatus('Echec du chargement');
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const acceptRequest = async (id) => {
    await apiFetch(`/friends/requests/${id}/accept`, token, { method: 'POST' });
    loadData();
  };

  const refuseRequest = async (id) => {
    await apiFetch(`/friends/requests/${id}/refuse`, token, { method: 'POST' });
    loadData();
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section className="glass card-shadow rounded-3xl p-6 space-y-4">
        <h2 className="text-xl font-semibold">Demandes d'amis</h2>
        <div className="space-y-3">
          {requests.received?.length === 0 && (
            <p className="text-white/60">Aucune demande.</p>
          )}
          {requests.received?.map((req) => (
            <div key={req._id} className="flex items-center justify-between bg-white/5 p-3 rounded-xl">
              <div>
                <p className="font-medium">
                  {req.from?.name} {req.from?.surname}
                </p>
                <p className="text-xs text-white/60">
                  {formatCampsiteLabel(req.from?.campsiteCompany, req.from?.campsite)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => acceptRequest(req._id)}
                  className="px-3 py-1 rounded-full bg-neon text-night text-sm"
                >
                  Accepter
                </button>
                <button
                  onClick={() => refuseRequest(req._id)}
                  className="px-3 py-1 rounded-full border border-white/20 text-sm"
                >
                  Refuser
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="pt-4 border-t border-white/10">
          <h3 className="text-sm text-white/60 uppercase tracking-widest">Envoyees</h3>
          {requests.sent?.length === 0 && (
            <p className="text-white/60">Aucune demande envoyee.</p>
          )}
          {requests.sent?.map((req) => (
            <div key={req._id} className="text-sm text-white/70">
              {req.to?.name} {req.to?.surname} - {formatStatus(req.status)}
            </div>
          ))}
        </div>
      </section>

      <section className="glass card-shadow rounded-3xl p-6 space-y-4">
        <h2 className="text-xl font-semibold">Amis et matchs</h2>
        {friends.length === 0 && <p className="text-white/60">Aucun match pour le moment.</p>}
        {friends.map((friend) => (
          <div key={friend._id} className="flex items-center gap-4 bg-white/5 p-3 rounded-xl">
            <div className="h-10 w-10 rounded-full bg-white/10" />
            <div>
              <p className="font-medium">
                {friend.name} {friend.surname}
              </p>
              <p className="text-xs text-white/60">
                {formatCampsiteLabel(friend.campsiteCompany, friend.campsite)}
              </p>
            </div>
          </div>
        ))}
      </section>

      {status && <p className="text-white/60">{status}</p>}
    </div>
  );
}
