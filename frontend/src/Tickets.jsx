import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Check, CircleCheck, MapPin, Minus, Plus, Printer, Ticket } from 'lucide-react';
import { date, eventPath, money, post, stored, time, useApi } from './api';
import { Artwork, Back, Empty, ErrorNote, Modal, Save, Status } from './ui';

function WhenWhere({ event, start }) {
  return <div className="space-y-2.5">
    <p className="meta"><CalendarDays size={17} />{date(start || event.startsAt)}{start && ' · ' + time(start)}</p>
    <p className="meta"><MapPin size={17} />{event.venue}</p>
  </div>;
}

function useCheckout() {
  const navigate = useNavigate();
  return (eventId, optionId, quantity, seats = []) => {
    const requestId = window.crypto.randomUUID?.();
    sessionStorage.setItem('eventmate_draft', JSON.stringify({ eventId, optionId, seats, quantity, requestId }));
    navigate('/payment');
  };
}

function Price({ entry, quantity }) {
  return <div className="space-y-3 text-sm">
    <p className="flex justify-between gap-4 text-muted">{quantity} × {money(entry.option.price)}
      <span className="text-white">{money(entry.option.price * quantity)}</span></p>
    <p className="flex justify-between gap-4 text-muted">Booking fee
      <span className="text-white">{money(entry.fee * quantity)}</span></p>
    <p className="flex justify-between gap-4 border-t border-line pt-4 text-lg font-bold">Total
      <span>{money((entry.option.price + entry.fee) * quantity)}</span></p>
  </div>;
}

export function EventDetails(props) {
  const { eventId } = useParams();
  const request = useApi('/events/' + eventId);
  if (!request.data) return <Status {...request} />;
  return <Options key={eventId} {...request.data} {...props} />;
}

function Options({ event, options, ...saved }) {
  const movie = event.category === 'Movie';
  const initial = options.find(entry => entry.bookable);
  const [selected, choose] = useState(initial);
  const [quantity, setQuantity] = useState(1);
  const checkout = useCheckout();
  const max = selected && Math.min(selected.limit, selected.available);
  return <div className="page">
    <Back />
    <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
      <section className="min-w-0">
        <div className="relative mb-6 aspect-[1.85] overflow-hidden rounded-2xl">
          <Artwork event={event} loading="eager" />
          <div className="absolute right-4 top-4"><Save event={event} {...saved} /></div>
        </div>
        <p className="eyebrow">{event.category}</p>
        <h1 className="title mb-5 mt-2">{event.title}</h1>
        <WhenWhere event={event} start={movie ? null : event.startsAt} />
        <p className="mt-6 leading-7 text-zinc-300">{event.description}</p>
      </section>
      <section className="card space-y-6">
        <h2 className="subhead">Choose a {movie ? 'showtime' : 'section'}</h2>
        <div className="grid gap-3">
          {options.map(entry => {
            const { option, bookable, available, upcoming } = entry;
            const active = entry === selected;
            return <button key={option.id} disabled={!bookable} aria-pressed={active}
              onClick={() => { choose(entry); setQuantity(q => Math.min(q, available, entry.limit)); }}
              className={'flex items-center gap-3 rounded-xl border p-4 text-left ' +
                (active ? 'border-sun bg-sun/5' : 'border-line enabled:hover:bg-raised')}>
              <span className={'grid h-5 w-5 shrink-0 place-items-center rounded-full border ' +
                (active ? 'border-sun bg-sun text-ink' : 'border-zinc-500')}>{active && <Check size={13} strokeWidth={3} />}</span>
              <span className="flex-1 font-semibold">{movie ? time(entry.startsAt) : option.name}
                <span className="mt-1 block text-xs font-normal text-muted">
                  {!upcoming ? 'Ended' : available ? available + ' available' : 'Sold out'}
                </span>
              </span>
              <strong>{money(option.price)}</strong>
            </button>;
          })}
        </div>
        {selected && (movie ? <>
          <p className="text-sm text-muted">Each ticket includes an additional {money(selected.fee)} booking fee.</p>
          <Link className="action w-full" to={'/booking/' + event.id + '/' + selected.option.id}>Choose seats <ArrowRight size={18} /></Link>
        </> : <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-semibold">Tickets</h3><p className="text-xs text-muted">Up to {max} per booking</p></div>
            <div className="flex items-center gap-4 rounded-full border border-line bg-ink p-1">
              <button className="circle bg-raised" aria-label="Remove ticket" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus size={16} /></button>
              <strong aria-live="polite">{quantity}</strong>
              <button className="circle bg-raised" aria-label="Add ticket" disabled={quantity >= max} onClick={() => setQuantity(quantity + 1)}><Plus size={16} /></button>
            </div>
          </div>
          <Price entry={selected} quantity={quantity} />
          <button className="action w-full" onClick={() => checkout(event.id, selected.option.id, quantity)}>Review booking <ArrowRight size={18} /></button>
        </>)}
        {!selected && <p className="text-muted">Tickets are no longer available for this event.</p>}
      </section>
    </div>
  </div>;
}

