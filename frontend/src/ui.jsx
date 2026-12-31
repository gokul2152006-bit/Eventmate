import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LoaderCircle, X, Heart, Ticket } from 'lucide-react';

export const categories = ['Movie', 'Concert', 'Sports', 'Comedy'];

export function Brand() {
  return <Link to="/" className="inline-flex shrink-0 items-center gap-1.5 text-[19px] font-extrabold tracking-display min-[370px]:text-[22px] sm:gap-2 sm:text-[25px]">
    <img src="/mark.svg" className="h-7 w-7 min-[370px]:h-8 min-[370px]:w-8 sm:h-9 sm:w-9" alt="" />EventMate
  </Link>;
}

export function Artwork({ event, banner = false, className = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState(false);
  const local = /^(movie|concert|sports|comedy)-(one|two)$/.test(event.id);
  const fallback = '/art/' + (event.category || 'concert').toLowerCase() + '-one.jpg';
  let src = local ? '/art/' + event.id + '.jpg' : event.image || fallback;
  if (banner && event.id === 'concert-one') src = '/art/headliner.jpg';
  return <img alt="" loading={loading} src={failed ? fallback : src} onError={() => setFailed(true)}
    className={'h-full w-full object-cover ' + className} />;
}

export function Save({ event, favorites, toggle }) {
  const saved = favorites.includes(event.id);
  return <button type="button" aria-pressed={saved} aria-label={(saved ? 'Unsave ' : 'Save ') + event.title}
    className="circle bg-black/50 backdrop-blur-md hover:bg-black/75" onClick={() => toggle(event.id)}>
    <Heart size={19} className={saved ? 'fill-sun text-sun' : ''} />
  </button>;
}

export function Modal({ title, close, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog ref={dialog} aria-label={title} onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close(); }}
    className="m-auto max-h-[90dvh] w-[92vw] max-w-md rounded-2xl border border-line bg-panel shadow-2xl">
    <div className="p-5 sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="subhead">{title}</h2>
        <button aria-label="Close" className="circle bg-raised" onClick={close}><X size={20} /></button>
      </div>
      {children}
    </div>
  </dialog>;
}

export const Back = ({ to = '/', children = 'Discover events' }) =>
  <Link className="link mb-6" to={to}><ArrowLeft size={17} />{children}</Link>;

export function ErrorNote({ children }) {
  return children ? <p role="alert" className="rounded-xl border border-blush/20 bg-blush/10 p-3.5 text-sm text-rose-200">{children}</p> : null;
}

export function Status({ error, retry }) {
  return <div role="status" className="mx-auto flex min-h-[40vh] max-w-lg flex-col items-center justify-center gap-4 p-4 text-center text-muted">
    {error ? <><ErrorNote>{error}</ErrorNote>
      {retry ? <button onClick={retry} className="secondary">Try again</button> : <Link className="action" to="/">Browse events</Link>}
    </> : <><LoaderCircle className="animate-spin text-sun" />Loading…</>}
  </div>;
}

export function Empty({ title, children, icon: Icon = Ticket }) {
  return <div className="my-6 flex min-h-64 flex-col items-center justify-center gap-5 rounded-2xl border border-dashed border-line px-4 py-10 text-center">
    <Icon className="text-sun" size={34} />
    <h2 className="subhead">{title}</h2>
    {children || <Link to="/" className="secondary">Discover events</Link>}
  </div>;
}
