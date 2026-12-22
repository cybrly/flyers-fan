import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../config.js';
import { STAT_GLOSSARY } from '../data/statGlossary.js';

// A stat label that explains itself: hover, keyboard focus, or tap.
// Rendered in a portal so scrolling tables can't clip it.
const W = 270;
const MARGIN = 8;

export const StatTip = ({ stat, children, className = '' }) => {
  const [rect, setRect] = useState(null); // anchor position; null = closed
  const btn = useRef(null);
  const card = useRef(null);
  const timer = useRef(null);
  const id = useId();
  const open = rect != null;

  const show = () => { clearTimeout(timer.current); setRect(btn.current.getBoundingClientRect()); };
  const hide = () => { clearTimeout(timer.current); setRect(null); };
  const later = (fn, ms) => { clearTimeout(timer.current); timer.current = setTimeout(fn, ms); };

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return undefined;
    const close = () => { clearTimeout(timer.current); setRect(null); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const onDown = (e) => {
      if (!btn.current?.contains(e.target) && !card.current?.contains(e.target)) close();
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const info = STAT_GLOSSARY[stat];
  if (!info) return <>{children}</>;

  // Touch fires enter/leave around a tap, so only a real mouse uses hover.
  const onEnter = (e) => { if (e.pointerType === 'mouse') later(show, 120); };
  const onLeave = (e) => { if (e.pointerType === 'mouse') later(hide, 150); };
  const keepOpen = () => clearTimeout(timer.current);
  const place = () => {
    const left = Math.max(MARGIN, Math.min(window.innerWidth - W - MARGIN, rect.left + rect.width / 2 - W / 2));
    return rect.bottom + 190 > window.innerHeight && rect.top > 190
      ? { left, width: W, bottom: window.innerHeight - rect.top + 6 }
      : { left, width: W, top: rect.bottom + 6 };
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-describedby={open ? id : undefined}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        onFocus={(e) => { if (e.target.matches(':focus-visible')) show(); }}
        onBlur={hide}
        onClick={show}
        className={cx('relative uppercase tracking-[inherit] cursor-help after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[""] underline decoration-dotted decoration-white/25 underline-offset-[3px] hover:text-white/80 focus-visible:text-white/80 transition-colors', className)}
      >
        {children}
      </button>
      {open && createPortal(
        <div
          ref={card}
          id={id}
          role="tooltip"
          onPointerEnter={keepOpen}
          onPointerLeave={onLeave}
          className="fixed z-[200] rounded-lg border border-white/[0.14] bg-[#0C0C0C] px-3 py-2.5 text-left shadow-[0_18px_42px_-12px_rgba(0,0,0,0.85)]"
          style={place()}
        >
          <div className="text-[12px] font-medium text-white">{info.term}</div>
          <p className="mt-1 text-[12px] leading-relaxed text-white/70">{info.desc}</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--team-accent)]">{info.read}</p>
        </div>,
        document.body,
      )}
    </>
  );
};