export function Seats() {
  const { eventId, optionId } = useParams();
  const request = useApi('/events/' + eventId);
  const [selected, set] = useState([]);
  const checkout = useCheckout();
  if (!request.data) return <Status {...request} />;
  const { event, options } = request.data;
  const entry = options.find(({ option }) => option.id === optionId && option.seatSelection);
  if (!entry?.bookable) return <Empty title="This showtime is unavailable">
    <Link className="secondary" to={eventPath(event)}>See other showtimes</Link>
  </Empty>;
  const seats = Array.from({ length: entry.option.capacity }, (_, i) =>
    String.fromCharCode(65 + Math.floor(i / 10)) + (i % 10 + 1));
  return <div className="page">
    <Back to={eventPath(event)}>Showtimes</Back>
    <h1 className="title mb-4">{event.title}</h1>
    <WhenWhere event={event} start={entry.startsAt} />
    <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <section className="card px-2 min-[420px]:px-4 sm:px-7">
        <h2 className="subhead text-center">Choose your seats</h2>
        <p className="mt-2 text-center text-sm text-muted">Select up to {entry.limit} seats</p>
        <div className="mx-auto my-8 w-[78%] rounded-[50%] border-t-[3px] border-sun/75 bg-gradient-to-b from-sun/10 pt-3 text-center text-[10px] font-medium uppercase tracking-[.25em] text-muted">Screen</div>
        <div className="mx-auto grid max-w-xl grid-cols-10 gap-[3px] sm:gap-2">
          {seats.map(seat => {
            const taken = entry.takenSeats.includes(seat);
            const active = selected.includes(seat);
            return <button className={'aspect-square rounded-t-lg rounded-b border-b-[3px] text-[clamp(10px,2.6vw,14px)] font-semibold ' +
              (taken ? 'border-zinc-600 bg-zinc-700 text-zinc-500' : active ? 'border-amber-500 bg-sun text-ink' : 'border-zinc-500 bg-raised hover:bg-zinc-600')}
              key={seat} disabled={taken || (!active && selected.length >= entry.limit)} aria-pressed={active}
              aria-label={seat + (taken ? ' taken' : '')} onClick={() => set(active ? selected.filter(s => s !== seat) : [...selected, seat])}>
              {seat}
            </button>;
          })}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-4 text-xs text-muted sm:gap-6 sm:text-sm">
          {['Available', 'Selected', 'Taken'].map((label, i) => <span className="flex items-center gap-2" key={label}>
            <span className={'h-3 w-3 rounded-sm ' + ['border border-zinc-400', 'bg-sun', 'bg-zinc-700'][i]} />{label}</span>)}
        </div>
      </section>
      <aside className="card space-y-5">
        <h2 className="subhead">Your seats</h2>
        <p className="text-sm text-muted" aria-live="polite">{selected.join(', ') || 'No seats selected'}</p>
        <Price entry={entry} quantity={selected.length} />
        <button className="action w-full" disabled={!selected.length} onClick={() => checkout(eventId, optionId, selected.length, selected)}>
          Review booking <ArrowRight size={18} /></button>
      </aside>
    </div>
  </div>;
}

export function Review() {
  const navigate = useNavigate();
  const [draft] = useState(() => stored(sessionStorage, 'eventmate_draft'));
  const request = useApi(draft && '/events/' + draft.eventId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!draft) return <Empty title="No tickets selected" />;
  if (!request.data) return <Status {...request} />;
  const { event, options } = request.data;
  const entry = options.find(o => o.option.id === draft.optionId);
  if (!entry) return <Empty title="This ticket option is unavailable" />;
  const back = entry.option.seatSelection ? '/booking/' + event.id + '/' + draft.optionId : eventPath(event);

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      const { booking } = await post('/bookings', draft);
      sessionStorage.removeItem('eventmate_draft');
      navigate('/confirmation?id=' + booking.id, { replace: true });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return <div className="page max-w-xl">
    <Back to={back}>Change selection</Back>
    <h1 className="title mb-6">Review booking</h1>
    <div className="card space-y-6">
      <div className="aspect-[2.6] overflow-hidden rounded-xl"><Artwork event={event} /></div>
      <h2 className="subhead">{event.title}</h2>
      <WhenWhere event={event} start={entry.startsAt} />
      <p className="flex items-center gap-2 font-medium"><Ticket size={19} className="text-sun"/>
        {draft.quantity} {draft.quantity === 1 ? 'ticket' : 'tickets'} · {draft.seats.length ? 'Seats ' + draft.seats.join(', ') : entry.option.name}</p>
      <Price entry={entry} quantity={draft.quantity} />
      <p className="rounded-xl bg-raised p-4 text-sm leading-relaxed text-zinc-300">This reserves your tickets immediately. No payment is collected online.</p>
      <ErrorNote>{error}</ErrorNote>
      {error && <Link to={back} className="link">Check availability and change selection</Link>}
      <button disabled={busy} className="action w-full" onClick={confirm}>{busy ? 'Confirming…' : 'Confirm reservation'} <ArrowRight size={18} /></button>
    </div>
  </div>;
}

