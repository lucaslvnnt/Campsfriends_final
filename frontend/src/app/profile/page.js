'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiFetch, apiUpload } from '../../lib/api';
import { useAuth } from '../../components/AuthProvider';

export default function ProfilePage() {
  const { token, user, setUser, logout } = useAuth();
  const [form, setForm] = useState({
    name: '',
    surname: '',
    age: '',
    bio: '',
    likes: '',
    dislikes: '',
    hobbies: '',
    campsiteCompany: '',
    campsite: ''
  });
  const [companies, setCompanies] = useState([]);
  const [companyCampsites, setCompanyCampsites] = useState([]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [status, setStatus] = useState('');

  const baseUrl = useMemo(() => {
    const api = process.env.NEXT_PUBLIC_API_URL || '';
    return api.replace('/api', '');
  }, []);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        surname: user.surname || '',
        age: user.age || '',
        bio: user.bio || '',
        likes: (user.likes || []).join(', '),
        dislikes: (user.dislikes || []).join(', '),
        hobbies: (user.hobbies || []).join(', '),
        campsiteCompany: user.campsiteCompany || '',
        campsite: user.campsite || ''
      });
    }
  }, [user]);

  useEffect(() => {
    apiFetch('/campsites/companies')
      .then((data) => setCompanies(data.companies || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.campsiteCompany) {
      setCompanyCampsites([]);
      return;
    }
    apiFetch(`/campsites/${form.campsiteCompany}`)
      .then((data) => setCompanyCampsites(data.campsites || []))
      .catch(() => {});
  }, [form.campsiteCompany]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleCompanyChange = (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, campsiteCompany: value, campsite: '' }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!token) return;
    setStatus('Enregistrement...');

    try {
      const data = await apiFetch('/users/me', token, {
        method: 'PUT',
        body: JSON.stringify(form)
      });
      setUser(data.user);
      setStatus('Profil enregistre');
    } catch (err) {
      setStatus('Echec de l enregistrement');
    }
  };

  const handleUpload = async (event) => {
    if (!token || !event.target.files?.[0]) return;
    const formData = new FormData();
    formData.append('profilePic', event.target.files[0]);
    const tempUrl = URL.createObjectURL(event.target.files[0]);
    setPreviewUrl(tempUrl);

    try {
      const data = await apiUpload('/users/upload', token, formData);
      setUser(data.user);
      setPreviewUrl('');
    } catch (err) {
      setStatus('Echec de l upload');
    }
  };

  const handleExportUsers = async () => {
    if (!user?.isAdmin) return;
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

  return (
    <div className="grid gap-8 md:grid-cols-[300px_1fr]">
      <div className="glass card-shadow rounded-3xl p-6 space-y-4">
        <div className="h-48 w-full rounded-2xl overflow-hidden bg-white/10 flex items-center justify-center">
          {previewUrl ? (
            <img src={previewUrl} alt="Apercu" className="h-full w-full object-cover" />
          ) : user?.profilePicUrl ? (
            <img
              src={`${baseUrl}${user.profilePicUrl}?v=${user.updatedAt || Date.now()}`}
              alt="Profil"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-white/60">Televerser une photo</span>
          )}
        </div>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif"
          onChange={handleUpload}
        />
        <p className="text-xs text-white/60">
          Formats acceptes: JPG, PNG, WebP. HEIC n'est pas supporte par tous les navigateurs.
        </p>
      </div>

      <form onSubmit={handleSave} className="glass card-shadow rounded-3xl p-8 space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm text-white/70">Nom</label>
            <input
              value={form.name}
              onChange={handleChange('name')}
              className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
              required
            />
          </div>
          <div>
            <label className="text-sm text-white/70">Prenom</label>
            <input
              value={form.surname}
              onChange={handleChange('surname')}
              className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
              required
            />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm text-white/70">Age</label>
            <input
              type="number"
              value={form.age}
              onChange={handleChange('age')}
              className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            />
          </div>
          <div>
            <label className="text-sm text-white/70">Compagnie de camping</label>
            <select
              value={form.campsiteCompany}
              onChange={handleCompanyChange}
              className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            >
              <option value="">Choisir une compagnie</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="text-sm text-white/70">Camping</label>
          <select
            value={form.campsite}
            onChange={handleChange('campsite')}
            className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            disabled={!form.campsiteCompany}
          >
            <option value="">
              {form.campsiteCompany ? 'Choisir un camping' : "Selectionne d'abord une compagnie"}
            </option>
            {companyCampsites.map((site) => (
              <option key={site} value={site}>
                {site}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-white/50">
            Liste complete par compagnie. Dis-moi si tu veux ajouter d autres reseaux.
          </p>
        </div>
        <div>
          <label className="text-sm text-white/70">Bio</label>
          <textarea
            value={form.bio}
            onChange={handleChange('bio')}
            className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2 min-h-[120px]"
          />
        </div>
        <div>
          <label className="text-sm text-white/70">J'aime</label>
          <input
            value={form.likes}
            onChange={handleChange('likes')}
            className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            placeholder="Rando, feu de camp"
          />
        </div>
        <div>
          <label className="text-sm text-white/70">Je n'aime pas</label>
          <input
            value={form.dislikes}
            onChange={handleChange('dislikes')}
            className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            placeholder="Moustiques, bruit"
          />
        </div>
        <div>
          <label className="text-sm text-white/70">Centres d'interet</label>
          <input
            value={form.hobbies}
            onChange={handleChange('hobbies')}
            className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            placeholder="Yoga, escalade, etoiles"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-full bg-neon text-night py-3 font-medium hover:opacity-90 transition"
        >
          Enregistrer le profil
        </button>
        <button
          type="button"
          onClick={logout}
          className="w-full rounded-full border border-white/20 py-3 text-white/80 hover:bg-white/10 transition"
        >
          Deconnexion
        </button>
        {user?.isAdmin && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-widest text-white/50">Admin</p>
            <button
              type="button"
              onClick={handleExportUsers}
              className="mt-3 w-full rounded-full border border-white/20 py-3 text-white/80 hover:bg-white/10 transition"
            >
              Telecharger le CSV des utilisateurs
            </button>
            <a
              href="/admin"
              className="mt-3 block text-center text-xs text-white/60 hover:text-white"
            >
              Ouvrir l espace admin
            </a>
          </div>
        )}
        {status && <p className="text-sm text-white/70">{status}</p>}
      </form>
    </div>
  );
}
