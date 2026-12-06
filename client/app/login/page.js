'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', contact: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await api(`/auth/${mode}`, { method: 'POST', body: f });
      window.location.href = '/dashboard'; // full reload so the navbar picks up the session
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-3xl">{mode === 'login' ? 'Log in' : 'Create an account'}</h1>
      <form onSubmit={submit} className="panel space-y-4">
        {mode === 'register' && (
          <>
            <div><label className="label" htmlFor="name">Your name</label><input id="name" className="field" required value={f.name} onChange={set('name')} /></div>
            <div><label className="label" htmlFor="contact">Phone (optional)</label><input id="contact" className="field" value={f.contact} onChange={set('contact')} /></div>
          </>
        )}
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" required value={f.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" className="field" required minLength={mode === 'register' ? 8 : 1} value={f.password} onChange={set('password')} /></div>
        {error && <p role="alert" className="font-semibold text-kumkum">{error}</p>}
        <button className="btn btn-primary w-full">{mode === 'login' ? 'Log in' : 'Create account'}</button>
      </form>
      <button className="mt-4 underline" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
      </button>
    </div>
  );
}
