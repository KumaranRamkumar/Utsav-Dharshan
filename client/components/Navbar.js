'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUser } from '../lib/useUser';
import { api } from '../lib/api';

export default function Navbar() {
  const [user, setUser] = useUser();
  const router = useRouter();

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/');
    router.refresh();
  }

  return (
    <header className="bg-ink text-white">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3" aria-label="Main">
        <Link href="/" className="font-display text-2xl text-turmeric">Utsav Darshan</Link>
        <div className="flex flex-wrap items-center gap-1 text-base">
          <Link href="/submit" className="rounded px-3 py-2 hover:bg-white/10">Add an event</Link>
          {user === undefined ? null : user ? (
            <>
              <Link href="/dashboard" className="rounded px-3 py-2 hover:bg-white/10">My events</Link>
              {user.role === 'admin' && <Link href="/admin" className="rounded px-3 py-2 hover:bg-white/10">Admin</Link>}
              <button onClick={logout} className="rounded px-3 py-2 hover:bg-white/10">Log out</button>
            </>
          ) : (
            <Link href="/login" className="rounded bg-turmeric px-4 py-2 font-semibold text-ink">Log in</Link>
          )}
        </div>
      </nav>
    </header>
  );
}
