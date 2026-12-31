import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api, money, post, useApi } from './api';
import { categories, ErrorNote, Modal, Status } from './ui';

function NewEvent({ close, done }) {
  const [category, setCategory] = useState('Movie');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const movie = category === 'Movie';
  async function submit(e) {
    e.preventDefault();
    const { price, capacity, ...fields } = Object.fromEntries(new FormData(e.currentTarget));
    const options = [{
      id: 'standard', name: movie ? 'Showtime' : 'General', capacity: Number(capacity),
      price: Number(price), seatSelection: movie,
    }];
    setBusy(true);
    try {
      const item = await post('/admin/events', { ...fields, options, category });
      done(item.event.title + ' added.');
    } catch (e) { setError(e.message); setBusy(false); }
  }
  return <Modal title="Add an event" close={() => { if (!busy) close(); }}>
    <form className="grid gap-4" onSubmit={submit}>
      <label className="label">Event title<input name="title" className="field" required maxLength={120} /></label>
      <label className="label">Category<select value={category} onChange={e => setCategory(e.target.value)} className="field">
        {categories.map(name => <option key={name}>{name}</option>)}</select></label>
      <label className="label">Date and time (IST)<input type="datetime-local" name="startsAt" className="field" required /></label>
      <label className="label">Venue and city<input name="venue" className="field" placeholder="Venue, Mumbai" required maxLength={150} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Price (₹)<input type="number" required name="price" className="field" min="0" max="10000000" /></label>
        <label className="label">Capacity<input type="number" required name="capacity" className="field" min="1" max={movie ? 50 : 100000} /></label>
      </div>
      <label className="label">Description<textarea name="description" className="field" rows="2" /></label>
      <label className="label">Image URL (optional)<input type="url" pattern="https://.*" name="image" className="field" placeholder="https://" /></label>
      <ErrorNote>{error}</ErrorNote>
      <button className="action" disabled={busy}>Add event</button>
    </form>
  </Modal>;
}

export default function Admin() {
  const summary = useApi('/admin/summary');
  const users = useApi('/admin/users');
  const [adding, setAdding] = useState(false);
  const [victim, setVictim] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  if (!summary.data) return <Status {...summary} />;
  const info = summary.data;

  function refresh(text) {
    setMessage(text);
    setAdding(false);
    setVictim(null);
    summary.retry();
    users.retry();
  }
  async function remove() {
    setBusy(true);
    try {
      await api('/admin/users/' + victim.id, { method: 'DELETE' });
      refresh('Account deleted.');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <div className="page space-y-8">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="title">Admin dashboard</h1>
      <button className="action" onClick={() => setAdding(true)}><Plus size={18} />Add event</button>
    </div>
    {message && <p role="status" className="text-emerald-300">{message}</p>}
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[['Events', info.events], ['Users', info.users], ['Bookings', info.bookings], ['Reserved value', money(info.revenue)]].map(([label,value]) =>
        <div className="card p-4" key={label}><dt className="text-sm text-muted">{label}</dt><dd className="mt-2 text-2xl font-bold sm:text-3xl">{value}</dd></div>)}
    </dl>
    <div className="card">
      <h2 className="subhead mb-4">Manage users</h2>
      {!users.data ? <Status {...users} /> : users.data.map(user =>
        <div className="flex items-center gap-3 border-t border-line py-4" key={user.id}>
          <div className="min-w-0 flex-1">{user.name}<p className="text-sm text-muted">{user.email}</p></div>
          <span className="text-xs text-muted">{user.role}</span>
          {user.role !== 'ADMIN' && <button className="circle text-blush" aria-label={'Delete ' + user.name}
            onClick={() => { setVictim(user); setError(''); }}><Trash2 size={17} /></button>}
        </div>)}
    </div>
    {adding && <NewEvent close={() => setAdding(false)} done={refresh} />}
    {victim && <Modal title="Delete account?" close={() => { if (!busy) setVictim(null); }}>
      <p className="mb-5 text-muted">This permanently removes {victim.email} and all of their bookings.</p>
      <ErrorNote>{error}</ErrorNote>
      <button disabled={busy} className="btn mt-3 bg-blush text-ink" onClick={remove}>Delete account</button>
    </Modal>}
  </div>;
}
