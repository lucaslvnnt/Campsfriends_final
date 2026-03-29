'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../components/AuthProvider';

export default function SignupPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiFetch('/auth/signup', null, {
        method: 'POST',
        body: JSON.stringify({
          email: email || undefined,
          phone: phone || undefined,
          password,
          name,
          surname
        })
      });

      login(data.token, data.user);
      router.push('/profile');
    } catch (err) {
      setError('Echec de l inscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto glass card-shadow rounded-3xl p-8">
      <h2 className="text-2xl font-semibold mb-6">Cree ton compte</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-sm text-white/70">Email</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            placeholder="email@exemple.com"
          />
        </div>
        <div>
          <label className="text-sm text-white/70">Telephone</label>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            placeholder="06 00 00 00 00"
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm text-white/70">Nom</label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
              required
            />
          </div>
          <div>
            <label className="text-sm text-white/70">Prenom</label>
            <input
              value={surname}
              onChange={(event) => setSurname(event.target.value)}
              className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
              required
            />
          </div>
        </div>
        <div>
          <label className="text-sm text-white/70">Mot de passe</label>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full rounded-xl bg-white/10 border border-white/10 px-4 py-2"
            required
          />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-neon text-night py-3 font-medium hover:opacity-90 transition"
        >
          {loading ? 'Creation...' : "S'inscrire"}
        </button>
        <p className="text-xs text-white/60">Entre un email ou un telephone (ou les deux).</p>
      </form>
    </div>
  );
}
