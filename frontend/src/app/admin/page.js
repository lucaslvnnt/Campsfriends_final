'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../components/AuthProvider';

export default function AdminPage() {
  const { token, user, logout } = useAuth();
  const [status, setStatus] = useState('');
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

  useEffect(() => {
    const loadUsers = async () => {
      if (!token || !user?.isAdmin) return;

      setLoadingUsers(true);
      try {
        const res = await fetch(`${apiUrl}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) {
          throw new Error('Echec du chargement');
        }
        const data = await res.json();
        setUsers(data.users || []);
      } catch (err) {
        setStatus('Echec du chargement');
      } finally {
        setLoadingUsers(false);
      }
    };

    loadUsers();
  }, [apiUrl, token, user]);

  useEffect(() => {
    const loadReports = async () => {
      if (!token || !user?.isAdmin) return;

      setLoadingReports(true);
      try {
        const res = await fetch(`${apiUrl}/admin/reports`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) {
          throw new Error('Echec du chargement');
        }
        const data = await res.json();
        setReports(data.reports || []);
      } catch (err) {
        setStatus('Echec du chargement des signalements');
      } finally {
        setLoadingReports(false);
      }
    };

    loadReports();
  }, [apiUrl, token, user]);

  const handleExportUsers = async () => {
    if (!user?.isAdmin) {
      setStatus('Acces reserve a campsfriend29@gmail.com');
      return;
    }

    setStatus('Export en cours...');
    try {
      const res = await fetch(`${apiUrl}/admin/users/export`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error('Echec de l export');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `users-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setStatus('CSV telecharge');
    } catch (err) {
      setStatus('Echec de l export');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!user?.isAdmin) {
      setStatus('Acces reserve a campsfriend29@gmail.com');
      return;
    }

    const confirmDelete = window.confirm(
      'Supprimer cet utilisateur ? Cela supprimera ses chats, messages et demandes.'
    );
    if (!confirmDelete) return;

    try {
      const res = await fetch(`${apiUrl}/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error('Echec de la suppression');
      }

      setUsers((prev) => prev.filter((item) => item.id !== userId));
      setStatus('Utilisateur supprime');

      if (userId === user?._id) {
        logout();
      }
    } catch (err) {
      setStatus('Echec de la suppression');
    }
  };

  if (!token) {
    return <p className="text-white/70">Connexion requise.</p>;
  }

  if (!user?.isAdmin) {
    return (
      <div className="glass card-shadow rounded-3xl p-6 space-y-4 max-w-xl">
        <h2 className="text-xl font-semibold">Espace admin</h2>
        <p className="text-sm text-white/70">
          Acces reserve a campsfriend29@gmail.com
        </p>
      </div>
    );
  }

  return (
    <div className="glass card-shadow rounded-3xl p-6 space-y-5 max-w-3xl">
      <h2 className="text-xl font-semibold">Espace admin</h2>
      <p className="text-sm text-white/60">Statut: Admin actif</p>

      <button
        type="button"
        onClick={handleExportUsers}
        className="w-full rounded-full border border-white/20 py-3 text-white/80 hover:bg-white/10 transition"
      >
        Telecharger le CSV des utilisateurs
      </button>

      {status && <p className="text-sm text-white/70">{status}</p>}

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Utilisateurs</p>
          {loadingUsers && <span className="text-xs text-white/50">Chargement...</span>}
        </div>
        {users.length === 0 && !loadingUsers && (
          <p className="mt-2 text-xs text-white/50">Aucun utilisateur.</p>
        )}
        {users.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs text-white/70">
              <thead className="text-white/50">
                <tr>
                  <th className="pb-2">Nom</th>
                  <th className="pb-2">Contact</th>
                  <th className="pb-2">Compagnie</th>
                  <th className="pb-2">Camping</th>
                  <th className="pb-2">Cree le</th>
                  <th className="pb-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-white/80">
                {users.map((row) => (
                  <tr key={row.id} className="border-t border-white/5">
                    <td className="py-2">
                      {row.name} {row.surname}
                    </td>
                    <td className="py-2">{row.email || row.phone || '-'}</td>
                    <td className="py-2">{row.campsiteCompany || '-'}</td>
                    <td className="py-2">{row.campsite || '-'}</td>
                    <td className="py-2">
                      {row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        onClick={() => handleDeleteUser(row.id)}
                        className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/70 hover:bg-white/10"
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Signalements</p>
          {loadingReports && <span className="text-xs text-white/50">Chargement...</span>}
        </div>
        {reports.length === 0 && !loadingReports && (
          <p className="mt-2 text-xs text-white/50">Aucun signalement.</p>
        )}
        {reports.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs text-white/70">
              <thead className="text-white/50">
                <tr>
                  <th className="pb-2">Signale par</th>
                  <th className="pb-2">Utilisateur</th>
                  <th className="pb-2">Raison</th>
                  <th className="pb-2">Date</th>
                </tr>
              </thead>
              <tbody className="text-white/80">
                {reports.map((report) => (
                  <tr key={report.id} className="border-t border-white/5">
                    <td className="py-2">
                      {report.reporter
                        ? `${report.reporter.name} ${report.reporter.surname}`
                        : 'Inconnu'}
                    </td>
                    <td className="py-2">
                      {report.reported
                        ? `${report.reported.name} ${report.reported.surname}`
                        : 'Inconnu'}
                    </td>
                    <td className="py-2">{report.reason || '-'}</td>
                    <td className="py-2">
                      {report.createdAt
                        ? new Date(report.createdAt).toLocaleDateString()
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
