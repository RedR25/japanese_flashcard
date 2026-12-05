import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Eye, EyeOff, MessageCircle, X } from 'lucide-react';
import { TIER_NAMES, allowedTags, parseTag, tierOf } from './companion/logic.js';
import { emit, peek, useCompanion } from './companion/store.js';
import { CompanionBust, CompanionFace, Say } from './companion/Companion';

// Floating study helper, for accounts with chat switched on. The browser only talks to /api/chat; the OpenAI key and
// system prompt live on the server. With a lesson open it also sends that card or deck as text (lesson.js); the chip
// above the input switches that off.
const HELLO = 'Hi! Ask me about kana, radicals, readings or example words. For example: “How do I tell シ and ツ apart?”';
const HELLO_LINE = { ja: 'こんにちは！かな、部首、読み方、何でも聞いてね。', zh: '你好！假名、部首、读音，什么都可以问我哦。', en: 'Hi! Ask me anything: kana, radicals, readings.' };
const ERRORS = {
  403: 'Chat isn’t switched on for your account.',
  413: 'This chat got too long. Clear it and ask again.',
  429: 'Too many questions at once. Wait a minute and try again.',
  503: 'The study helper isn’t switched on yet.',
};

// Makoto's replies lead with a [pose] tag (the server's persona); a reply that is only a tag shows as sent.
const strip = (reply) => { const { text } = parseTag(reply, []); return text.trim() ? text : reply; };

const Bubble = ({ mine, children }) => (
  <div className={`w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 leading-relaxed ${mine ? 'ml-auto rounded-br-md bg-fg text-on-fg' : 'rounded-bl-md bg-fg/[0.06]'}`}>
    {children}
  </div>
);

export default function Chat({ lesson }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]); // [{ role: 'user' | 'assistant', content }]
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [share, setShare] = useState(true); // let the helper see the open lesson
  const list = useRef(null);
  const input = useRef(null);
  // Selectors, so a pose change doesn't re-render the chat. makoto: she's shown and is the helper; persona: replies carry her tags.
  const makoto = useCompanion((s) => s.enabled);
  const persona = useCompanion((s) => s.persona);
  const mature = useCompanion((s) => s.mature);
  const tier = useCompanion((s) => tierOf(s.affection));

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [msgs, busy, open]);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);

  const send = async (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    const next = [...msgs, { role: 'user', content: q }];
    setMsgs(next); setText(''); setError(null); setBusy(true);
    emit('chat-sending');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // recent turns are enough context, and keep the request small; Makoto answers in the language picked in Settings
        body: JSON.stringify({ messages: next.slice(-8), screen: share ? lesson?.text : undefined, lang: persona ? peek().lang : undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) throw Object.assign(new Error('chat failed'), { status: res.status });
      // Kept raw, tag and all, so the model keeps seeing (and keeps writing) its own [pose] tags; stripped when shown.
      setMsgs([...next, { role: 'assistant', content: data.reply }]);
      emit('chat-reply', { tag: parseTag(data.reply, allowedTags({ tier, mature })).tag, length: strip(data.reply).length });
    } catch (err) {
      setMsgs(msgs); setText(q); // put the question back so Enter retries it
      setError(ERRORS[err.status] || 'Couldn’t get an answer. Try again.');
      emit('chat-error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {open && (
        <section role="dialog" aria-label={makoto ? 'Chat with Makoto' : 'Study helper'} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          className="fixed bottom-24 right-4 z-40 flex h-[min(34rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-fg/10 bg-pop shadow-2xl sm:right-6">
          {/* With Makoto, her bust stands on the header's bottom border and the text lines up with her shoulders. */}
          <header className={`flex gap-3 border-b border-fg/[0.06] px-5 ${makoto ? 'items-end bg-gradient-to-b from-seal/10 to-transparent pt-3' : 'items-center py-4'}`}>
            {makoto
              ? <CompanionBust className="w-24 shrink-0" />
              : <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-seal to-flame font-ja text-base font-bold text-white">友</span>}
            <div className={`min-w-0 flex-1 ${makoto ? 'pb-3' : ''}`}>
              <h2 className="text-sm font-semibold">{makoto ? 'Makoto' : 'Study helper'}</h2>
              <p className="truncate text-xs text-muted">{makoto ? TIER_NAMES[tier] : 'Japanese & Chinese study help'}</p>
            </div>
            {msgs.length > 0 && (
              <button onClick={() => { setMsgs([]); setError(null); }} className={`rounded-full px-3 py-1 text-xs text-muted transition hover:bg-fg/5 hover:text-ink ${makoto ? 'mb-3' : ''}`}>Clear</button>
            )}
          </header>

          <div ref={list} className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 text-sm [scrollbar-width:thin]">
            <Bubble>{makoto ? <Say line={HELLO_LINE} /> : HELLO}</Bubble>
            {msgs.map((m, i) => <Bubble key={i} mine={m.role === 'user'}>{persona && m.role === 'assistant' ? strip(m.content) : m.content}</Bubble>)}
            {busy && (
              <Bubble>
                <span className="flex h-5 items-center gap-1" aria-label="Thinking">
                  {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: `${i * 0.2}s` }} />)}
                </span>
              </Bubble>
            )}
          </div>

          {error && <p role="alert" className="mx-4 mb-2 rounded-xl bg-seal/10 px-3 py-2 text-xs text-seal">{error}</p>}
          {lesson && (
            <button type="button" onClick={() => setShare((s) => !s)} aria-pressed={share} aria-label={`Let the helper see this lesson: ${lesson.label}`}
              title={share ? 'Click to hide this lesson from the helper' : 'Click to let the helper see this lesson'}
              className={`mx-3 mb-2 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-xs transition ${share ? 'border-jade/30 bg-jade/10 text-jade hover:bg-jade/15' : 'border-fg/10 text-muted hover:text-ink'}`}>
              {share ? <Eye size={13} className="shrink-0" /> : <EyeOff size={13} className="shrink-0" />}
              <span className="truncate">{share ? `Sees ${lesson.label}` : 'Can’t see your lesson'}</span>
            </button>
          )}
          <form onSubmit={send} className="flex items-end gap-2 border-t border-fg/[0.06] p-3">
            <textarea ref={input} value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }}
              placeholder="Ask about a character…" aria-label="Your question"
              className="max-h-32 min-h-[2.75rem] flex-1 resize-none rounded-2xl border border-fg/10 bg-fg/[0.04] px-4 py-2.5 text-sm outline-none transition [field-sizing:content] placeholder:text-muted/70 focus:border-fg/25" />
            <button type="submit" disabled={busy || !text.trim()} aria-label="Send"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-fg text-on-fg transition hover:bg-fg/90 disabled:opacity-40">
              <ArrowUp size={18} />
            </button>
          </form>
          <p className="px-4 pb-3 text-center text-[11px] leading-snug text-muted/60">Don’t share personal info.</p>
        </section>
      )}

      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`${open ? 'Close' : 'Open'} ${makoto ? 'chat with Makoto' : 'study helper'}`}
        className="fixed bottom-5 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-seal to-flame text-white shadow-[0_12px_32px_-8px_rgb(var(--seal)/0.65)] transition hover:scale-105 active:scale-95 sm:right-6">
        {open ? <X size={22} /> : makoto ? <CompanionFace className="h-full w-full rounded-full" /> : <MessageCircle size={22} />}
      </button>
    </>
  );
}
