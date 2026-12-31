import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clapperboard, Heart, LayoutGrid,
  MapPin, MicVocal, Music2, SlidersHorizontal, Sparkles, Trophy,
} from 'lucide-react';
import { activeOptions, cityOf, date, eventPath, fromPrice, money, time, useApi } from './api';
import { Artwork, categories, Empty, Modal, Save, Status } from './ui';

const filters = [
  ['All', 'All events', LayoutGrid], ['Movie', 'Movies', Clapperboard],
  ['Concert', 'Concerts', Music2], ['Sports', 'Sports', Trophy], ['Comedy', 'Comedy', MicVocal],
];
const defaults = { day: '', max: '', order: 'date', available: false };

function Featured({ items }) {
  const [slide, setSlide] = useState(0);
  const index = slide % items.length;
  const item = items[index];
  const { event } = item;
  const show = activeOptions(item)[0];
  const next = step => setSlide((index + step + items.length) % items.length);
  return <section aria-label="Featured events" aria-roledescription="carousel"
    className="relative isolate flex min-h-[385px] flex-col justify-end overflow-hidden rounded-[22px] bg-panel md:min-h-[clamp(340px,27vw,510px)] md:justify-center">
    <div className="absolute inset-0 -z-20">
      <Artwork key={event.id} event={event} banner loading="eager"
        className={event.id === 'concert-one' ? 'object-[67%_center] max-md:!h-[74%]' : 'md:object-[center_40%]'} />
    </div>
    <div className="hero absolute inset-0 -z-10" />
    <div aria-live="polite" className="px-5 pb-[4.25rem] pt-32 sm:px-9 md:max-w-[72%] md:py-16 md:pl-[4.5%]">
      <div className="eyebrow mb-3 flex items-center gap-2 text-[11px] md:mb-4 md:text-xs">
        <Sparkles size={17} fill="currentColor" strokeWidth={1.5}/>Featured event
      </div>
      <h1 className="text-[clamp(2rem,8.5vw,3rem)] font-extrabold leading-[1.06] tracking-display md:text-[clamp(2.65rem,4.75vw,4.65rem)]">{event.title}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-zinc-100 md:mt-5 md:text-[15px]">
        <span className="flex items-center gap-2"><CalendarDays size={17} />{date(show.startsAt, { day: 'numeric', month: 'short', year: 'numeric' })} · {time(show.startsAt)}</span>
        <span className="flex items-center gap-2"><MapPin size={18} />{event.venue}</span>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 min-[380px]:gap-x-5 md:mt-8">
        <Link className="action min-h-12 gap-2 px-4 font-bold min-[380px]:gap-3 min-[380px]:px-6 min-[380px]:text-[15px]" to={eventPath(event)}>Book tickets <ArrowRight size={19} /></Link>
        <span className="text-xs text-zinc-200 min-[380px]:text-sm">From <strong className="text-sm text-white min-[380px]:text-base">{money(fromPrice(item))}</strong></span>
      </div>
    </div>
    {items.length > 1 && <>
      <div className="absolute bottom-4 left-5 flex items-center gap-2 sm:left-9 md:bottom-5 md:left-[4.5%]">
        {items.map(({ event: entry }, i) =>
          <button key={entry.id} onClick={() => setSlide(i)} aria-label={'Feature ' + entry.title} aria-current={index === i}
            className="flex h-7 items-center"><span className={'block h-[6px] rounded-full transition-all ' + (index === i ? 'w-7 bg-sun' : 'w-[7px] bg-white/50 hover:bg-white')} /></button>)}
      </div>
      <div className="absolute bottom-3 right-4 flex gap-2 md:bottom-6 md:right-7 md:gap-3">
        <button className="glass md:h-11 md:w-11" onClick={() => next(-1)} aria-label="Previous featured event"><ChevronLeft size={21} /></button>
        <button className="glass md:h-11 md:w-11" onClick={() => next(1)} aria-label="Next featured event"><ChevronRight size={21} /></button>
      </div>
    </>}
  </section>;
}

function EventCard({ item, index, ...saved }) {
  const { event } = item;
  const show = activeOptions(item)[0];
  const when = show?.startsAt || event.startsAt;
  return <article className="relative flex min-w-0 flex-col">
    <Link className="group flex h-full flex-col rounded-2xl" to={eventPath(event)}>
      <div className="relative aspect-[1.58] overflow-hidden rounded-2xl bg-panel">
        <Artwork event={event} loading={index < 4 ? 'eager' : 'lazy'} className="transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute left-3 top-3 flex h-[52px] w-[46px] flex-col items-center justify-center rounded-[11px] bg-white/95 text-ink shadow-sm">
          <span className="text-xl font-extrabold leading-none tracking-tight">{date(when, {day:'2-digit'})}</span>
          <span className="mt-1 text-[10px] font-bold uppercase leading-none tracking-widest">{date(when, {month:'short'})}</span>
        </div>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <h3 className="text-[19px] font-bold leading-tight tracking-tight group-hover:text-sun">{event.title}</h3>
      </div>
      <p className="meta mt-2"><MapPin size={15} />{event.venue}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium text-muted">
        <span className="text-white">{show ? 'From ' + money(fromPrice(item)) : item.options.some(o => o.upcoming) ? 'Sold out' : 'Ended'}</span>
        <span aria-hidden="true" className="h-1 w-1 rounded-full bg-zinc-600" />{event.category}
      </p>
    </Link>
    <div className="absolute right-3 top-3"><Save event={event} {...saved} /></div>
  </article>;
}

