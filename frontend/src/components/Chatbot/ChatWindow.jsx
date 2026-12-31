import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { sendMessageToAI } from '../../services/aiService';

export default function ChatWindow() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(['Hi! How can I help with your booking?']);
  const body = useRef(null);

  useEffect(() => {
    if (open) body.current.scrollTop = body.current.scrollHeight;
  }, [messages, open, busy]);

  async function send(e) {
    e.preventDefault();
    if (busy || !input.trim()) return;
    setBusy(true);
    setMessages(list => [...list, input.trim()]);
    setInput('');
    const reply = await sendMessageToAI(input.trim());
    setMessages(list => [...list, reply]);
    setBusy(false);
  }

  return <aside className={'no-print z-30 text-white ' + (open ? 'fixed bottom-4 right-4 sm:bottom-6 sm:right-6' : 'lg:fixed lg:bottom-6 lg:right-6')} onKeyDown={e => {
    if (e.key === 'Escape') setOpen(false);
  }}>
    {open ? <section aria-label="Booking help" className="flex h-[min(440px,80dvh)] w-[min(355px,calc(100vw-2rem))] flex-col rounded-2xl border border-line bg-panel shadow-2xl">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="flex items-center gap-2 font-bold"><MessageCircle size={19} className="text-sun" />Booking help</h2>
        <button className="circle" aria-label="Close help" onClick={() => setOpen(false)}><X size={18} /></button>
      </div>
      <div ref={body} role="log" className="flex-1 space-y-3 overflow-y-auto p-4 text-sm leading-relaxed">
        {messages.map((text, i) => <p key={i} className={'w-fit max-w-[87%] rounded-xl p-3 ' +
          (i % 2 ? 'ml-auto bg-sun text-ink' : 'bg-raised')}>{text}</p>)}
        {busy && <p>Thinking…</p>}
      </div>
      <form className="flex items-center gap-2 p-3" onSubmit={send}>
        <input autoFocus className="field" value={input} aria-label="Ask a question" placeholder="Ask a question…" maxLength={500} onChange={e => setInput(e.target.value)} />
        <button className="circle bg-sun text-ink hover:bg-yellow-200" aria-label="Send" disabled={busy || !input.trim()}><Send size={18} /></button>
      </form>
    </section> : <button onClick={() => setOpen(true)} title="Booking help" aria-label="Open booking help"
      className="flex items-center justify-center gap-2 rounded-full text-sun lg:h-[54px] lg:w-[54px] lg:bg-sun lg:text-ink lg:shadow-[0_5px_20px_#0006] lg:hover:bg-yellow-200">
      <MessageCircle strokeWidth={2.25} className="h-4 w-4 lg:h-6 lg:w-6" /><span className="lg:hidden">Booking help</span>
    </button>}
  </aside>;
}