function TicketDetails({ item }) {
  const { event, booking, option, startsAt } = item;
  const cancelled = booking.status === 'CANCELLED';
  return <div className="ticket card space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="flex items-center gap-2 font-bold"><Ticket className="text-sun" />EventMate</span>
      <span className={cancelled ? 'eyebrow text-blush' : 'eyebrow text-emerald-300'}>{booking.status}</span>
    </div>
    <div className="border-t border-dashed border-zinc-600 pt-5">
      <h2 className="subhead mb-4">{event.title}</h2>
      <WhenWhere event={event} start={startsAt} />
    </div>
    <div className="flex flex-wrap justify-between gap-4 border-y border-dashed border-zinc-600 py-5 text-sm">
      <div>Tickets<strong className="mt-1 block text-base">{booking.quantity}</strong></div>
      <div>{option.seatSelection ? 'Seats' : 'Section'}<strong className="mt-1 block text-base">{booking.seats.join(', ') || option.name}</strong></div>
      <div>Total<strong className="mt-1 block text-base">{money(booking.total)}</strong></div>
    </div>
    <p className="text-xs text-muted">Booking reference<span className="mt-1 block select-all font-mono text-sm text-white">{booking.id}</span></p>
  </div>;
}

export function Confirmation() {
  const [params] = useSearchParams();
  const id = params.get('id') || sessionStorage.getItem('eventmate_last_booking');
  const request = useApi(id && '/bookings/' + encodeURIComponent(id));
  if (!id) return <Empty title="Choose a ticket from your bookings"><Link className="action" to="/bookings">My bookings</Link></Empty>;
  if (!request.data) return <Status {...request} />;
  const confirmed = request.data.booking.status === 'CONFIRMED';
  return <div className="page max-w-xl space-y-6">
    <div className="no-print text-center">
      {confirmed && <CircleCheck size={48} className="mx-auto mb-4 text-sun" />}
      <h1 className="title">{confirmed ? 'Booking confirmed' : 'Booking cancelled'}</h1>
    </div>
    <TicketDetails item={request.data} />
    <div className="no-print flex flex-wrap justify-center gap-3">
      {confirmed && <button className="action" onClick={() => window.print()}><Printer size={17} />Print ticket</button>}
      <Link className="secondary" to="/bookings">My bookings</Link>
    </div>
  </div>;
}

export function Bookings() {
  const request = useApi('/bookings');
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!request.data) return <Status {...request} />;
  async function cancel() {
    setBusy(true);
    try {
      await post('/bookings/' + pending.booking.id + '/cancel');
      setPending(null);
      request.retry();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <section className="page max-w-5xl">
    <h1 className="title mb-8">My bookings</h1>
    {!request.data.length && <Empty title="No bookings yet" />}
    <div className="grid gap-5">
      {request.data.slice().reverse().map(item => {
        const { event, booking, option, startsAt, cancellable } = item;
        const confirmed = booking.status === 'CONFIRMED';
        return <article className="card flex flex-col gap-6 md:flex-row md:items-center" key={booking.id}>
          <div className="aspect-[2.2] shrink-0 overflow-hidden rounded-xl md:aspect-[1.15] md:w-48"><Artwork event={event} /></div>
          <div className="min-w-0 flex-1">
            <p className={confirmed ? 'eyebrow text-emerald-300' : 'eyebrow text-blush'}>{booking.status}</p>
            <h2 className="subhead mb-3 mt-1.5">{event.title}</h2>
            <WhenWhere event={event} start={startsAt} />
            <p className="mt-3 text-sm font-medium">{booking.quantity} × {booking.seats.join(', ') || option.name} · {money(booking.total)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 md:flex-col">
            <Link className="secondary" to={'/confirmation?id=' + booking.id}>{confirmed ? 'View ticket' : 'View details'}</Link>
            {cancellable && <button className="link text-blush" onClick={() => { setError(''); setPending(item); }}>Cancel booking</button>}
          </div>
        </article>;
      })}
    </div>
    {pending && <Modal title="Cancel this booking?" close={() => { if (!busy) setPending(null); }}>
      <p className="mb-5 text-muted">{pending.booking.quantity === 1 ? 'Your ticket' : 'All ' + pending.booking.quantity + ' tickets'} for {pending.event.title} will be released.</p>
      <ErrorNote>{error}</ErrorNote>
      <div className="mt-5 flex flex-wrap gap-3">
        <button className="secondary" disabled={busy} onClick={() => setPending(null)}>Keep tickets</button>
        <button className="btn bg-blush text-ink" disabled={busy} onClick={cancel}>Cancel booking</button>
      </div>
    </Modal>}
  </section>;
}