function FilterModal({ initial, close, apply }) {
  const [values, set] = useState(initial);
  const field = key => ({ value: values[key], onChange: e => set({ ...values, [key]: e.target.value }) });
  return <Modal title="Filter events" close={close}>
    <form className="grid gap-5" onSubmit={e => { e.preventDefault(); apply(values); close(); }}>
      <label className="label">Date<input type="date" className="field" {...field('day')} /></label>
      <label className="label">Maximum ticket price (₹)<input type="number" min="0" className="field" placeholder="Any price" {...field('max')} /></label>
      <label className="label">Sort by<select className="field" {...field('order')}>
        <option value="date">Soonest first</option><option value="low">Lowest price</option><option value="high">Highest price</option>
      </select></label>
      <label className="flex items-center gap-3 text-sm"><input className="h-5 w-5 accent-sun" type="checkbox" checked={values.available}
        onChange={e => set({ ...values, available: e.target.checked })} />Only show available tickets</label>
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="link" onClick={() => set(defaults)}>Reset filters</button>
        <button className="action">Apply filters <Check size={16} /></button>
      </div>
    </form>
  </Modal>;
}

export default function Discover({ savedOnly, city, query, clear, ...saved }) {
  const request = useApi('/events');
  const [type, setType] = useState('All');
  const [settings, setSettings] = useState(defaults);
  const [open, setOpen] = useState(false);
  if (!request.data) return <Status {...request} />;
  const count = Object.keys(defaults).filter(key => defaults[key] !== settings[key]).length;
  const local = request.data.filter(({ event }) => savedOnly ? saved.favorites.includes(event.id) : !city || cityOf(event) === city);
  const upcoming = local.filter(item => activeOptions(item).length);
  const featured = ['Concert', 'Movie', 'Sports', 'Comedy'].map(category =>
    upcoming.find(item => item.event.category === category)).filter(Boolean);
  const showHero = !savedOnly && !query && featured.length > 0;
  const visible = local.filter(item => {
    const { event } = item;
    const text = [event.title, event.venue, event.description, event.category].join(' ').toLowerCase();
    return (type === 'All' || event.category === type)
      && text.includes(query.trim().toLowerCase())
      && (!settings.day || event.startsAt.startsWith(settings.day))
      && (settings.max === '' || fromPrice(item) <= Number(settings.max))
      && (!settings.available || activeOptions(item).length);
  }).sort((a,b) => {
    const availability = Number(!activeOptions(a).length) - Number(!activeOptions(b).length);
    if (availability) return availability;
    if (settings.order === 'date') return a.event.startsAt.localeCompare(b.event.startsAt);
    return (fromPrice(a) - fromPrice(b)) * (settings.order === 'low' ? 1 : -1);
  });
  const Heading = showHero ? 'h2' : 'h1';
  return <div className="wrap pb-14 pt-5 md:pt-7">
    {showHero && <Featured key={city} items={featured} />}
    <section className={showHero ? 'mt-8 md:mt-10' : 'mt-4'}>
      <div className="flex items-center justify-between gap-2">
        <Heading className="text-[26px] font-bold tracking-display md:text-[32px]">
          {savedOnly ? 'Saved events' : query ? 'Search results' : 'Explore events'}
        </Heading>
        <button aria-label="Filters" className="secondary shrink-0 px-3 sm:hidden" onClick={() => setOpen(true)}>
          <SlidersHorizontal size={16} /><span className="hidden min-[375px]:inline">Filters</span>{count || ''}
        </button>
      </div>
      <div className="my-5 flex items-center justify-between gap-4 md:mb-6 md:mt-4">
        <div className="grid w-full min-w-0 grid-cols-5 gap-1.5 min-[780px]:flex min-[780px]:gap-2.5" role="group" aria-label="Event category">
          {filters.map(([id, label, Icon]) => <button key={id} aria-pressed={type === id}
            className={'btn shrink-0 border px-3 max-[779px]:flex-col max-[779px]:gap-1 max-[779px]:rounded-xl max-[779px]:px-0 max-[779px]:text-[clamp(10px,2.75vw,13px)] max-[779px]:leading-4 lg:px-5 ' + (type === id ? 'border-sun bg-sun text-ink' : 'border-line bg-panel text-zinc-200 hover:bg-raised')}
            onClick={() => setType(id)}><Icon size={17} />{id === 'All' ? <span>All<span className="max-[540px]:hidden"> events</span></span> : label}</button>)}
        </div>
        <button className="secondary hidden shrink-0 px-4 sm:inline-flex" onClick={() => setOpen(true)}>
          <SlidersHorizontal size={17} /> Filters {count || ''}
        </button>
      </div>
      {visible.length ? <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[540px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-x-6">
        {visible.map((item, index) => <EventCard key={item.event.id} item={item} index={index} {...saved} />)}
      </div> : savedOnly && !local.length ? <Empty title="No saved events yet" icon={Heart} /> :
        <Empty title="No events match your filters"><button className="secondary" onClick={() => {
          setSettings(defaults); setType('All'); clear();
        }}>Clear filters</button></Empty>}
    </section>
    {open && <FilterModal initial={settings} close={() => setOpen(false)} apply={setSettings} />}
  </div>;
}
