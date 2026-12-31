import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LogOut, UserRound } from 'lucide-react';
import { post, useApi } from './api';
import { Back, ErrorNote } from './ui';

export function Login({ signIn }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [register, setRegister] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      const { token, ...user } = await post(register ? '/auth/register' : '/auth/login', values);
      signIn(user, token);
      navigate(state?.from || '/', { replace: true });
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return <div className="page max-w-[1000px]">
    <Back />
    <div className="grid overflow-hidden rounded-3xl border border-line bg-panel md:grid-cols-[.92fr_1.08fr]">
      <div className="relative min-h-36 md:min-h-[540px]">
        <img src="/art/headliner.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-[68%_35%]" />
      </div>
      <div className="flex flex-col justify-center px-5 py-8 sm:p-10 lg:p-12">
        <h1 className="title">{register ? 'Create account' : 'Welcome back'}</h1>
        <p className="mt-2 text-sm text-muted">{state?.from === '/payment' ? 'Your selection is ready for review after sign in.' :
          register ? 'Create your EventMate account to book tickets.' : 'Sign in to book events and manage your tickets.'}</p>
        <form onSubmit={submit} className="my-7 grid gap-5">
          {register && <label className="label">Name<input name="name" autoComplete="name" className="field" required maxLength={80} /></label>}
          <label className="label">Email address<input name="email" autoComplete="email" type="email" required className="field" placeholder="you@example.com" /></label>
          <div className="label"><label htmlFor="password">Password</label>
            <div className="relative">
              <input id="password" name="password" required type={show ? 'text' : 'password'} className="field pr-12"
                minLength={8} placeholder={register ? 'At least 8 characters' : 'Enter password'} autoComplete={register ? 'new-password' : 'current-password'} />
              <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}
                className="circle absolute right-1 top-1/2 -translate-y-1/2 text-muted">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
          </div>
          <ErrorNote>{error}</ErrorNote>
          <button className="action" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
        </form>
        <p className="text-center text-sm text-muted">{register ? 'Already registered?' : 'New to EventMate?'}{' '}
          <button className="font-semibold text-sun" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>
            {register ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </div>
    </div>
  </div>;
}

export function Profile({ user, setUser, logout }) {
  const { data, error: loadError } = useApi('/bookings');
  const [name, setName] = useState(user.name);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const updated = await post('/me', { name }, 'PUT');
      setName(updated.name);
      setUser(updated);
      setSaved(true);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <div className="page max-w-xl">
    <Back />
    <h1 className="title mb-7">My profile</h1>
    <section className="card space-y-6">
      <div className="flex items-center gap-4">
        <div className="circle h-14 w-14 bg-sun/10 text-sun"><UserRound /></div>
        <div><h2 className="subhead">{user.name}</h2><p className="text-sm text-muted">{user.email}</p></div>
      </div>
      <form className="grid gap-4" onSubmit={save}>
        <label className="label">Display name<input className="field" required maxLength={80} value={name}
          onChange={e => { setName(e.target.value); setSaved(false); }} /></label>
        <button className="action" disabled={busy || !name.trim() || name.trim() === user.name}>Save changes</button>
        {saved && <p role="status" className="text-sm text-emerald-300">Profile updated.</p>}
      </form>
      <ErrorNote>{error || loadError}</ErrorNote>
      <Link className="flex items-center justify-between border-t border-line pt-6 font-medium" to="/bookings">
        My bookings {data && '(' + data.length + ')'}<ArrowRight size={18} /></Link>
      <button className="link text-blush" onClick={logout}><LogOut size={17} />Sign out</button>
    </section>
  </div>;
}
