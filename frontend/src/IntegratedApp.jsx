import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Check, ChevronDown, LogOut, MapPin, Menu, Search, UserRound, X } from 'lucide-react';
import { api, cityOf, post, stored, useApi } from './api';
import { Brand, Empty, Modal, Status } from './ui';
import Discover from './Discover';
import { Bookings, Confirmation, EventDetails, Review, Seats } from './Tickets';
import { Login, Profile } from './Account';
import Admin from './Admin';
import ChatWindow from './components/Chatbot/ChatWindow';

function CityPicker({ city, select, close }) {
  const request = useApi('/events');
  const cities = [...new Set(request.data?.map(({ event }) => cityOf(event)).filter(Boolean))].sort();
  return <Modal title="Choose your city" close={close}>
    {!request.data ? <Status {...request} /> : <div className="grid gap-2">
      {['', ...cities].map(place => <button key={place}
        className="flex items-center gap-3 rounded-xl bg-raised p-4 text-left hover:bg-white/10"
        aria-pressed={city === place} onClick={() => { select(place); close(); }}>
        <MapPin size={17} className="text-muted" />{place || 'All cities'}
        {city === place && <Check size={18} className="ml-auto text-sun" />}
      </button>)}
    </div>}
  </Modal>;
}

function Header({ user, logout, city, selectCity, query }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const search = useRef(null);
  const [menu, setMenu] = useState(false);
  const [cities, setCities] = useState(false);
  const links = [['/', 'Discover'], ['/bookings', 'My bookings'], ['/saved', 'Saved']];
  if (user?.role === 'ADMIN') links.push(['/admin', 'Admin']);
  useEffect(() => {
    const shortcut = event => {
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey &&
          !['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName) && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  function update(value) {
    navigate(value ? '/events?q=' + encodeURIComponent(value) : '/', { replace: pathname === '/events' });
  }
  const active = path => pathname === path || (path === '/' && pathname === '/events');
  return <header className="border-b border-white/[.09]">
    <div className="wrap flex flex-wrap items-center gap-x-3 gap-y-3 py-3 sm:gap-x-5 lg:min-h-[80px] lg:flex-nowrap lg:py-0 xl:gap-x-8">
      <Brand />
      <nav aria-label="Main navigation" className="hidden shrink-0 self-stretch lg:ml-1 lg:flex lg:gap-5 xl:ml-4 xl:gap-8">
        {links.map(([path,label]) => <Link key={path} to={path} aria-current={active(path) ? 'page' : undefined}
          className={'relative flex items-center text-[14px] font-semibold transition hover:text-white xl:text-[15px] ' +
            (active(path) ? 'text-sun after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-sun' : 'text-muted')}>{label}</Link>)}
      </nav>
      <div className="order-last flex h-11 w-full min-w-0 items-center gap-3 rounded-full border border-line bg-panel px-4 text-muted focus-within:border-sun lg:order-none lg:ml-auto lg:max-w-[365px] lg:flex-1">
        <Search size={18} />
        <input ref={search} aria-label="Search events and venues" placeholder="Search events, venues..." value={query}
          className="w-full min-w-0 bg-transparent text-base text-white outline-none placeholder:text-zinc-400 focus-visible:outline-none lg:text-sm"
          onChange={e => update(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { update(''); e.target.blur(); } }} />
        {query ? <button className="flex h-9 items-center" aria-label="Clear search" onClick={() => update('')}><X size={17} /></button> :
          <kbd className="hidden rounded-md border border-white/15 px-1.5 font-sans text-xs leading-5 lg:block">/</kbd>}
      </div>
      <button className="ml-auto hidden min-h-10 items-center gap-2 text-sm font-medium text-zinc-100 hover:text-sun min-[460px]:flex lg:ml-0"
        onClick={() => setCities(true)}><MapPin size={18} className="text-sun" />
        <span className="max-w-[115px] truncate">{city || 'All cities'}</span><ChevronDown size={15} /></button>
      {user ? <Link to="/profile" className="secondary ml-auto min-h-10 max-w-[100px] px-3 min-[460px]:ml-0" aria-label="My profile">
        <UserRound size={17} /><span className="hidden truncate min-[390px]:inline">{user.name.split(' ')[0]}</span>
      </Link> : <Link to="/login" className="action ml-auto min-h-10 shrink-0 px-3 min-[460px]:ml-0 sm:px-5">
        <UserRound className="max-[370px]:hidden" size={17} strokeWidth={2.2} />Sign in
      </Link>}
      <button aria-label="Open menu" className="-mr-2 grid h-10 w-9 place-items-center lg:hidden" onClick={() => setMenu(true)}><Menu size={23} /></button>
    </div>
    {menu && <Modal title="Menu" close={() => setMenu(false)}>
      <nav className="flex flex-col divide-y divide-line font-medium">
        {links.map(([path,label]) => <Link key={path} className={'py-4 ' + (active(path) ? 'text-sun' : '')}
          to={path} onClick={() => setMenu(false)}>{label}</Link>)}
        <button className="flex items-center gap-2 py-4" onClick={() => { setMenu(false); setCities(true); }}>
          <MapPin size={17} />{city || 'All cities'}<ChevronDown size={16} /></button>
        {user && <><Link className="py-4" to="/profile" onClick={() => setMenu(false)}>Profile</Link>
          <button className="flex items-center gap-2 py-4 text-blush" onClick={() => { setMenu(false); logout(); }}><LogOut size={17} />Sign out</button></>}
      </nav>
    </Modal>}
    {cities && <CityPicker city={city} select={selectCity} close={() => setCities(false)} />}
  </header>;
}

function clearSession() {
  localStorage.removeItem('eventmate_token');
  localStorage.removeItem('eventmate_user');
  sessionStorage.removeItem('eventmate_last_booking');
}

function Shell() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem('eventmate_token'));
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [city, setCity] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { pathname, search } = location;
  const query = pathname === '/events' ? new URLSearchParams(search).get('q') || '' : '';

  const [lists, setLists] = useState(() => stored(localStorage, 'eventmate_saved', {}));
  const key = user ? user.email : 'guest';
  const favorites = lists[key] || [];
  function toggle(id) {
    const updated = { ...lists, [key]: favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id] };
    setLists(updated);
    localStorage.setItem('eventmate_saved', JSON.stringify(updated));
  }

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const controller = new AbortController();
    function expire() { clearSession(); setUser(null); }
    function sync(event) {
      if (event.key === 'eventmate_token') {
        setLoading(true);
        setUser(null);
        setAttempt(i => i + 1);
      }
    }
    window.addEventListener('session-expired', expire);
    window.addEventListener('storage', sync);
    if (localStorage.getItem('eventmate_token')) {
      api('/me', { signal: controller.signal }).then(setUser).catch(e => {
        if (!controller.signal.aborted && e.status !== 401) setProblem(e.message);
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    } else setLoading(false);
    return () => {
      controller.abort();
      window.removeEventListener('session-expired', expire);
      window.removeEventListener('storage', sync);
    };
  }, [attempt]);

  function logout() {
    post('/auth/logout').catch(() => {});
    clearSession();
    sessionStorage.removeItem('eventmate_draft');
    setUser(null);
    navigate('/');
  }
  function signIn(account, token) {
    localStorage.setItem('eventmate_token', token);
    setUser(account);
  }
  function selectCity(value) {
    setCity(value);
    navigate('/');
  }
  const saved = { favorites, toggle };
  const discover = { ...saved, city, query, clear: () => selectCity('') };
  const requireUser = page => user ? page :
    <Navigate replace to="/login" state={{ from: pathname + search }} />;

  return <div className="flex min-h-dvh flex-col">
    <Header user={user} logout={logout} city={city} selectCity={selectCity} query={query} />
    <main className="min-w-0 flex-1">
      {loading || problem ? <Status error={problem} retry={() => {
        setLoading(true); setProblem(''); setAttempt(a => a + 1);
      }} /> : <Routes>
        <Route path="/" element={<Discover {...discover} />} />
        <Route path="/events" element={<Discover {...discover} />} />
        <Route path="/saved" element={<Discover key="saved" {...discover} savedOnly />} />
        <Route path="/cineplex/:eventId" element={<EventDetails {...saved} />} />
        <Route path="/event-booking/:eventId" element={<EventDetails {...saved} />} />
        <Route path="/booking/:eventId/:optionId" element={<Seats key={pathname} />} />
        <Route path="/payment" element={requireUser(<Review />)} />
        <Route path="/confirmation" element={requireUser(<Confirmation />)} />
        <Route path="/bookings" element={requireUser(<Bookings />)} />
        <Route path="/profile" element={requireUser(<Profile user={user} setUser={setUser} logout={logout} />)} />
        <Route path="/admin" element={requireUser(user?.role === 'ADMIN' ? <Admin /> : <Navigate replace to="/" />)} />
        <Route path="/login" element={user ? <Navigate replace to="/" /> : <Login signIn={signIn} />} />
        <Route path="*" element={<Empty title="Page not found" />} />
      </Routes>}
    </main>
    <footer className="border-t border-line">
      <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-4 py-8 text-sm text-muted lg:pr-14">
        <Brand /><Link className="link sm:ml-auto" to="/">Discover</Link>
        <Link className="link" to="/bookings">My bookings</Link>
        <Link className="link" to="/saved">Saved</Link>
        <ChatWindow />
      </div>
    </footer>
  </div>;
}

export default function IntegratedApp() {
  return <BrowserRouter><Shell /></BrowserRouter>;
}
