import React, { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import MATH_GAME_HTML from './mathGame';
import RAW_QUESTIONS from './questionsData';

// ==========================================================
// חיבור ל-Supabase
// שים לב: תחליף את שני הערכים למטה במה שהעתקת מ-Supabase (Project Settings > API)
// ==========================================================
const supabaseUrl = 'https://bmyzyfhgcvxsaqhdyjte.supabase.co';
const supabaseAnonKey = 'sb_publishable_04P_76Q-_tZqxz0HM_wHMQ_Rp--eIWF';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ==========================================================
// תרגול בסיסי: תיבות פרס על עליית רמה
// בכל תחנה במשחק יש 3 עליות רמה (רמה 2, רמה 3, רמת אלופים), ולכל אחת תיבה שנפתחת פעם אחת.
// ככל שהרמה גבוהה יותר התיבה טובה יותר. כאן אפשר לשנות את הסכומים (מינימום ומקסימום) ואת השמות.
// ==========================================================
const BASICS_CHEST_TIERS = [
  { name: 'תיבת ארד', medal: '🥉', min: 40, max: 70, glow: 'rgba(205,127,50,0.55)', text: 'text-amber-300' },
  { name: 'תיבת כסף', medal: '🥈', min: 90, max: 150, glow: 'rgba(203,213,225,0.5)', text: 'text-slate-200' },
  { name: 'תיבת זהב', medal: '🥇', min: 220, max: 350, glow: 'rgba(250,204,21,0.6)', text: 'text-yellow-300' },
];
const BASICS_TOPIC_NAMES: Record<string, string> = {
  addsub: 'חיבור וחיסור',
  mul: 'כפל במאונך',
  div: 'חילוק ארוך',
  word: 'בעיות מילוליות',
  fdiv: 'השבר כמנת חילוק',
  fmul: 'כפל שברים',
};
const BASICS_LEVEL_LABELS = ['רמה 2', 'רמה 3', 'רמת אלופים'];
const BASICS_ID_RE = /^(addsub|mul|div|word|fdiv|fmul):[1-3]$/;
type BasicsChest = { id: string; topic: string; tier: number; amount: number };
// תיבת מתנה מהמורה: איכות התיבה לפי כמות המטבעות (עד 99 ארד, 100 עד 299 כסף, 300 ומעלה זהב)
const giftChestTier = (amount: number): number => (amount >= 300 ? 2 : amount >= 100 ? 1 : 0);
// ==========================================================
// תיבת אוצר (SVG): ארד / כסף / זהב / יהלום, עם אנימציית נדנוד, פתיחת מכסה, קרני אור ומטבעות מתעופפים
// ==========================================================
type ChestTier = 'bronze' | 'silver' | 'gold' | 'diamond' | 'special';
const CHEST_PALETTES: Record<ChestTier, { light: string; mid: string; dark: string; trim1: string; trim2: string; glow: string }> = {
  bronze: { light: '#e9a46a', mid: '#b8682f', dark: '#5e2e0e', trim1: '#f1c27d', trim2: '#a8742f', glow: '#f59e0b' },
  silver: { light: '#eef2f8', mid: '#9aa6b8', dark: '#4a5568', trim1: '#ffffff', trim2: '#aab4c4', glow: '#bae6fd' },
  gold: { light: '#ffe07a', mid: '#f2b01e', dark: '#8a5600', trim1: '#fff3b0', trim2: '#d99a0b', glow: '#fde047' },
  diamond: { light: '#b6f6ff', mid: '#22d3ee', dark: '#0b5f78', trim1: '#ecfeff', trim2: '#67e8f9', glow: '#22d3ee' },
  special: { light: '#f5d0fe', mid: '#a855f7', dark: '#3b0764', trim1: '#fff3b0', trim2: '#f59e0b', glow: '#e879f9' },
};
const BOT_CHEST_TIER = { easy: 'bronze', medium: 'gold', hard: 'diamond' } as const;
const TC_CSS = `
  .tc-wrap { display: inline-block; position: relative; }
  .tc-closed svg { animation: tcBob 2.4s ease-in-out infinite; }
  .tc-shaking svg { animation: tcShake 0.45s ease-in-out infinite; }
  .tc-aura { opacity: 0.3; }
  .tc-open .tc-aura { opacity: 1; animation: tcPulse 1.6s ease-in-out infinite; }
  .tc-lid { transform-origin: 100px 96px; transition: transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1); }
  .tc-open .tc-lid { transform: translate(0, -34px) rotate(-14deg); }
  .tc-rays { transform-origin: 100px 95px; animation: tcSpin 9s linear infinite; opacity: 0.32; }
  .tc-coin { transform-box: fill-box; transform-origin: center; opacity: 0; animation: tcCoin 1.1s ease-out forwards; }
  .tc-star { transform-box: fill-box; transform-origin: center; animation: tcTwinkle 1.2s ease-in-out infinite; }
  @keyframes tcBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
  @keyframes tcShake { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-6deg) translateY(-2px); } 75% { transform: rotate(6deg) translateY(-2px); } }
  @keyframes tcPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }
  @keyframes tcSpin { to { transform: rotate(360deg); } }
  @keyframes tcCoin { 0% { transform: translate(0,0) scale(0.4); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) scale(1); opacity: 0; } }
  @keyframes tcTwinkle { 0%,100% { transform: scale(0.4); opacity: 0.3; } 50% { transform: scale(1.1); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .tc-wrap svg, .tc-aura, .tc-rays, .tc-star { animation: none !important; } .tc-coin { display: none; } .tc-lid { transition: none; } }
`;
function TreasureChest({ tier = 'gold', state = 'closed', size = 160 }: { tier?: ChestTier; state?: 'closed' | 'shaking' | 'open'; size?: number }) {
  const p = CHEST_PALETTES[tier];
  const g = `tc-${tier}`;
  const open = state === 'open';
  const coins: [number, number][] = [[-75, -75], [-45, -105], [-12, -120], [22, -110], [52, -92], [80, -64], [0, -80]];
  const stars: [number, number, number][] = [[28, 40, 0], [172, 34, 0.3], [60, 8, 0.6], [140, 6, 0.9]];
  return (
    <div className={`tc-wrap tc-${state}`} style={{ width: size, height: size * 0.9 }} aria-hidden="true">
      <style>{TC_CSS}</style>
      <svg viewBox="0 0 200 180" width="100%" height="100%" style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id={`${g}-body`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.light} /><stop offset="0.5" stopColor={p.mid} /><stop offset="1" stopColor={p.dark} /></linearGradient>
          <linearGradient id={`${g}-trim`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={p.trim1} /><stop offset="1" stopColor={p.trim2} /></linearGradient>
          <radialGradient id={`${g}-glow`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={p.glow} stopOpacity="0.9" /><stop offset="1" stopColor={p.glow} stopOpacity="0" /></radialGradient>
          <clipPath id={`${g}-lidclip`}><path d="M26 98 Q26 40 100 40 Q174 40 174 98 Z" /></clipPath>
        </defs>
        <ellipse cx="100" cy="100" rx="98" ry="84" fill={`url(#${g}-glow)`} className="tc-aura" />
        {open && (
          <g className="tc-rays" fill={p.glow}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <polygon key={a} points="100,95 91,-30 109,-30" transform={`rotate(${a} 100 95)`} />
            ))}
          </g>
        )}
        <ellipse cx="100" cy="166" rx="72" ry="9" fill="#000" opacity="0.35" />
        <rect x="30" y="92" width="140" height="70" rx="9" fill={`url(#${g}-body)`} stroke={p.dark} strokeWidth="3" />
        <path d="M78 96V158M122 96V158" stroke={p.dark} strokeOpacity="0.35" strokeWidth="2" />
        <rect x="48" y="92" width="14" height="70" fill={`url(#${g}-trim)`} stroke={p.dark} strokeWidth="2" />
        <rect x="138" y="92" width="14" height="70" fill={`url(#${g}-trim)`} stroke={p.dark} strokeWidth="2" />
        <rect x="34" y="150" width="132" height="8" rx="3" fill={`url(#${g}-trim)`} opacity="0.9" />
        {open && (
          <g>
            <ellipse cx="100" cy="95" rx="64" ry="12" fill="#fff6c2" />
            <g fill="#fcd34d" stroke="#b45309" strokeWidth="1.5">
              <ellipse cx="76" cy="91" rx="13" ry="6" /><ellipse cx="101" cy="87" rx="14" ry="6.5" /><ellipse cx="126" cy="92" rx="12" ry="5.5" />
            </g>
          </g>
        )}
        <g className="tc-lid">
          <path d="M26 98 Q26 40 100 40 Q174 40 174 98 Z" fill={`url(#${g}-body)`} stroke={p.dark} strokeWidth="3" />
          <g clipPath={`url(#${g}-lidclip)`}>
            <rect x="48" y="38" width="14" height="62" fill={`url(#${g}-trim)`} stroke={p.dark} strokeWidth="2" />
            <rect x="138" y="38" width="14" height="62" fill={`url(#${g}-trim)`} stroke={p.dark} strokeWidth="2" />
          </g>
          <path d="M70 62 Q82 50 112 48" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" fill="none" />
          <rect x="86" y="88" width="28" height="24" rx="5" fill={`url(#${g}-trim)`} stroke={p.dark} strokeWidth="2.5" />
          <circle cx="100" cy="98" r="4" fill={p.dark} /><rect x="98" y="100" width="4" height="8" rx="1.5" fill={p.dark} />
        </g>
        {open && coins.map(([dx, dy], i) => (
          <g key={i} className="tc-coin" style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px`, animationDelay: `${i * 0.07}s` } as React.CSSProperties}>
            <ellipse cx="100" cy="90" rx="8" ry="8" fill="#fde047" stroke="#b45309" strokeWidth="2" />
            <ellipse cx="100" cy="90" rx="4.5" ry="4.5" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
          </g>
        ))}
        {open && stars.map(([x, y, d], i) => (
          <path key={i} className="tc-star" d={`M${x} ${y - 9} L${x + 2.6} ${y - 2.6} L${x + 9} ${y} L${x + 2.6} ${y + 2.6} L${x} ${y + 9} L${x - 2.6} ${y + 2.6} L${x - 9} ${y} L${x - 2.6} ${y - 2.6} Z`} fill="#fff" style={{ animationDelay: `${d}s` }} />
        ))}
      </svg>
    </div>
  );
}
// ==========================================
// בונוס רצף: כל 7 ימי רצף - מסך אזהרה מהבהב + כפתור אדום ל-30 שניות. כל לחיצה = 2 מטבעות
// ==========================================
const STREAK_BONUS_EVERY = 7;          // כל כמה ימי רצף מתקבל הבונוס
const STREAK_RUSH_SECONDS = 30;        // משך המשחק
const STREAK_RUSH_COINS_PER_CLICK = 2; // מטבעות לכל לחיצה
const STREAK_RUSH_MIN_GAP_MS = 40;     // מרווח מינימלי בין לחיצות (חוסם לחיצון אוטומטי)

function StreakRushModal({ streakDays, onStart, onFinish, onClose, onSnooze }: {
  streakDays: number;
  onStart: () => void;
  onFinish: (clicks: number) => void;
  onClose: () => void;
  onSnooze: () => void;
}) {
  const [phase, setPhase] = useState<'warning' | 'countdown' | 'play' | 'result'>('warning');
  const [count, setCount] = useState(0);
  const [left, setLeft] = useState(STREAK_RUSH_SECONDS);
  const [cd, setCd] = useState(3);
  const [pops, setPops] = useState<{ id: number; x: number }[]>([]);
  const countRef = useRef(0);
  const lastClickRef = useRef(0);
  const popIdRef = useRef(0);
  const finishedRef = useRef(false);

  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase('result');
    onFinish(countRef.current);
  };

  // ספירה לאחור 3-2-1
  useEffect(() => {
    if (phase !== 'countdown') return;
    const t = setInterval(() => {
      setCd((c) => {
        if (c <= 1) { clearInterval(t); setPhase('play'); return 0; }
        return c - 1;
      });
    }, 800);
    return () => clearInterval(t);
  }, [phase]);

  // טיימר המשחק
  useEffect(() => {
    if (phase !== 'play') return;
    const deadline = Date.now() + STREAK_RUSH_SECONDS * 1000;
    const t = setInterval(() => {
      const remain = Math.max(0, deadline - Date.now());
      setLeft(remain / 1000);
      if (remain <= 0) { clearInterval(t); finish(); }
    }, 100);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const press = (trusted: boolean) => {
    if (phase !== 'play' || !trusted || finishedRef.current) return;
    const now = performance.now();
    if (now - lastClickRef.current < STREAK_RUSH_MIN_GAP_MS) return;
    lastClickRef.current = now;
    countRef.current += 1;
    setCount(countRef.current);
    const id = ++popIdRef.current;
    setPops((arr) => [...arr.slice(-8), { id, x: Math.round((Math.random() - 0.5) * 120) }]);
    setTimeout(() => setPops((arr) => arr.filter((q) => q.id !== id)), 700);
  };

  const total = count * STREAK_RUSH_COINS_PER_CLICK;
  const pct = Math.max(0, Math.min(100, (left / STREAK_RUSH_SECONDS) * 100));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 overflow-hidden" dir="rtl" role="dialog" aria-modal="true" aria-label="בונוס רצף">
      <style>{`
        @keyframes srFlash { 0%,100% { opacity: 0.25; } 50% { opacity: 0.85; } }
        @keyframes srBlink { 0%,49% { opacity: 1; } 50%,100% { opacity: 0.25; } }
        @keyframes srPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.05); } }
        @keyframes srPop { 0% { transform: translate(var(--x), 0) scale(0.6); opacity: 1; } 100% { transform: translate(var(--x), -120px) scale(1.2); opacity: 0; } }
        @keyframes srIn { 0% { transform: scale(0.5); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        .sr-flash { animation: srFlash 0.7s ease-in-out infinite; }
        .sr-blink { animation: srBlink 0.9s steps(1) infinite; }
        .sr-pulse { animation: srPulse 1s ease-in-out infinite; }
        .sr-pop { animation: srPop 0.7s ease-out forwards; }
        .sr-in { animation: srIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
        .sr-stripes { background: repeating-linear-gradient(-45deg, #facc15 0 16px, #111 16px 32px); }
        .sr-btn { background: radial-gradient(circle at 35% 30%, #ff7a7a 0%, #ef2b2b 45%, #a30f0f 100%); box-shadow: 0 10px 0 #6e0909, 0 0 60px rgba(239,43,43,0.75), inset 0 -8px 18px rgba(0,0,0,0.35); transition: transform 0.04s, box-shadow 0.04s; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
        .sr-btn:active { transform: translateY(8px); box-shadow: 0 2px 0 #6e0909, 0 0 80px rgba(239,43,43,0.9), inset 0 -8px 18px rgba(0,0,0,0.35); }
        @media (prefers-reduced-motion: reduce) { .sr-flash, .sr-blink, .sr-pulse { animation: none; } }
      `}</style>

      <div className="absolute inset-0 bg-black/90" />
      <div className="sr-flash absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at center, rgba(239,43,43,0) 30%, rgba(239,43,43,0.75) 100%)' }} />
      <div className="sr-stripes absolute top-0 inset-x-0 h-4 opacity-90" />
      <div className="sr-stripes absolute bottom-0 inset-x-0 h-4 opacity-90" />

      <div className="relative z-10 w-full max-w-md text-center text-white">
        {phase === 'warning' && (
          <div className="sr-in">
            <div className="sr-blink text-6xl mb-2">⚠️</div>
            <h2 className="sr-blink text-4xl font-black text-red-400 tracking-wide mb-2" style={{ textShadow: '0 0 24px rgba(239,43,43,0.9)' }}>אזהרה!</h2>
            <p className="text-xl font-black mb-1">זוהתה פעילות חריגה ברצף שלך</p>
            <p className="text-slate-300 mb-6">הגעת ל-<span className="text-amber-300 font-black">{streakDays} ימים</span> ברצף. המד המסתורי התמלא!</p>
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 mb-6">
              <p className="font-black text-lg mb-1">יש לך {STREAK_RUSH_SECONDS} שניות ללחוץ על הכפתור האדום</p>
              <p className="text-slate-300 text-sm">כל לחיצה שווה {STREAK_RUSH_COINS_PER_CLICK} מטבעות <CoinIcon size={16} /></p>
            </div>
            <button
              onClick={() => { onStart(); setPhase('countdown'); }}
              className="w-full py-4 rounded-2xl font-black text-lg text-white cursor-pointer sr-pulse"
              style={{ background: 'linear-gradient(90deg,#ef2b2b,#f97316)', boxShadow: '0 0 30px rgba(239,43,43,0.6)' }}
            >
              אני מוכן! 🔴
            </button>
            <button onClick={onSnooze} className="mt-3 text-slate-400 text-sm underline cursor-pointer">לא עכשיו</button>
          </div>
        )}

        {phase === 'countdown' && (
          <div>
            <p className="text-slate-300 mb-2">התכונן...</p>
            <div key={cd} className="sr-in text-9xl font-black text-red-400" style={{ textShadow: '0 0 40px rgba(239,43,43,0.9)' }}>{cd > 0 ? cd : 'לחץ!'}</div>
          </div>
        )}

        {phase === 'play' && (
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="text-3xl font-black text-amber-300"><CoinIcon size={28} /> {count * STREAK_RUSH_COINS_PER_CLICK}</div>
              <div className="text-3xl font-black tabular-nums" style={{ color: left <= 5 ? '#f87171' : '#fff' }}>{left.toFixed(1)}</div>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden mb-8">
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'linear-gradient(90deg,#ef2b2b,#facc15)', transition: 'width 0.1s linear' }} />
            </div>
            <div className="relative flex justify-center items-center h-72">
              {pops.map((q) => (
                <span key={q.id} dir="ltr" className="sr-pop absolute font-black text-3xl text-amber-300 pointer-events-none" style={{ ['--x' as any]: `${q.x}px`, top: '20%', textShadow: '0 0 12px rgba(250,204,21,0.9)' }}>+{STREAK_RUSH_COINS_PER_CLICK}</span>
              ))}
              <button
                className="sr-btn w-60 h-60 rounded-full cursor-pointer border-0 outline-none flex items-center justify-center"
                aria-label="לחץ כמה שיותר"
                onPointerDown={(e) => { e.preventDefault(); press(e.isTrusted); }}
                onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(e.isTrusted); } }}
              >
                <span className="text-white font-black text-3xl" style={{ textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>לחץ!</span>
              </button>
            </div>
            <p className="text-slate-300 mt-6 font-bold">{count} לחיצות</p>
          </div>
        )}

        {phase === 'result' && (
          <div className="sr-in">
            <div className="text-6xl mb-2">🏆</div>
            <h2 className="text-3xl font-black mb-1" style={{ color: '#fff' }}>הזמן נגמר!</h2>
            <p className="text-slate-300 mb-4">לחצת {count} פעמים</p>
            <div dir="ltr" className="text-6xl font-black text-amber-300 mb-6" style={{ textShadow: '0 0 30px rgba(250,204,21,0.7)' }}>+{total} <CoinIcon size={48} /></div>
            <button
              onClick={onClose}
              className="w-full py-4 rounded-2xl font-black text-lg cursor-pointer text-slate-900"
              style={{ background: 'linear-gradient(90deg,#fde68a,#f59e0b)' }}
            >
              מעולה! 🚀
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// המורה המצויר: דמות מתולתלת עם משקפיים שמופיעה לפעמים במסך הבית, מדברת אל התלמיד ולפעמים מביאה תיבה
// ==========================================
const MENTOR_GIFT_CHANCE = 0.33;      // הסיכוי שבכל כניסה לאתר הדמות תביא מתנה. אחרי שמתנה נפתחה, אין עוד באותו יום
const DAILY_CHEST_WEIGHTS: Partial<Record<ChestTier, number>> = { bronze: 55, silver: 28, gold: 14 }; // תיבה יומית: אותם יחסים כמו תיבה רגילה, בלי יהלום
const MENTOR_QUEST_AFTER_MS = 10 * 60 * 1000; // הרובוט מציע משימה אחרי 10 דקות פעילות באתר (רק כשהלשונית גלויה)
const MENTOR_QUEST_MIN_MISTAKES = 5;          // המשימה מוצעת רק אם יש לפחות כל כך טעויות שמורות בכיתה הנוכחית
const MENTOR_QUEST_TARGET = 3;                // כמה טעויות צריך לתקן נכון כדי לזכות בתיבה
const MENTOR_QUEST_EASY_TARGET = 2;           // המשימה הקלה שמוצעת בכניסה לאתר
const MENTOR_QUEST_ENTRY_CHANCE = 0.2;        // סיכוי שבכניסה (בלי מתנה) הרובוט יציע משימה קלה
const MENTOR_QUEST_RETURN_DAYS = 2;           // היעדרות של כמה ימים לפחות מזכה בהצעה כשחוזרים
const MENTOR_EVENING_HOUR = 20;               // משעה זו (שעון מקומי) ההצעה של 'לפני שמסיימים'
const MENTOR_QUEST_CHEST_WEIGHTS: Partial<Record<ChestTier, number>> = { bronze: 35, silver: 38, gold: 22, diamond: 5 }; // יותר כסף וזהב מתיבה רגילה, בלי להגזים
type MentorQuest = { date: string; target: number; fixed: number; status: 'offered' | 'active' | 'done' | 'claimed' };
const MENTOR_VISIT_CHANCE = 0.85;     // הסיכוי שהדמות תבקר ביום בלי מתנה. ביום עם מתנה היא תמיד מגיעה, ובסך הכל מופיעה בכ-90% מהכניסות

function MentorCharacter({ width = 120, pose = 'wave' }: { width?: number; pose?: 'wave' | 'present' }) {
  const uid = React.useId().replace(/:/g, '');
  const metal = '#94a3b8', metalDark = '#64748b', cyan = '#22d3ee';
  return (
    <svg viewBox="0 0 200 232" width={width} height={(width * 232) / 200} aria-hidden="true" className="mentor-svg" style={{ overflow: 'visible', WebkitMaskImage: 'linear-gradient(to bottom, #000 82%, transparent 100%)', maskImage: 'linear-gradient(to bottom, #000 82%, transparent 100%)' }}>
      <defs>
        <linearGradient id={`${uid}-m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1f5f9" /><stop offset="1" stopColor="#94a3b8" /></linearGradient>
        <radialGradient id={`${uid}-g`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={cyan} stopOpacity="0.9" /><stop offset="1" stopColor={cyan} stopOpacity="0" /></radialGradient>
      </defs>
      <g className="mentor-bob">
        {/* גוף */}
        <rect x="62" y="150" width="76" height="90" rx="22" fill={`url(#${uid}-m)`} />
        <rect x="82" y="168" width="36" height="26" rx="8" fill="#0b1220" />
        <text x="100" y="188" textAnchor="middle" fontSize="22" fontWeight="900" fill={cyan} fontFamily="Georgia, serif">π</text>
        {/* זרוע ימין (בתמונה) רפויה */}
        <g transform="rotate(18 144 162)">
          <rect x="136" y="158" width="16" height="50" rx="8" fill={metal} />
          <circle cx="144" cy="210" r="10" fill="#cbd5e1" />
        </g>
        {/* זרוע שמאל: מנופפת או מציגה */}
        <g className={pose === 'wave' ? 'mentor-arm' : 'mentor-arm-present'}>
          <g transform={`rotate(${pose === 'wave' ? 150 : 104} 56 162)`}>
            <rect x="48" y="158" width="16" height="50" rx="8" fill={metal} />
            <circle cx="56" cy="210" r="10" fill="#cbd5e1" />
          </g>
        </g>
        {/* אנטנה */}
        <rect x="94" y="30" width="12" height="26" rx="4" fill={metalDark} />
        <circle className="mentor-glow" cx="100" cy="26" r="16" fill={`url(#${uid}-g)`} />
        <circle cx="100" cy="26" r="7" fill={cyan} />
        {/* ראש */}
        <rect x="44" y="52" width="112" height="98" rx="30" fill={`url(#${uid}-m)`} />
        <circle cx="40" cy="102" r="9" fill={metalDark} /><circle cx="160" cy="102" r="9" fill={metalDark} />
        <rect x="58" y="68" width="84" height="66" rx="20" fill="#0b1220" />
        <g className="mentor-eyes">
          <rect x="72" y="86" width="20" height="24" rx="8" fill={cyan} /><rect x="108" y="86" width="20" height="24" rx="8" fill={cyan} />
          <rect x="77" y="90" width="6" height="8" rx="3" fill="#fff" opacity="0.8" /><rect x="113" y="90" width="6" height="8" rx="3" fill="#fff" opacity="0.8" />
        </g>
        <path d="M84 120 Q100 130 116 120" stroke={cyan} strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

// ==========================================================
// סיור היכרות עם הרובוט: הדגשה על המסך ומעבר בין הדפים. פעם אחת לחשבון (500 מטבעות בסוף), ואפשר לחזור עליו מדף החשבון בלי מטבעות
// ==========================================================
const TOUR_REWARD_COINS = 500;
type TourView = 'home' | 'games' | 'exam_landing' | 'progress' | 'account';
type TourStep = { id: string; view: TourView; target?: string; title: string; text: string; gradeSixOnly?: boolean; interactive?: boolean; demo?: boolean; compact?: boolean; allowTall?: boolean };
const TOUR_STEPS: TourStep[] = [
  { id: 'welcome', view: 'home', title: 'היי, אני הרובוט!', text: 'אני כאן כדי להראות לך איך האתר עובד. זה ייקח דקה, ובסוף מחכה לך הפתעה.' },
  { id: 'practice', view: 'home', target: 'selectors', title: 'התרגול', text: 'כאן מתחילים: בוחרים כיתה ונושא ופותרים תרגילים. כל תשובה נכונה נותנת מטבעות, וכל 10 תרגילים חדשים נכונים נותנים תיבה.' },
  { id: 'demo-hint', view: 'home', target: 'demo-ai', demo: true, interactive: true, title: 'שאלה לדוגמה', text: 'בוא נפתור שאלה אחת. נסה לפתור אותה בעצמך! ואם נתקעת, לחץ על "🤖 עזרת AI" המהבהב ותקבל רמז. הוא לא נותן את התשובה, רק מכוון אותך.' },
  { id: 'demo-answer', view: 'home', target: 'demo-options', demo: true, interactive: true, title: 'בוחרים תשובה', text: 'עכשיו נסה לפתור: בחר את התשובה שנראית לך נכונה. אפשר גם לטעות, זה בסדר גמור, זו רק דוגמה.' },
  { id: 'demo-explain', view: 'home', target: 'demo-explain', demo: true, interactive: true, title: 'הפתרון וההסבר', text: 'אחרי כל תשובה מופיע הפתרון המלא. ואם עדיין לא ברור, לחץ על "לא הבנתי, תסביר לי יותר" המהבהב וה-AI יסביר לך לפי התשובה שלך.' },
  { id: 'coins', view: 'home', target: 'topbar-pill', title: 'רצף ומטבעות', text: 'כאן רואים את הרצף שלך (🔥) ואת המטבעות. הרצף גדל כשמתרגלים כל יום. ובכל יום מחכה לך גם תיבה יומית, ליד הרצף.' },
  { id: 'tasks-click', view: 'home', target: 'tasks-btn', interactive: true, title: 'משימות יומיות', text: 'עכשיו נראה את המשימות היומיות. לחץ על הגביע 🏆 למעלה.' },
  { id: 'tasks-info', view: 'home', target: 'tasks-panel', compact: true, allowTall: true, title: 'המשימות היומיות', text: 'כאן יש שלוש משימות חדשות בכל יום. מי שמשלים את שלושתן מקבל תיבת פרס!' },
  { id: 'logo-click', view: 'home', target: 'logo-btn', interactive: true, title: 'כוחות ומובילים', text: 'ועוד משהו חשוב: לחץ על הלוגו של אלפא, למעלה בצד ימין.' },
  { id: 'powers-info', view: 'home', target: 'powers', compact: true, allowTall: true, title: 'כוחות מיוחדים', text: 'כאן הכוחות המיוחדים: שחזור רצף אם הוא נשבר (שלוש פעמים בחודש), ושני כוחות שזמינים פעם בשבוע: חמש דקות נוספות במבחן והכפלת מטבעות במבחן הבא.' },
  { id: 'leaderboard-info', view: 'home', target: 'leaderboard', compact: true, allowTall: true, title: 'טבלת המובילים', text: 'וכאן טבלת המובילים: תחרות על מי צבר הכי הרבה מטבעות. רואים כמה זמן נשאר, ומי שבמקום הראשון בסיום מקבל פרס!' },
  { id: 'nav-games', view: 'home', target: 'nav-games', interactive: true, title: 'עוברים למשחקים', text: 'עכשיו נכיר את המשחקים. לחץ על "משחקים" בתפריט שלמטה.' },
  { id: 'games', view: 'games', target: 'games-main', allowTall: true, title: 'המשחקים', text: 'סבב מהירות, הישרדות, מספר היעד, נכון או לא נכון, מצא את הטעות, קו המספרים וקרב נגד הבוט. הרמות עולות בהדרגה, תוצאה טובה מזכה בתיבה, ומשחקים נותנים גם מטבעות (עד תקרה יומית). נסה לשבור שיאים!' },
  { id: 'basics', view: 'games', target: 'basics', title: 'מסע תרגול בסיסי', text: 'כאן מסע של תחנות שמחזק את היסודות, ועם תיבות מתנה בדרך. תמשיך מהתחנה שבה עצרת.' },
  { id: 'nav-exam', view: 'games', target: 'nav-exam_landing', interactive: true, title: 'עוברים למבחנים', text: 'עכשיו בוא נראה את המבחנים. לחץ על "מבחנים" בתפריט שלמטה.' },
  { id: 'exam', view: 'exam_landing', target: 'exam-intro', title: 'המבחנים', text: 'כאן נבחנים בזמן. בוחרים רמה ונושאים, ועל ציון טוב אפשר לקבל מטבעות ותיבה.' },
  { id: 'nav-progress', view: 'exam_landing', target: 'nav-progress', interactive: true, title: 'עוברים להתקדמות', text: 'עכשיו לחץ על "התקדמות" בתפריט שלמטה.' },
  { id: 'progress', view: 'progress', target: 'progress-main', title: 'ההתקדמות', text: 'כאן רואים אחוזי הצלחה לפי נושא, מה כדאי לחזק, ואת רשימת הטעויות שלך. תיקון טעויות יכול להיות שווה תיבה.' },
  { id: 'nav-account', view: 'progress', target: 'nav-account', interactive: true, title: 'עוברים לחשבון', text: 'והתחנה האחרונה: לחץ על "חשבון" בתפריט שלמטה.' },
  { id: 'account', view: 'account', target: 'account-main', title: 'החשבון', text: 'הפרטים שלך, הכיתה והמטבעות. את הסיור הזה אפשר לראות שוב מכאן, בלי הפרס.' },
  { id: 'collection', view: 'account', target: 'collection', title: 'האוסף', text: 'בתוך התיבות מסתתרים סמלים של פעולות החשבון. ככל שהפעולה קודמת יותר בסדר פעולות החשבון, כך היא נדירה יותר. מי שמשלים את כל האוסף מקבל פרס ענק!' },
  { id: 'secret', view: 'account', target: 'streak-gauge', title: 'המד המסתורי', text: 'המד הסודי הזה סופר את הרצף שלך, אבל המספר נשאר חידה. מה יקרה כשהוא יגיע לשיא? תתרגל כל יום ותגלה... ואחרי שהוא מתמלא הוא מתאפס ומתחיל להתמלא שוב, אז ההפתעה חוזרת שוב ושוב.' },
  { id: 'robot', view: 'home', title: 'ואני?', text: 'אני מופיע מדי פעם עם מתנות ומשימות, כמו "תקן כמה טעויות וקבל תיבה". שים לב אליי!' },
];

// ==========================================================
// צלילים ומוזיקת רקע לסיור: מסונתזים בדפדפן (Web Audio), בלי קבצי שמע. אפשר לכבות בכפתור 🔊 (הבחירה נשמרת)
// ==========================================================
// רטט בטלפון (עובד באנדרואיד; באייפון הדפדפן לא תומך ולכן פשוט לא קורה כלום). מתג נפרד מהצלילים
const HAPTIC_KEY = 'alpha_haptics';
const Haptics = (() => {
  let on = (() => { try { return localStorage.getItem(HAPTIC_KEY) !== '0'; } catch { return true; } })();
  const supported = () => typeof navigator !== 'undefined' && typeof (navigator as any).vibrate === 'function';
  return {
    supported,
    isOn: () => on,
    setOn: (v: boolean) => { on = v; try { localStorage.setItem(HAPTIC_KEY, v ? '1' : '0'); } catch { /* ignore */ } },
    buzz: (pattern: number | number[]) => { try { if (on && supported()) (navigator as any).vibrate(pattern); } catch { /* ignore */ } },
  };
})();

const TOUR_SOUND_KEY = 'alpha_tour_sound';
const TourAudio = (() => {
  type Fx = () => void;
  type Out = AudioNode;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = (() => { try { return localStorage.getItem(TOUR_SOUND_KEY) === '0'; } catch { return false; } })();
  let pending = false;
  let musicWanted = false;
  let musicTimer: number | null = null;
  let musicGain: GainNode | null = null;
  let musicStep = 0;
  let musicKind: 'tour' | 'battle' = 'tour';
  let musicLevel = 0; // עוצמת המתח בקרב (0-4): הקצב מתגבר ככל שהבוט קרוב יותר לתבוסה
  const BATTLE_CHORDS = [[220, 261.63, 329.63, 440], [174.61, 220, 261.63, 349.23], [261.63, 329.63, 392, 523.25], [164.81, 207.65, 246.94, 329.63]];
  let nextNoteTime = 0;
  const EIGHTH = 0.36;
  const CHORDS = [[261.63, 329.63, 392, 523.25], [220, 261.63, 329.63, 440], [174.61, 220, 261.63, 349.23], [196, 246.94, 293.66, 392]];
  const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];

  // נקרא מתוך לחיצה של התלמיד (הדפדפן דורש זאת כדי לאפשר שמע)
  const unlock = () => {
    if (typeof window === 'undefined') return;
    try {
      if (!ctx) {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AC) return;
        ctx = new AC() as AudioContext;
        master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') void ctx.resume();
    } catch { /* ignore */ }
  };
  const note = (c: AudioContext, out: Out, freq: number, t: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  let lastClick = 0;
  let lastSfx = 0; // מתי התנגן לאחרונה צליל שאינו קליק (כדי שהקליק לא יכסה עליו)
  const play = (fn: (c: AudioContext, t: number, out: Out) => void, quiet = false) => {
    try {
      if (muted || !ctx || !master) return;
      if (!quiet) lastSfx = Date.now();
      if (ctx.state === 'running') { fn(ctx, ctx.currentTime + 0.01, master); return; }
      if (pending) return;
      pending = true;
      ctx.resume().then(() => { pending = false; if (!muted && ctx && master && ctx.state === 'running') fn(ctx, ctx.currentTime + 0.01, master); }).catch(() => { pending = false; });
    } catch { /* ignore */ }
  };
  const musicTick = () => {
    try {
      if (!ctx || !master || muted || ctx.state !== 'running') return;
      if (!musicGain) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2200;
        musicGain = ctx.createGain();
        musicGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        musicGain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2);
        musicGain.connect(lp);
        lp.connect(master);
      }
      if (nextNoteTime < ctx.currentTime) nextNoteTime = ctx.currentTime + 0.05;
      while (nextNoteTime < ctx.currentTime + 0.5) {
        if (musicKind === 'battle') {
          // מוזיקת קרב: דופק בס מתמשך, ארפג'יו מינורי מהיר, ומעט נצנוץ גבוה כשהמתח עולה
          const chord = BATTLE_CHORDS[Math.floor(musicStep / 8) % BATTLE_CHORDS.length];
          const pos = musicStep % 8;
          const step = Math.max(0.15, 0.22 - musicLevel * 0.015);
          if (pos % 2 === 0) note(ctx, musicGain, chord[0] / 2, nextNoteTime, step * 1.6, 'triangle', 0.16);
          note(ctx, musicGain, chord[PATTERN[pos]] * (pos % 4 === 3 ? 2 : 1), nextNoteTime, step * 0.9, 'square', 0.03 + musicLevel * 0.006);
          if (musicLevel >= 2 && pos % 2 === 1) note(ctx, musicGain, chord[3] * 2, nextNoteTime + step / 2, step * 0.5, 'triangle', 0.03);
          nextNoteTime += step;
          musicStep++;
          continue;
        }
        const chord = CHORDS[Math.floor(musicStep / 8) % CHORDS.length];
        const pos = musicStep % 8;
        if (pos === 0) note(ctx, musicGain, chord[0] / 2, nextNoteTime, EIGHTH * 6, 'sine', 0.09);
        note(ctx, musicGain, chord[PATTERN[pos]], nextNoteTime, EIGHTH * 1.8, 'triangle', 0.07);
        nextNoteTime += EIGHTH;
        musicStep++;
      }
    } catch { /* ignore */ }
  };
  const runMusic = () => { if (musicTimer === null && musicWanted && !muted) musicTimer = window.setInterval(musicTick, 120); };
  const haltMusic = () => {
    if (musicTimer !== null) { window.clearInterval(musicTimer); musicTimer = null; }
    const g = musicGain;
    musicGain = null;
    if (g && ctx) {
      try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), ctx.currentTime); g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.8); } catch { /* ignore */ }
      window.setTimeout(() => { try { g.disconnect(); } catch { /* ignore */ } }, 1000);
    }
  };
  const api = {
    unlock,
    isMuted: () => muted,
    setMuted: (m: boolean) => {
      muted = m;
      try { localStorage.setItem(TOUR_SOUND_KEY, m ? '0' : '1'); } catch { /* ignore */ }
      if (m) haltMusic(); else runMusic();
      try { window.dispatchEvent(new Event('alpha-sound-change')); } catch { /* ignore */ }
    },
    startMusic: (kind: 'tour' | 'battle' = 'tour') => {
      if (musicKind !== kind) { musicKind = kind; musicStep = 0; nextNoteTime = 0; }
      musicWanted = true; runMusic();
    },
    setMusicLevel: (n: number) => { musicLevel = Math.max(0, Math.min(4, n)); },
    stopMusic: () => { musicWanted = false; haltMusic(); musicKind = 'tour'; musicStep = 0; nextNoteTime = 0; },
    blip: () => play((c, t, o) => { note(c, o, 660, t, 0.07, 'square', 0.025); note(c, o, 990, t + 0.08, 0.09, 'square', 0.025); }), // ה"דיבור" של הרובוט בכל שלב
    // צליל לחיצה על כפתור באתר: "פופ" קצר ועדין, עם שינוי קל בגובה כדי שלא יישמע מכני
    // קליק עדין: "טפיחה" רכה וקצרה (רעש מסונן) במקום צפצוף, שקט יותר, ועם שינוי קל בכל פעם
    click: () => {
      const now = Date.now();
      if (now - lastSfx < 160 || now - lastClick < 90) return; // יש כבר צליל אחר (תשובה, ניווט, תיבה) או לחיצות מהירות
      lastClick = now;
      play((c, t, o) => {
        const k = 0.9 + Math.random() * 0.2;
        const n = Math.floor(c.sampleRate * 0.03);
        const buf = c.createBuffer(1, n, c.sampleRate);
        const d = buf.getChannelData(0);
        for (let q = 0; q < n; q++) d[q] = (Math.random() * 2 - 1) * Math.pow(1 - q / n, 3);
        const src = c.createBufferSource(); src.buffer = buf;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400 * k;
        const g = c.createGain(); g.gain.value = 0.16;
        src.connect(lp); lp.connect(g); g.connect(o);
        src.start(t);
        note(c, o, 260 * k, t, 0.04, 'sine', 0.025, 170 * k);
      }, true);
    },
    // ---- צלילים לתיבות, הישגים, ניווט ומבחן ----
    charge: () => play((c, t, o) => { // "טעינה" לפני פיצוץ (1.9 שניות, כמו האנימציה)
      const os = c.createOscillator(); const g = c.createGain(); const lp = c.createBiquadFilter();
      os.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 1100;
      os.frequency.setValueAtTime(110, t); os.frequency.exponentialRampToValueAtTime(880, t + 1.9);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.95);
      os.connect(lp); lp.connect(g); g.connect(o); os.start(t); os.stop(t + 2);
    }),
    chest: (tier: string) => play((c, t, o) => { // פתיחת תיבה: "פופ" ומקלחת מטבעות, גדלה לפי הרמה
      note(c, o, 320, t, 0.14, 'sine', 0.1, 120);
      const coins = tier === 'diamond' ? 10 : tier === 'gold' ? 8 : tier === 'silver' ? 6 : 4;
      for (let i = 0; i < coins; i++) {
        const f = 1200 + Math.random() * 1000;
        note(c, o, f, t + 0.12 + i * 0.07, 0.09, 'triangle', 0.05);
        note(c, o, f * 1.5, t + 0.16 + i * 0.07, 0.07, 'sine', 0.03);
      }
      if (tier === 'gold' || tier === 'diamond') [1046.5, 1318.5, 1568, 2093].forEach((f, i) => note(c, o, f, t + 0.15 + i * 0.07, 0.4, 'sine', 0.04));
      if (tier === 'diamond') [523.25, 659.25, 783.99].forEach((f, i) => note(c, o, f, t + 0.6 + i * 0.05, 0.9, 'triangle', 0.06));
    }),
    symbolBurst: (legendary: boolean) => play((c, t, o) => { // תיבה עם סמל: בום עמוק, נצנוץ, ואקורד חגיגי
      note(c, o, 140, t, 0.65, 'sine', 0.22, 35);
      note(c, o, 80, t, 0.3, 'square', 0.05, 40);
      [1046.5, 1318.5, 1568, 2093, 2637, 3136, 3951].forEach((f, i) => note(c, o, f, t + 0.2 + i * 0.05, 0.3, 'sine', 0.045));
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(c, o, f, t + 0.65 + i * 0.08, 1.0, 'triangle', 0.08));
      if (legendary) [1046.5, 1318.5, 1568, 2093].forEach((f, i) => note(c, o, f, t + 1.0 + i * 0.1, 0.9, 'triangle', 0.06));
    }),
    whoosh: () => play((c, t, o) => note(c, o, 280, t, 0.1, 'sine', 0.035, 900)),
    ignite: () => play((c, t, o) => { note(c, o, 300, t, 0.35, 'triangle', 0.05, 1400); note(c, o, 1760, t + 0.3, 0.12, 'sine', 0.04); note(c, o, 2349, t + 0.38, 0.18, 'sine', 0.04); }),
    countdown: (n: number) => play((c, t, o) => note(c, o, 700 + (10 - n) * 60, t, 0.06, 'square', 0.035)),
    rise: (n: number) => play((c, t, o) => { const f = Math.min(1800, 440 * Math.pow(2, Math.min(n, 16) / 12)); note(c, o, f, t, 0.12, 'triangle', 0.07); note(c, o, f * 1.5, t + 0.08, 0.16, 'triangle', 0.06); }),
    lose: () => play((c, t, o) => { note(c, o, 392, t, 0.35, 'triangle', 0.08, 196); note(c, o, 311, t + 0.2, 0.5, 'triangle', 0.08, 147); }),
    victory: () => play((c, t, o) => { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => note(c, o, f, t + i * 0.1, 0.6, 'triangle', 0.08)); [1568, 2093, 2637].forEach((f, i) => note(c, o, f, t + 0.55 + i * 0.07, 0.4, 'sine', 0.04)); }),
    tick: () => play((c, t, o) => note(c, o, 520, t, 0.05, 'sine', 0.05)),
    pling: () => play((c, t, o) => { note(c, o, 784, t, 0.12, 'triangle', 0.07); note(c, o, 1175, t + 0.09, 0.16, 'triangle', 0.07); }),
    good: () => play((c, t, o) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(c, o, f, t + i * 0.09, 0.22, 'triangle', 0.08)); }),
    oops: () => play((c, t, o) => note(c, o, 330, t, 0.25, 'triangle', 0.07, 200)),
    sparkle: () => play((c, t, o) => { [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => note(c, o, f, t + i * 0.06, 0.16, 'sine', 0.04)); }),
    coin: (p: number) => play((c, t, o) => { note(c, o, 1318 + p * 500, t, 0.07, 'triangle', 0.05); note(c, o, 1760 + p * 500, t + 0.04, 0.09, 'triangle', 0.045); }),
    fanfare: () => play((c, t, o) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(c, o, f, t + i * 0.12, 0.9, 'triangle', 0.08)); note(c, o, 2093, t + 0.5, 0.5, 'sine', 0.04); }),
  };
  // רטט צמוד לצלילים החשובים (עובד גם כשהצליל כבוי)
  const HAPTIC_PATTERNS: Record<string, number | number[]> = {
    good: 18, oops: [70, 40, 70], chest: [30, 50, 30, 50, 90], symbolBurst: [40, 40, 40, 40, 140],
    fanfare: [25, 40, 25, 40, 90], victory: [30, 40, 30, 40, 30, 40, 150], lose: 130, ignite: [20, 30, 50],
  };
  const wrapped: Record<string, any> = { ...api };
  Object.keys(HAPTIC_PATTERNS).forEach(k => {
    const orig = (api as any)[k] as (...a: any[]) => void;
    wrapped[k] = (...a: any[]) => { Haptics.buzz(HAPTIC_PATTERNS[k]); orig(...a); };
  });
  return wrapped as typeof api;
})();

// שאלה לדוגמה בתוך הסיור: לא נוגעת בשאלות, במטבעות, בסטטיסטיקה או במכסת ה-AI האמיתיים
const TOUR_DEMO = {
  options: ['20', '14', '24', '9'],
  correct: '14',
  hint: 'שים לב לסדר פעולות החשבון: מה קודם, חיבור או כפל? נסה לחשב קודם את החלק שקודם לפי הסדר, ורק אחר כך את השאר.',
  solution: 'לפי סדר פעולות החשבון, כפל קודם לחיבור. קודם 3 × 4 = 12, ואז 2 + 12 = 14. התשובה: 14.',
};
function tourDemoExplain(picked: string | null): string {
  if (picked === TOUR_DEMO.correct) return 'ענית נכון, כל הכבוד! הטריק הוא שבסדר פעולות החשבון כפל קודם לחיבור. אז קודם 3 × 4 = 12, ורק אחר כך 2 + 12 = 14. דמיין שיש לך 2 סוכריות ועוד 3 שקיות עם 4 סוכריות בכל אחת: סך הכול 14.';
  if (picked === '20') return 'בחרת 20, כנראה חישבת משמאל לימין: 2 + 3 = 5 ואז 5 × 4 = 20. זו טעות נפוצה מאוד! בחשבון כפל קודם לחיבור, גם אם החיבור כתוב ראשון. אז קודם 3 × 4 = 12, ורק אחר כך 2 + 12 = 14.';
  return `בחרת ${picked}. בוא נעבור על זה יחד: לפי סדר פעולות החשבון, כפל קודם לחיבור. קודם 3 × 4 = 12, ואז 2 + 12 = 14. בתרגול האמיתי ההסבר מתייחס בדיוק לתשובה שלך ומראה איפה זה השתבש.`;
}

function TourOverlay({ step, index, total, onNext, onPrev, onSkip }: { step: TourStep; index: number; total: number; onNext: () => void; onPrev: () => void; onSkip: () => void }) {
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [vp, setVp] = useState<{ w: number; h: number }>({ w: typeof window !== 'undefined' ? window.innerWidth : 360, h: typeof window !== 'undefined' ? window.innerHeight : 640 });
  const [picked, setPicked] = useState<string | null>(null);
  const [modal, setModal] = useState<null | 'hint' | 'explain'>(null);
  const [fallback, setFallback] = useState<boolean>(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxH, setBoxH] = useState<number>(320);
  const nextRef = useRef(onNext);
  nextRef.current = onNext;

  // ===== צלילים ומוזיקה =====
  const [soundOn, setSoundOn] = useState<boolean>(() => !TourAudio.isMuted());
  useEffect(() => {
    const onDown = () => TourAudio.unlock();
    document.addEventListener('pointerdown', onDown);
    TourAudio.startMusic();
    return () => { document.removeEventListener('pointerdown', onDown); TourAudio.stopMusic(); };
  }, []);
  useEffect(() => { TourAudio.blip(); }, [step.id]);
  const toggleSound = () => {
    TourAudio.unlock();
    const next = !soundOn;
    TourAudio.setMuted(!next);
    setSoundOn(next);
    if (next) TourAudio.pling();
  };
  const soundBtn = (abs: boolean) => (
    <button
      type="button"
      onClick={toggleSound}
      aria-label={soundOn ? 'כבה צלילים' : 'הפעל צלילים'}
      title={soundOn ? 'כבה צלילים' : 'הפעל צלילים'}
      className={`${abs ? 'absolute top-2 left-2 ' : ''}h-7 px-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold flex items-center justify-center cursor-pointer whitespace-nowrap`}
    >
      {soundOn ? '🔊' : '🔇'}
    </button>
  );
  const uiNext = () => { TourAudio.tick(); onNext(); };
  const uiPrev = () => { TourAudio.tick(); onPrev(); };
  const uiSkip = () => { TourAudio.tick(); onSkip(); };

  useEffect(() => {
    setRect(null);
    let cancelled = false;
    let scrolled = false;
    const measure = () => {
      if (cancelled) return;
      setVp(prev => (prev.w === window.innerWidth && prev.h === window.innerHeight ? prev : { w: window.innerWidth, h: window.innerHeight }));
      if (boxRef.current) { const h = boxRef.current.offsetHeight; setBoxH(prev => (Math.abs(prev - h) < 2 ? prev : h)); }
      if (!step.target) return;
      const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (!scrolled) {
        scrolled = true;
        if (step.demo) el.scrollIntoView({ block: 'nearest' });
        else if (step.target.startsWith('nav-')) { /* התפריט קבוע למסך */ }
        else if (step.allowTall) el.scrollIntoView({ block: r.height < window.innerHeight * 0.6 ? 'center' : 'start', behavior: 'smooth' });
        else if (r.height < window.innerHeight * 0.6) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      setRect(prev => (prev && Math.abs(prev.top - r.top) < 1 && Math.abs(prev.left - r.left) < 1 && Math.abs(prev.width - r.width) < 1 && Math.abs(prev.height - r.height) < 1 ? prev : { top: r.top, left: r.left, width: r.width, height: r.height }));
    };
    const first = setTimeout(measure, 350); // מחכים שהדף יתחלף
    const id = setInterval(measure, 250);
    return () => { cancelled = true; clearTimeout(first); clearInterval(id); };
  }, [step.id]);

  // שלב אינטראקטיבי: אם האלמנט לא נמצא תוך 3 שניות, מאפשרים להמשיך בכפתור "הבא" כדי שאף אחד לא ייתקע
  useEffect(() => {
    setFallback(false);
    if (!step.interactive || !step.target) return;
    const t = setTimeout(() => {
      if (!document.querySelector(`[data-tour="${step.target}"]`)) setFallback(true);
    }, 3000);
    return () => clearTimeout(t);
  }, [step.id]);

  // שלב שדורש לחיצה על כפתור אמיתי באתר (התפריט התחתון): ממשיכים כשלוחצים עליו, והאתר עצמו עובר לדף
  useEffect(() => {
    if (!step.interactive || step.demo || !step.target) return;
    let el: HTMLElement | null = null;
    const handler = () => { TourAudio.pling(); nextRef.current(); };
    const id = setInterval(() => {
      const e = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
      if (e && e !== el) {
        if (el) el.removeEventListener('click', handler);
        el = e;
        e.addEventListener('click', handler);
      }
    }, 200);
    return () => { clearInterval(id); if (el) el.removeEventListener('click', handler); };
  }, [step.id]);

  const tall = !!rect && rect.height > vp.h * 0.6;
  const hl = rect && (!tall || step.allowTall) && !step.demo ? { top: rect.top - 8, left: rect.left - 8, width: rect.width + 16, height: rect.height + 16 } : null;
  // הרובוט עומד בפינה (כמו כשהוא מביא מתנה) ובועת הדיבור מעליו. בוחרים את הפינה שמסתירה הכי פחות את מה שמודגש
  const compactBox = vp.w < 480;
  const slim = !!step.interactive || !!step.compact; // בשלבי לחיצה הרובוט נעלם ונשאר פס טקסט צר, כדי לא להסתיר את המסך
  const boxW = slim ? Math.min(440, vp.w - 24) : Math.min(320, vp.w - 24);
  const MARGIN = 12;
  const BOTTOM_OFF = 96; // מעל התפריט התחתון
  type Corner = { side: 'right' | 'left'; v: 'bottom' | 'top' };
  const corners: Corner[] = slim
    ? (step.demo ? [{ side: 'right', v: 'bottom' }] : [{ side: 'right', v: 'bottom' }, { side: 'right', v: 'top' }])
    : [{ side: 'right', v: 'bottom' }, { side: 'left', v: 'bottom' }, { side: 'right', v: 'top' }, { side: 'left', v: 'top' }];
  type R = { left: number; top: number; width: number; height: number };
  const boxRectOf = (c: Corner): R => ({ left: slim ? (vp.w - boxW) / 2 : c.side === 'right' ? vp.w - MARGIN - boxW : MARGIN, top: c.v === 'bottom' ? vp.h - BOTTOM_OFF - boxH : MARGIN, width: boxW, height: boxH });
  const overlapArea = (a: R, b: R) => Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top));
  const panelW = Math.min(440, vp.w - 24);
  const panelRect: R = { left: (vp.w - panelW) / 2, top: 12, width: panelW, height: vp.h - 24 };
  const obstacles: R[] = [...(hl ? [hl] : []), ...(step.demo ? [panelRect] : [])];
  let corner = corners[0];
  let bestScore = Infinity;
  for (const c of corners) {
    const r = boxRectOf(c);
    const score = obstacles.reduce((sum, o) => sum + overlapArea(r, o), 0);
    if (score < bestScore) { bestScore = score; corner = c; }
  }
  const boxRect = boxRectOf(corner);
  const panelMaxH = step.demo && overlapArea(boxRect, panelRect) > 0 ? Math.max(180, boxRect.top - 36) : vp.h - 24;
  const boxStyle: React.CSSProperties = {
    position: 'fixed', width: boxW, pointerEvents: 'auto',
    ...(slim ? { left: (vp.w - boxW) / 2 } : corner.side === 'right' ? { right: MARGIN, alignItems: 'flex-start' } : { left: MARGIN, alignItems: 'flex-end' }),
    ...(corner.v === 'bottom' ? { bottom: BOTTOM_OFF } : { top: MARGIN }),
  };
  const waitingForClick = !!step.interactive && !fallback;
  const waitLabel = step.id === 'demo-explain' ? '👆 לחץ על המהבהב' : step.demo ? '✏️ פתור את התרגיל' : '👆 לחץ על המסומן';
  const showSolution = step.demo && picked !== null && (step.id === 'demo-explain' || step.id === 'demo-answer' || step.id === 'demo-hint');
  const strips = hl && step.interactive ? [
    { top: 0, left: 0, right: 0, height: Math.max(0, hl.top) },
    { top: hl.top + hl.height, left: 0, right: 0, bottom: 0 },
    { top: hl.top, left: 0, width: Math.max(0, hl.left), height: hl.height },
    { top: hl.top, left: hl.left + hl.width, right: 0, height: hl.height },
  ] : null;

  return (
    <div className="fixed inset-0 z-[80]" data-tour-overlay="1" style={{ pointerEvents: 'none' }} dir="rtl" role="dialog" aria-modal="true" aria-label="סיור היכרות">
      <style>{MENTOR_CSS}</style>
      <style>{`@keyframes tourPulse{0%{transform:scale(1);opacity:.9}100%{transform:scale(1.16);opacity:0}}@keyframes tourBlink{0%,100%{box-shadow:0 0 0 0 rgba(167,139,250,0);transform:scale(1)}50%{box-shadow:0 0 0 6px rgba(167,139,250,.45),0 0 20px rgba(167,139,250,.85);transform:scale(1.07)}}.tour-blink{animation:tourBlink 1s ease-in-out infinite}@media (prefers-reduced-motion: reduce){.tour-pulse{animation:none!important}.tour-blink{animation:none!important;box-shadow:0 0 0 3px rgba(167,139,250,.7)}}`}</style>
      {step.demo && <div className="absolute inset-0" style={{ pointerEvents: 'auto', background: 'rgba(2,6,23,0.55)' }} />}
      {step.demo && (
        <div
          style={{ position: 'fixed', top: 12, left: 12, right: 12, margin: '0 auto', maxWidth: 440, maxHeight: panelMaxH, overflowY: 'auto', pointerEvents: 'auto' }}
          className="rounded-3xl bg-gradient-to-b from-slate-800 to-slate-950 border border-white/10 p-5 shadow-2xl"
        >
          <div className="text-xs font-black text-cyan-300 mb-1 text-center tracking-wide">שאלה לדוגמה</div>
          <h3 className="text-lg font-bold text-slate-100 text-center">חשב/י:</h3>
          <div dir="ltr" className="my-3 p-4 bg-black/60 border border-cyan-500/40 rounded-2xl text-center text-3xl text-cyan-300 font-bold">2 + 3 × 4</div>
          <div className="flex justify-center mb-3">
            <button
              type="button"
              data-tour="demo-ai"
              onClick={() => { setModal('hint'); TourAudio.sparkle(); }}
              disabled={step.id === 'demo-explain'}
              className={`flex items-center gap-2 bg-violet-500/15 border border-violet-400/40 text-violet-200 font-bold text-sm px-4 py-2 rounded-full cursor-pointer disabled:opacity-40 ${step.id === 'demo-hint' ? 'tour-blink' : ''}`}
            >
              🤖 עזרת AI
            </button>
          </div>
          <div data-tour="demo-options" className="space-y-2 max-w-md mx-auto">
            {TOUR_DEMO.options.map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => { setPicked(opt); if (opt === TOUR_DEMO.correct) TourAudio.good(); else TourAudio.oops(); onNext(); if (step.id === 'demo-hint') onNext(); }}
                disabled={step.id === 'demo-explain'}
                dir="ltr"
                className={`w-full text-center px-5 py-3 rounded-xl border font-bold cursor-pointer disabled:cursor-default ${picked === opt ? 'bg-cyan-600 border-cyan-500 text-white' : 'bg-black/60 border-white/10 text-white'}`}
              >
                {opt}
              </button>
            ))}
          </div>
          {showSolution && picked !== null && (
            <>
              <div className={`mt-4 p-3 rounded-xl text-center border text-sm font-bold ${picked === TOUR_DEMO.correct ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                {picked === TOUR_DEMO.correct ? 'כל הכבוד, תשובה נכונה! 🎉' : 'לא נורא, טעויות הן חלק מהלמידה. הטעות נשמרת כדי שתוכל לתקן אותה אחר כך.'}
              </div>
              <div className="mt-3 p-4 bg-cyan-500/5 border border-cyan-500/20 rounded-2xl text-slate-300 text-sm leading-relaxed">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="text-cyan-400 text-xs font-black">הסבר מלא:</div>
                  <button
                    type="button"
                    data-tour="demo-explain"
                    onClick={() => { setModal('explain'); TourAudio.sparkle(); }}
                    className={`text-xs font-black bg-violet-500/15 border border-violet-400/30 text-violet-300 px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap ${step.id === 'demo-explain' ? 'tour-blink' : ''}`}
                  >
                    🤖 לא הבנתי, תסביר לי יותר
                  </button>
                </div>
                {TOUR_DEMO.solution}
              </div>
            </>
          )}
        </div>
      )}
      {step.demo ? null : hl ? (
        <div style={{ position: 'fixed', top: hl.top, left: hl.left, width: hl.width, height: hl.height, borderRadius: 16, boxShadow: '0 0 0 9999px rgba(2,6,23,0.84), 0 0 0 3px #22d3ee, 0 0 28px rgba(34,211,238,0.75)', transition: 'all 0.35s ease', pointerEvents: 'none' }} />
      ) : (
        <div className="absolute inset-0 bg-slate-950/85" />
      )}
      {hl && step.interactive && (
        <div className="tour-pulse" style={{ position: 'fixed', top: hl.top, left: hl.left, width: hl.width, height: hl.height, borderRadius: 16, border: '3px solid #22d3ee', pointerEvents: 'none', animation: 'tourPulse 1.2s ease-out infinite' }} />
      )}
      {strips ? strips.map((st, i) => <div key={i} style={{ position: 'fixed', pointerEvents: 'auto', ...st }} />) : step.demo ? null : <div className="absolute inset-0" style={{ pointerEvents: 'auto' }} />}
      <div ref={boxRef} className="mentor-enter flex flex-col gap-1" dir="rtl" style={boxStyle}>
        {slim ? (
          <div className="relative w-full rounded-2xl bg-slate-900/95 border border-cyan-400/40 shadow-[0_8px_30px_rgba(0,0,0,0.5),0_0_24px_rgba(34,211,238,0.15)] backdrop-blur-md px-4 py-3">
            <p className="text-slate-200 text-xs leading-snug font-bold"><span className="text-cyan-300 font-black text-sm ml-1">{step.title}:</span> {step.text}</p>
            <div className="flex items-center justify-between gap-2 mt-2">
              <div className="flex items-center gap-1">
                <button type="button" onClick={uiSkip} className="text-slate-400 hover:text-white text-xs font-bold cursor-pointer px-1 py-1">דלג</button>
                {soundBtn(false)}
              </div>
              <span dir="ltr" className="text-slate-500 text-xs font-bold">{index + 1}/{total}</span>
              <div className="flex gap-2 items-center">
                {index > 0 && <button type="button" onClick={uiPrev} className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer">הקודם</button>}
                {waitingForClick ? (
                  <span className="px-3 py-1.5 rounded-xl whitespace-nowrap bg-cyan-400/10 border border-cyan-400/30 text-cyan-200 text-xs font-black">{waitLabel}</span>
                ) : (
                  <button type="button" onClick={uiNext} className="px-4 py-1.5 rounded-xl text-slate-900 text-xs font-black cursor-pointer" style={{ background: 'linear-gradient(90deg,#67e8f9,#22d3ee)' }}>הבא</button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className={`relative w-full rounded-2xl ${corner.side === 'right' ? 'rounded-br-md' : 'rounded-bl-md'} bg-slate-900/95 border border-cyan-400/40 shadow-[0_8px_30px_rgba(0,0,0,0.5),0_0_24px_rgba(34,211,238,0.15)] backdrop-blur-md p-4`}>
              {soundBtn(true)}
              <h3 className="text-base font-black text-white leading-tight mb-1">{step.title}</h3>
              <p className="text-slate-200 text-[13px] leading-relaxed font-bold">{step.text}</p>
              <div className="flex items-center justify-between gap-2 mt-3">
                <button type="button" onClick={uiSkip} className="text-slate-400 hover:text-white text-xs font-bold cursor-pointer px-1 py-1">דלג</button>
                <span dir="ltr" className="text-slate-500 text-xs font-bold">{index + 1}/{total}</span>
                <div className="flex gap-2 items-center">
                  {index > 0 && <button type="button" onClick={uiPrev} className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-bold cursor-pointer">הקודם</button>}
                  <button type="button" onClick={uiNext} className="px-4 py-2 rounded-xl text-slate-900 text-sm font-black cursor-pointer" style={{ background: 'linear-gradient(90deg,#67e8f9,#22d3ee)' }}>{index + 1 >= total ? 'סיימנו' : 'הבא'}</button>
                </div>
              </div>
            </div>
            <div className={`flex items-end gap-1 ${corner.side === 'right' ? 'pr-2' : 'pl-2'}`}>
              <MentorCharacter width={compactBox ? 96 : 132} pose="wave" />
            </div>
          </>
        )}
      </div>
      {modal && (
        <div className="fixed inset-0 z-[5] flex items-center justify-center p-4" style={{ pointerEvents: 'auto' }}>
          <div className="absolute inset-0 bg-black/85" />
          <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-violet-400/30 rounded-[2rem] p-6 text-center shadow-[0_0_60px_rgba(167,139,250,0.2)]">
            <div className="text-4xl mb-3">🤖</div>
            <h2 className="text-xl font-black mb-1 text-white">{modal === 'hint' ? 'עזרת AI' : 'הסבר מורחב'}</h2>
            <p className="text-slate-500 text-xs mb-4">
              {modal === 'hint' ? 'רמז בלבד, לא התשובה. יש 5 עזרות ביום.' : 'ההסבר נכתב לפי התשובה שבחרת.'}
            </p>
            <p className="text-slate-200 text-sm leading-relaxed bg-violet-500/10 border border-violet-400/25 rounded-2xl p-4 text-right">
              {modal === 'hint' ? TOUR_DEMO.hint : tourDemoExplain(picked)}
            </p>
            <button
              type="button"
              onClick={() => { const m = modal; TourAudio.tick(); setModal(null); if ((m === 'hint' && step.id === 'demo-hint') || (m === 'explain' && step.id === 'demo-explain')) onNext(); }}
              className="w-full mt-5 bg-gradient-to-r from-violet-500 to-purple-600 text-white font-black py-3 rounded-xl cursor-pointer"
            >
              {modal === 'hint' ? 'סגירה, ממשיכ/ה לבד' : 'סגירה, הבנתי עכשיו'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// מספר שעולה במהירות עד הערך החדש (מטבעות שנוספו לא קופצים אלא "נצברים"). ירידה מתעדכנת מיד.
// animate=false: עדכון מיד (למשל לפני שהפרופיל נטען). fromZero: מתחיל מ-0 ועולה עד הערך.
function CountUp({ value, animate = true, fromZero = false, commas = false, sound = false }: { value: number; animate?: boolean; fromZero?: boolean; commas?: boolean; sound?: boolean | 'always' }) {
  const [shown, setShown] = useState<number>(fromZero ? 0 : value);
  const shownRef = useRef<number>(shown);
  shownRef.current = shown;
  const prevAnimate = useRef<boolean>(animate);
  useEffect(() => {
    const wasAnimate = prevAnimate.current;
    prevAnimate.current = animate;
    const from = shownRef.current;
    if (value === from) return;
    const reduce = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (value < from || reduce || (!fromZero && (!animate || !wasAnimate))) { setShown(value); return; }
    const delta = value - from;
    const duration = Math.min(2200, 450 + delta * 0.8); // קפיצה קטנה מהירה, קפיצה גדולה (כמו 20,000) עד ~2 שניות
    const start = performance.now();
    let raf = 0;
    let lastTickAt = 0;
    let ticks = 0;
    // צלצול מטבעות בזמן הספירה (לא כשחלון פתוח, כי לחלונות יש צלילים משלהם, חוץ מ-'always')
    const canTick = !!sound && (sound === 'always' || !document.querySelector('[role="dialog"]'));
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(Math.round(from + delta * (1 - Math.pow(1 - t, 3)))); // עולה מהר ומאט לקראת הסוף
      if (canTick && t < 1 && ticks < 22 && now - lastTickAt > 75) { lastTickAt = now; ticks++; TourAudio.coin(t); }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, animate]);
  return <>{commas ? shown.toLocaleString('en-US') : shown}</>;
}

function TourFinale({ replay, name, onDone }: { replay: boolean; name: string; onDone: () => void }) {
  const [val, setVal] = useState<number>(replay ? TOUR_REWARD_COINS : 0);
  useEffect(() => {
    if (replay) { TourAudio.pling(); return; }
    const start = Date.now();
    const DURATION = 1500;
    let lastTick = 0;
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / DURATION);
      setVal(Math.round(TOUR_REWARD_COINS * (1 - Math.pow(1 - t, 3)))); // עולה מהר ומאט לקראת הסוף
      if (t < 1 && Date.now() - lastTick > 70) { lastTick = Date.now(); TourAudio.coin(t); } // "צלצול מטבעות" בזמן הספירה
      if (t >= 1) { clearInterval(id); TourAudio.fanfare(); }
    }, 30);
    return () => clearInterval(id);
  }, [replay]);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" data-tour-finale="1" dir="rtl" role="dialog" aria-modal="true" aria-label="סיום הסיור">
      <div className="absolute inset-0 bg-slate-950/92" />
      <div className="relative w-full max-w-sm text-center rounded-[2rem] bg-gradient-to-b from-slate-800 to-black border border-amber-300/40 p-7" style={{ boxShadow: '0 0 80px rgba(251,191,36,0.35)' }}>
        <div className="flex justify-center -mt-2 mb-1"><MentorCharacter width={130} pose="present" /></div>
        {replay ? (
          <>
            <h2 className="text-2xl font-black text-white mb-2">זה הכל!</h2>
            <p className="text-slate-300 text-sm font-bold mb-5">אפשר לראות את הסיור שוב מדף החשבון, בכל זמן.</p>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-black text-white mb-1">{name ? `ברוך הבא, ${name}!` : 'ברוך הבא!'}</h2>
            <p className="text-slate-300 text-sm font-bold mb-3">הנה מתנה קטנה להתחלה:</p>
            <div dir="ltr" className="flex items-center justify-center gap-2 text-5xl font-black mb-1" style={{ color: '#fde68a', textShadow: '0 0 22px rgba(251,191,36,0.7)' }}>
              +{val} <CoinIcon size={46} />
            </div>
            <p className="text-slate-400 text-xs font-bold mb-5">המטבעות כבר בארנק שלך. בהצלחה!</p>
          </>
        )}
        <button
          type="button"
          onClick={onDone}
          className="w-full py-3 rounded-xl font-black text-slate-900 cursor-pointer"
          style={{ background: 'linear-gradient(90deg,#fde68a,#f59e0b)', boxShadow: '0 0 22px rgba(251,191,36,0.5)' }}
        >
          {replay ? 'חזרה לחשבון' : 'יאללה, מתחילים!'}
        </button>
      </div>
    </div>
  );
}

// מד המשימה של הרובוט: מוצג בראש אזור התרגול (ולא קבוע בתחתית המסך, שם הוא מוסתר מאחורי סרגל הניווט)
function MentorQuestMeter({ fixed, target, onGo, showButton }: { fixed: number; target: number; onGo: () => void; showButton: boolean }) {
  return (
    <div className="rounded-2xl border border-cyan-400/40 bg-gradient-to-l from-cyan-500/10 to-slate-900/60 p-4 mb-6" dir="rtl" style={{ boxShadow: '0 0 22px rgba(34,211,238,0.12)' }}>
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="text-sm font-black text-white">🤖 משימת הרובוט: תקן/י {target} טעויות וקבל/י תיבה</div>
        <span dir="ltr" className="text-cyan-300 font-black text-base">{fixed}/{target}</span>
      </div>
      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300 transition-all duration-500" style={{ width: `${Math.min(100, (fixed / target) * 100)}%` }} />
      </div>
      {showButton && (
        <button type="button" onClick={onGo} className="mt-3 w-full py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/30 text-cyan-100 font-black text-sm cursor-pointer">
          עבור/י לתרגול הטעויות →
        </button>
      )}
    </div>
  );
}

const MENTOR_CSS = `
        @keyframes mentorEnter { 0% { transform: translateX(130%) scale(0.9); opacity: 0; } 70% { transform: translateX(-8px) scale(1); opacity: 1; } 100% { transform: none; opacity: 1; } }
        @keyframes mentorBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        @keyframes mentorBlink { 0%,91%,100% { transform: scaleY(1); } 94% { transform: scaleY(0.08); } }
        @keyframes mentorWave { 0% { transform: rotate(-6deg); } 100% { transform: rotate(16deg); } }
        @keyframes mentorPresent { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(-7deg); } }
        @keyframes mentorChest { 0%,100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-6px) rotate(2deg); } }
        .mentor-enter { animation: mentorEnter 0.75s cubic-bezier(0.34, 1.3, 0.64, 1) both; }
        .mentor-bob { animation: mentorBob 3s ease-in-out infinite; }
        .mentor-eyes { transform-box: fill-box; transform-origin: center; animation: mentorBlink 4.2s infinite; }
        .mentor-arm { transform-origin: 56px 162px; animation: mentorWave 0.9s ease-in-out infinite alternate; }
        .mentor-arm-present { transform-origin: 56px 162px; animation: mentorPresent 1.6s ease-in-out infinite; }
        .mentor-chest { animation: mentorChest 2s ease-in-out infinite; }
        @keyframes mentorPulse { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
        .mentor-glow { animation: mentorPulse 2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .mentor-enter, .mentor-bob, .mentor-eyes, .mentor-arm, .mentor-arm-present, .mentor-chest, .mentor-glow { animation: none; } }
      `;

function MentorVisitCard({ message, gift, compact = false, quest, onOpenGift, onAccept, onClose }: { message: string; gift: boolean; compact?: boolean; quest?: 'offer' | 'reward'; onOpenGift: () => void; onAccept: () => void; onClose: () => void }) {
  useEffect(() => { // הרובוט נכנס: "דיבור", ונצנוץ אם הוא מביא משהו
    TourAudio.blip();
    if (gift || quest) { const t = setTimeout(() => TourAudio.sparkle(), 220); return () => clearTimeout(t); }
  }, []);
  useEffect(() => {
    if (gift || quest === 'offer') return; // ביקור עם מתנה נשאר עד שהתלמיד סוגר או פותח
    const t = setTimeout(onClose, 6500); // כל הופעה נעלמת אחרי 6.5 שניות, חוץ ממתנה שנשארת עד שהתלמיד סוגר או פותח
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gift, quest]);
  return (
    <div className="mentor-enter fixed right-3 bottom-24 z-40 flex flex-col items-start gap-1" dir="rtl" role="status" style={{ maxWidth: 'min(320px, calc(100vw - 24px))' }}>
      <style>{MENTOR_CSS}</style>
      <div className="relative rounded-2xl rounded-br-md bg-slate-900/95 border border-cyan-400/40 shadow-[0_8px_30px_rgba(0,0,0,0.5),0_0_24px_rgba(34,211,238,0.15)] backdrop-blur-md p-4 pl-9">
        <button type="button" onClick={onClose} aria-label="סגור" className="absolute top-2 left-2 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 text-xs flex items-center justify-center cursor-pointer">✕</button>
        <p className="text-white text-sm leading-relaxed font-bold">{message}</p>
        {gift && (
          <button
            type="button"
            onClick={onOpenGift}
            className="mt-3 w-full py-2.5 rounded-xl font-black text-sm text-slate-900 cursor-pointer"
            style={{ background: 'linear-gradient(90deg,#fde68a,#f59e0b)', boxShadow: '0 0 18px rgba(251,191,36,0.45)' }}
          >
            {quest === 'reward' ? 'פתח את התיבה 🎁' : 'פתח את המתנה 🎁'}
          </button>
        )}
        {quest === 'offer' && (
          <button
            type="button"
            onClick={onAccept}
            className="mt-3 w-full py-2.5 rounded-xl font-black text-sm text-slate-900 cursor-pointer"
            style={{ background: 'linear-gradient(90deg,#67e8f9,#22d3ee)', boxShadow: '0 0 18px rgba(34,211,238,0.45)' }}
          >
            אני בעניין 🎯
          </button>
        )}
      </div>
      <div className="flex items-end gap-1 pr-2">
        <MentorCharacter width={gift ? 120 : compact ? 104 : 132} pose={gift ? 'present' : 'wave'} />
        {gift && <div className="mentor-chest pb-3"><TreasureChest tier="silver" state="shaking" size={84} /></div>}
      </div>
    </div>
  );
}

// אפקט "זהב אמיתי": מטבע ושק כסף עם מעברי צבע, זוהר רך ופס ברק שעובר מעליהם מדי פעם (SMIL, ללא CSS גלובלי)
const shineMotionOK = (): boolean => typeof window === 'undefined' || !window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const shineDelay = (id: string): string => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  return `${(h % 30) / 10}s`; // מחזורים שונים לכל מטבע, כדי שלא יבהבו כולם יחד
};

function CoinIcon({ size = 22 }: { size?: number }) {
  const id = React.useId().replace(/:/g, '');
  const anim = shineMotionOK();
  const delay = shineDelay(id);
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: 'inline-block', verticalAlign: '-0.2em', overflow: 'visible', filter: 'drop-shadow(0 0 3px rgba(251,191,36,0.8))' }} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0" stopColor="#fff3b0" /><stop offset="0.38" stopColor="#fbbf24" /><stop offset="0.75" stopColor="#d97706" /><stop offset="1" stopColor="#f59e0b" /></linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#92400e" /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}c`}><circle cx="12" cy="12" r="10.5" /></clipPath>
      </defs>
      <circle cx="12" cy="12" r="10.5" fill={`url(#${id}b)`} stroke={`url(#${id}r)`} strokeWidth="1.3" />
      <circle cx="12" cy="12" r="7.7" fill="none" stroke="#b45309" strokeOpacity="0.55" strokeWidth="1" />
      <circle cx="12" cy="12" r="7.1" fill="none" stroke="#fff3b0" strokeOpacity="0.85" strokeWidth="0.7" />
      <path d="M12 7l1.6 3.4 3.7.5-2.7 2.5.7 3.7L12 15.3 8.7 17.1l.7-3.7-2.7-2.5 3.7-.5z" fill="#fff3b0" fillOpacity="0.65" transform="translate(-0.35 -0.35)" />
      <path d="M12 7l1.6 3.4 3.7.5-2.7 2.5.7 3.7L12 15.3 8.7 17.1l.7-3.7-2.7-2.5 3.7-.5z" fill="#b45309" fillOpacity="0.9" />
      <g clipPath={`url(#${id}c)`}>
        <g>
          {anim && <animateTransform attributeName="transform" type="translate" values="-14 0;30 0;30 0" keyTimes="0;0.4;1" dur="3.4s" begin={delay} repeatCount="indefinite" />}
          <rect x={anim ? 0 : -30} y="-2" width="6" height="28" fill={`url(#${id}s)`} transform="skewX(-20)" />
        </g>
      </g>
      {anim && (
        <path d="M19.4 2.6l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="#fff">
          <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.2;0.4;1" dur="3.4s" begin={delay} repeatCount="indefinite" />
        </path>
      )}
    </svg>
  );
}

// שק כסף: מחליף את אימוג'י 💰. הגודל לפי גודל הטקסט שסביבו (em)
function MoneyBag({ size = '1.2em' }: { size?: string | number }) {
  const id = React.useId().replace(/:/g, '');
  const anim = shineMotionOK();
  const delay = shineDelay(id);
  const body = 'M12 8.2C6.2 8.4 3.4 12.6 3.8 16.6 4.1 20 7.4 22 12 22s7.9-2 8.2-5.4C20.6 12.6 17.8 8.4 12 8.2z';
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: 'inline-block', verticalAlign: '-0.25em', overflow: 'visible', filter: 'drop-shadow(0 0 3px rgba(251,191,36,0.75))' }} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="0.45" stopColor="#f59e0b" /><stop offset="1" stopColor="#92400e" /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}c`}><path d={body} /></clipPath>
      </defs>
      <path d="M8.6 8.6L7.2 3.4C9 4.6 10.4 4.5 12 3.9c1.6.6 3 .7 4.8-.5l-1.4 5.2z" fill={`url(#${id}g)`} stroke="#92400e" strokeWidth="0.8" strokeLinejoin="round" />
      <path d={body} fill={`url(#${id}g)`} stroke="#92400e" strokeWidth="1" />
      <path d="M8.3 8.2Q12 9.9 15.7 8.2l.3 1.7Q12 11.7 8 9.9z" fill="#78350f" />
      <ellipse cx="8.4" cy="14.5" rx="1.7" ry="3" fill="#fff" fillOpacity="0.28" transform="rotate(18 8.4 14.5)" />
      <text x="12" y="19" textAnchor="middle" fontSize="9" fontWeight="900" fill="#78350f" fillOpacity="0.9" style={{ fontFamily: 'Arial, sans-serif' }}>₪</text>
      <g clipPath={`url(#${id}c)`}>
        <g>
          {anim && <animateTransform attributeName="transform" type="translate" values="-12 0;30 0;30 0" keyTimes="0;0.4;1" dur="3.8s" begin={delay} repeatCount="indefinite" />}
          <rect x={anim ? 0 : -30} y="6" width="6" height="18" fill={`url(#${id}s)`} transform="skewX(-20)" />
        </g>
      </g>
    </svg>
  );
}

// ==========================================================
// תרגול רגיל: תיבה אקראית אחרי כל 10 תרגילים שנפתרו נכון.
// הסיכויים (weight, באחוזים) והסכומים (min עד max) ניתנים לשינוי כאן. סך ה-weight צריך להיות 100.
// ==========================================================
// ==========================================================
// אוסף פעולות החשבון: 7 סמלים שמוצאים בתיבות. ככל שהפעולה קודמת בסדר פעולות החשבון, היא נדירה יותר.
// בכל תיבה יש סיכוי (לפי רמת התיבה) לקבל סמל במקום מטבעות. הסמל שנופל הוא תמיד אחד שעוד אין לתלמיד, והמשקל קובע כמה קשה להוציא אותו.
// ==========================================================
type CollectionRarity = 'legendary' | 'rare' | 'uncommon' | 'common';
const COLLECTION_SYMBOLS: { id: string; glyph: string; name: string; rarity: CollectionRarity; weight: number }[] = [
  { id: 'paren', glyph: '( )', name: 'סוגריים', rarity: 'legendary', weight: 4 },
  { id: 'pi', glyph: 'π', name: 'פאי', rarity: 'legendary', weight: 4 },
  { id: 'pow', glyph: 'xⁿ', name: 'חזקה', rarity: 'rare', weight: 7 },
  { id: 'root', glyph: '√', name: 'שורש', rarity: 'rare', weight: 7 },
  { id: 'pct', glyph: '%', name: 'אחוזים', rarity: 'rare', weight: 7 },
  { id: 'mul', glyph: '×', name: 'כפל', rarity: 'uncommon', weight: 16 },
  { id: 'div', glyph: '÷', name: 'חילוק', rarity: 'uncommon', weight: 16 },
  { id: 'add', glyph: '+', name: 'חיבור', rarity: 'common', weight: 25 },
  { id: 'sub', glyph: '−', name: 'חיסור', rarity: 'common', weight: 25 },
];
const COLLECTION_RARITY_STYLE: Record<CollectionRarity, { label: string; color: string; glow: string }> = {
  legendary: { label: 'אגדי', color: '#fbbf24', glow: 'rgba(251,191,36,0.55)' },
  rare: { label: 'נדיר', color: '#c084fc', glow: 'rgba(192,132,252,0.5)' },
  uncommon: { label: 'לא שכיח', color: '#22d3ee', glow: 'rgba(34,211,238,0.45)' },
  common: { label: 'נפוץ', color: '#cbd5e1', glow: 'rgba(203,213,225,0.35)' },
};
const COLLECTION_CHANCE_BY_TIER: Partial<Record<ChestTier, number>> = { bronze: 1, silver: 4, gold: 9, diamond: 40 }; // סיכוי באחוזים לקבל סמל בתיבה
const COLLECTION_PRIZE_COINS = 20000; // פרס על השלמת האוסף
const COLLECTION_RARITY_BONUS = 1000;  // בונוס על השלמת כל אחת מהרמות: נפוץ, לא שכיח, נדיר
const COLLECTION_MILESTONES: CollectionRarity[] = ['common', 'uncommon', 'rare'];
const COLLECTION_SYMBOL_COINS = { min: 20, max: 30 }; // מטבעות שמגיעים יחד עם כל סמל, כדי שהתיבה לא תרגיש ריקה
const COLLECTION_FIRST_GUARANTEE = 5;  // הסמל הראשון מובטח (מהנפוצים) לכל היותר בתיבה החמישית
const COLLECTION_PITY_START = 100;      // הגנת מזל: אחרי כל כך הרבה תיבות בלי סמל, הסיכוי מתחיל לעלות
const COLLECTION_PITY_GUARANTEE = 200;  // ואחרי כל כך הרבה תיבות בלי סמל הוא מובטח

// ==========================================================
// מקורות תיבות נוספים, כולם קשורים למאמץ ומוגבלים (פעם ביום / בשבוע / לאבן דרך):
// מבחן טוב, עשר ברצף, עקביות שבועית, שיא אישי שבועי, אבני דרך ברצף ושליטה בנושא
// ==========================================================
type ChestSourceKey = 'exam' | 'run' | 'week' | 'record' | 'streak' | 'mastery' | 'game';
type ChestQueueItem = { id: string; src: ChestSourceKey; n?: number; topic?: string };
type ChestSources = {
  examDay: string; runDay: string; weekKey: string; recordWeek: string; bestWeek: number;
  streakMs: number[]; topics: string[]; masteryDay: string; masteryToday: number; gameDay: string; gameToday: number; queue: ChestQueueItem[];
};
const EMPTY_CHEST_SOURCES: ChestSources = { examDay: '', runDay: '', weekKey: '', recordWeek: '', bestWeek: 0, streakMs: [], topics: [], masteryDay: '', masteryToday: 0, gameDay: '', gameToday: 0, queue: [] };
const EXAM_CHEST_MIN_PERCENT = 60;        // ציון מינימלי במבחן לתיבה (ממבחן ברמת בינוני ומעלה)
const EXAM_CHEST_MIN_QUESTIONS = 5;       // כמה שאלות לפחות במבחן
const RUN_CHEST_LENGTH = 5;               // תשובות נכונות ברצף לתיבה (פעם ביום)
const WEEK_CHEST_MIN_DAYS = 5;            // ימי תרגול בשבוע לתיבה שבועית
const RECORD_MIN_PRIOR_BEST = 20;         // השיא השבועי הקודם חייב להיות לפחות כזה כדי לקבל תיבת שיא
const STREAK_CHEST_MILESTONES = [3, 7, 14, 30, 60, 100]; // ימי רצף שמזכים בתיבה
const MASTERY_MIN_ATTEMPTS = 15;          // לפחות כמה ניסיונות בנושא
const MASTERY_MIN_PERCENT = 0.75;         // אחוז הצלחה שמוגדר "שליטה"
type GameKey = 'speed' | 'survival' | 'target' | 'tf' | 'mistake' | 'numline';
const GAME_CHEST_MIN: Record<GameKey, number> = { speed: 18, survival: 10, target: 6, tf: 20, mistake: 8, numline: 8 }; // מינימום תוצאה במשחק כדי לזכות בתיבה
const GAME_CHEST_MAX_PER_DAY = 2;         // תקרת תיבות ממשחקים ליום
const MASTERY_MAX_PER_DAY = 2;            // תקרה ליום, כדי שתלמיד ותיק לא יקבל הרבה תיבות בבת אחת
const describeChestSource = (it: ChestQueueItem): { title: string; sub: string; note: string; weights: Partial<Record<ChestTier, number>> } => {
  const note = 'התיבה הזו מותאמת למאמץ שלך';
  switch (it.src) {
    case 'exam': return { title: 'בונוס מבחן!', sub: 'ציון מצוין במבחן. כל הכבוד', note, weights: { bronze: 35, silver: 38, gold: 22, diamond: 5 } };
    case 'run': return { title: `${RUN_CHEST_LENGTH} ברצף!`, sub: `${RUN_CHEST_LENGTH} תשובות נכונות ברצף בלי טעות`, note, weights: { bronze: 45, silver: 35, gold: 17, diamond: 3 } };
    case 'week': return { title: 'עקביות שבועית!', sub: `תרגלת ${WEEK_CHEST_MIN_DAYS} ימים השבוע`, note, weights: { silver: 60, gold: 33, diamond: 7 } };
    case 'record': return { title: 'שיא אישי חדש!', sub: 'פתרת השבוע יותר נכון מאי פעם', note, weights: { silver: 50, gold: 40, diamond: 10 } };
    case 'mastery': return { title: 'שליטה בנושא!', sub: `הגעת ל-${Math.round(MASTERY_MIN_PERCENT * 100)}% הצלחה בנושא "${it.topic || ''}"`, note, weights: { bronze: 30, silver: 40, gold: 25, diamond: 5 } };
    case 'game': {
      const n = it.n || 0;
      if (it.topic === 'target') {
        const weights: Partial<Record<ChestTier, number>> = n >= 9 ? { silver: 35, gold: 55, diamond: 10 } : n >= 7 ? { bronze: 25, silver: 45, gold: 25, diamond: 5 } : { bronze: 55, silver: 35, gold: 9, diamond: 1 };
        return { title: 'מספר היעד!', sub: `פתרת ${n} רמות במספר היעד`, note, weights };
      }
      if (it.topic === 'mistake' || it.topic === 'numline') {
        const weights: Partial<Record<ChestTier, number>> = n >= 16 ? { silver: 35, gold: 55, diamond: 10 } : n >= 12 ? { bronze: 25, silver: 45, gold: 25, diamond: 5 } : { bronze: 55, silver: 35, gold: 9, diamond: 1 };
        return it.topic === 'mistake'
          ? { title: 'עין חדה!', sub: `מצאת ${n} טעויות במשחק אחד`, note, weights }
          : { title: 'דיוק מרשים!', sub: `סימנת נכון ${n} פעמים על קו המספרים`, note, weights };
      }
      if (it.topic === 'tf') {
        const weights: Partial<Record<ChestTier, number>> = n >= 35 ? { silver: 35, gold: 55, diamond: 10 } : n >= 26 ? { bronze: 25, silver: 45, gold: 25, diamond: 5 } : { bronze: 55, silver: 35, gold: 9, diamond: 1 };
        return { title: 'נכון או לא נכון!', sub: `ענית נכון על ${n} משפטים ברצף משחק אחד`, note, weights };
      }
      if (it.topic === 'survival') {
        const weights: Partial<Record<ChestTier, number>> = n >= 24 ? { silver: 35, gold: 55, diamond: 10 } : n >= 16 ? { bronze: 25, silver: 45, gold: 25, diamond: 5 } : { bronze: 55, silver: 35, gold: 9, diamond: 1 };
        return { title: 'שרדת!', sub: `ענית נכון על ${n} שאלות בהישרדות`, note, weights };
      }
      const weights: Partial<Record<ChestTier, number>> = n >= 40 ? { silver: 35, gold: 55, diamond: 10 } : n >= 28 ? { bronze: 25, silver: 45, gold: 25, diamond: 5 } : { bronze: 55, silver: 35, gold: 9, diamond: 1 };
      return { title: 'סבב מהירות!', sub: `פתרת ${n} תרגילים בסבב אחד`, note, weights };
    }
    case 'streak': {
      const n = it.n || 0;
      const weights: Partial<Record<ChestTier, number>> = n >= 100 ? { diamond: 100 } : n >= 60 ? { gold: 25, diamond: 75 } : n >= 30 ? { gold: 55, diamond: 45 } : n >= 14 ? { silver: 30, gold: 55, diamond: 15 } : n >= 7 ? { silver: 60, gold: 35, diamond: 5 } : { bronze: 40, silver: 50, gold: 10 };
      return { title: `${n} ימים ברצף!`, sub: 'אבן דרך ברצף התרגול. תמשיך כך', note, weights };
    }
  }
};
const normalizeChestSources = (raw: any): ChestSources => {
  const r = raw && typeof raw === 'object' ? raw : {};
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const num = (v: unknown) => (typeof v === 'number' && isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const queue: ChestQueueItem[] = Array.isArray(r.queue) ? r.queue.filter((q: any) => q && typeof q.id === 'string' && ['exam', 'run', 'week', 'record', 'streak', 'mastery', 'game'].includes(q.src)).map((q: any) => ({ id: q.id, src: q.src, n: typeof q.n === 'number' ? q.n : undefined, topic: typeof q.topic === 'string' ? q.topic : undefined })) : [];
  return {
    examDay: str(r.examDay), runDay: str(r.runDay), weekKey: str(r.weekKey), recordWeek: str(r.recordWeek), bestWeek: num(r.bestWeek),
    streakMs: Array.isArray(r.streakMs) ? r.streakMs.filter((x: unknown): x is number => typeof x === 'number') : [],
    topics: Array.isArray(r.topics) ? r.topics.filter((x: unknown): x is string => typeof x === 'string') : [],
    masteryDay: str(r.masteryDay), masteryToday: num(r.masteryToday), gameDay: str(r.gameDay), gameToday: num(r.gameToday), queue,
  };
};
const mergeChestSources = (a: ChestSources, b: ChestSources): ChestSources => {
  const maxStr = (x: string, y: string) => (x > y ? x : y);
  const qIds = new Set<string>();
  const queue = [...a.queue, ...b.queue].filter(q => (qIds.has(q.id) ? false : (qIds.add(q.id), true)));
  return {
    examDay: maxStr(a.examDay, b.examDay), runDay: maxStr(a.runDay, b.runDay), weekKey: maxStr(a.weekKey, b.weekKey), recordWeek: maxStr(a.recordWeek, b.recordWeek),
    bestWeek: Math.max(a.bestWeek, b.bestWeek),
    streakMs: Array.from(new Set([...a.streakMs, ...b.streakMs])),
    topics: Array.from(new Set([...a.topics, ...b.topics])),
    masteryDay: maxStr(a.masteryDay, b.masteryDay),
    masteryToday: a.masteryDay === b.masteryDay ? Math.max(a.masteryToday, b.masteryToday) : (a.masteryDay > b.masteryDay ? a.masteryToday : b.masteryToday),
    gameDay: maxStr(a.gameDay, b.gameDay),
    gameToday: a.gameDay === b.gameDay ? Math.max(a.gameToday, b.gameToday) : (a.gameDay > b.gameDay ? a.gameToday : b.gameToday),
    queue,
  };
};

type PracticeChest = { tier: ChestTier; amount: number; symbol?: string };
const PRACTICE_CHEST_TIERS: { tier: ChestTier; name: string; weight: number; min: number; max: number; text: string; glow: string; note: string }[] = [
  { tier: 'bronze', name: 'תיבת ארד', weight: 55, min: 30, max: 60, text: 'text-amber-300', glow: 'rgba(205,127,50,0.55)', note: '' },
  { tier: 'silver', name: 'תיבת כסף', weight: 28, min: 70, max: 110, text: 'text-slate-200', glow: 'rgba(203,213,225,0.5)', note: 'תיבה יפה!' },
  { tier: 'gold', name: 'תיבת זהב', weight: 14, min: 140, max: 200, text: 'text-yellow-300', glow: 'rgba(250,204,21,0.6)', note: 'תיבה נדירה!' },
  { tier: 'diamond', name: 'תיבת יהלום', weight: 3, min: 350, max: 500, text: 'text-cyan-300', glow: 'rgba(34,211,238,0.65)', note: 'תיבה נדירה מאוד!' },
];
const rollPracticeChest = (weights?: Partial<Record<ChestTier, number>>, ownedSymbols: string[] = [], dry = 0): PracticeChest => {
  const w = (c: { tier: ChestTier; weight: number }) => weights?.[c.tier] ?? (weights ? 0 : c.weight);
  let r = Math.random() * PRACTICE_CHEST_TIERS.reduce((s, c) => s + w(c), 0);
  let chosen = PRACTICE_CHEST_TIERS[0];
  for (const c of PRACTICE_CHEST_TIERS) { if (r < w(c)) { chosen = c; break; } r -= w(c); }
  const missing = COLLECTION_SYMBOLS.filter(x => !ownedSymbols.includes(x.id));
  let chance = (COLLECTION_CHANCE_BY_TIER[chosen.tier] ?? 0) / 100;
  if (ownedSymbols.length === 0 && dry >= COLLECTION_FIRST_GUARANTEE - 1) chance = 1;
  else if (dry >= COLLECTION_PITY_GUARANTEE) chance = 1;
  else if (dry > COLLECTION_PITY_START) chance += (1 - chance) * (dry - COLLECTION_PITY_START) / (COLLECTION_PITY_GUARANTEE - COLLECTION_PITY_START);
  if (missing.length > 0 && Math.random() < chance) {
    const pool = ownedSymbols.length === 0 ? missing.filter(x => x.rarity === 'common') : missing; // הסמל הראשון תמיד מהנפוצים
    let t = Math.random() * pool.reduce((a, x) => a + x.weight, 0);
    let pick = pool[0];
    for (const x of pool) { if (t < x.weight) { pick = x; break; } t -= x.weight; }
    const cs = (COLLECTION_SYMBOL_COINS.max - COLLECTION_SYMBOL_COINS.min) / 5;
    return { tier: chosen.tier, amount: COLLECTION_SYMBOL_COINS.min + 5 * Math.floor(Math.random() * (cs + 1)), symbol: pick.id };
  }
  const steps = Math.floor((chosen.max - chosen.min) / 5);
  return { tier: chosen.tier, amount: chosen.min + 5 * Math.floor(Math.random() * (steps + 1)) };
};
// ==========================================================
// תרגול בסיסי: שמירת הרמה והכוכבים בחשבון התלמיד (profiles.basics_progress ב-Supabase, עם גיבוי בדפדפן)
// ==========================================================
const BASICS_TOPIC_KEYS = ['addsub', 'mul', 'div', 'word', 'fdiv', 'fmul', 'mix'];
type BasicsTopic = { lv: number; prog: number; stars: number; ans: number; ok: number; first: number };
type BasicsProgress = { topics: Record<string, BasicsTopic>; points: number; answered: number; correct: number; first: number; best: number };
const clampInt = (x: unknown, lo: number, hi: number): number => {
  const n = Math.floor(Number(x));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo;
};
const sanitizeBasicsProgress = (raw: any): BasicsProgress | null => {
  if (!raw || typeof raw !== 'object' || !raw.topics || typeof raw.topics !== 'object') return null;
  const topics: Record<string, BasicsTopic> = {};
  for (const k of BASICS_TOPIC_KEYS) {
    const r = raw.topics[k];
    if (!r || typeof r !== 'object') continue;
    topics[k] = { lv: clampInt(r.lv, 1, 4), prog: clampInt(r.prog, 0, 5), stars: clampInt(r.stars, 0, 9999), ans: clampInt(r.ans, 0, 1e7), ok: clampInt(r.ok, 0, 1e7), first: clampInt(r.first, 0, 1e7) };
  }
  return { topics, points: clampInt(raw.points, 0, 1e9), answered: clampInt(raw.answered, 0, 1e9), correct: clampInt(raw.correct, 0, 1e9), first: clampInt(raw.first, 0, 1e9), best: clampInt(raw.best, 0, 1e9) };
};
const basicsTopicAhead = (a: BasicsTopic, b: BasicsTopic): boolean =>
  a.stars !== b.stars ? a.stars > b.stars : a.lv !== b.lv ? a.lv > b.lv : a.prog >= b.prog;
// מיזוג: לכל תחנה נשארת הגרסה המתקדמת יותר, כדי שאף מכשיר לא ימחק התקדמות של מכשיר אחר
const mergeBasicsProgress = (a: BasicsProgress | null, b: BasicsProgress | null): BasicsProgress | null => {
  if (!a) return b;
  if (!b) return a;
  const topics: Record<string, BasicsTopic> = {};
  for (const k of BASICS_TOPIC_KEYS) {
    const x = a.topics[k], y = b.topics[k];
    if (x && y) topics[k] = basicsTopicAhead(x, y) ? x : y;
    else if (x || y) topics[k] = (x || y) as BasicsTopic;
  }
  return { topics, points: Math.max(a.points, b.points), answered: Math.max(a.answered, b.answered), correct: Math.max(a.correct, b.correct), first: Math.max(a.first, b.first), best: Math.max(a.best, b.best) };
};
// תיבה מיוחדת: מחליפה את 1000 המטבעות הקבועים על כל תג. הסכום אקראי בין 900 ל-1,100 (בכפולות של 5)
const SPECIAL_CHEST_MIN = 900;
const SPECIAL_CHEST_MAX = 1100;
const rollSpecialChest = (): number => SPECIAL_CHEST_MIN + 5 * Math.floor(Math.random() * ((SPECIAL_CHEST_MAX - SPECIAL_CHEST_MIN) / 5 + 1));
const rollBasicsChest = (tier: number): number => {
  const c = BASICS_CHEST_TIERS[tier];
  const steps = Math.floor((c.max - c.min) / 5);
  return c.min + 5 * Math.floor(Math.random() * (steps + 1));
};

// ==========================================
// הזרקת מנועי עיצוב ורינדור מתמטי ישירות לראש העמוד
// ==========================================
if (typeof document !== 'undefined') {
  // 1. פונט Heebo נקי
  if (!document.getElementById('heebo-font')) {
    const linkFont = document.createElement('link');
    linkFont.id = 'heebo-font';
    linkFont.href = 'https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;700;900&display=swap';
    linkFont.rel = 'stylesheet';
    document.head.appendChild(linkFont);
  }

  // 2. מנוע העיצוב המלא של Tailwind CSS v4
  if (!document.getElementById('tailwind-cdn')) {
    const linkTailwind = document.createElement('script');
    linkTailwind.id = 'tailwind-cdn';
    linkTailwind.src = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4';
    document.head.appendChild(linkTailwind);
  }

  // 3. הסטייל (CSS) של מנוע המתמטיקה KaTeX
  if (!document.getElementById('katex-css')) {
    const linkKatex = document.createElement('link');
    linkKatex.id = 'katex-css';
    linkKatex.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';
    linkKatex.rel = 'stylesheet';
    document.head.appendChild(linkKatex);
  }

  // 4. הקוד (JS) של מנוע המתמטיקה KaTeX
  if (!document.getElementById('katex-js')) {
    const scriptKatex = document.createElement('script');
    scriptKatex.id = 'katex-js';
    scriptKatex.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js';
    document.head.appendChild(scriptKatex);
  }
  if (!document.getElementById('alpha-fullwidth-fix')) {
    const fullWidthStyle = document.createElement('style');
    fullWidthStyle.id = 'alpha-fullwidth-fix';
    fullWidthStyle.textContent = `
      html, body, #root {
        margin: 0;
        padding: 0;
        width: 100%;
        min-height: 100%;
      }
    `;
    document.head.appendChild(fullWidthStyle);
  }
}

// ==========================================
// הגדרות מערכת וסיסמאות - אלפא גדרה
// ==========================================


// ==========================================
// רכיב מערכת צירים דינמי ב-SVG עבור אלפא
// ==========================================
// ==========================================
// רכיב מערכת צירים דינמי ב-SVG עבור אלפא (משודרג)
// ==========================================
interface GraphLine {
  m: number;
  b: number;
  label?: string;
  color?: string;
}

interface CoordinateGridProps {
  points?: any[];
  lines?: GraphLine[];
}

function CoordinateGrid({ points, lines }: CoordinateGridProps) {
  const size = 300;
  const maxVal = 6;
  const convertX = (x: number) => (size / 2) + (x * (size / (maxVal * 2)));
  const convertY = (y: number) => (size / 2) - (y * (size / (maxVal * 2)));
  const ticks = [];
  for (let i = -maxVal; i <= maxVal; i++) {
    if (i !== 0) ticks.push(i);
  }

  // צבעים דיפולטיביים קבועים לישרים כדי שייראו טוב על ה-Dark Mode של אלפא
  const defaultColors = ["#38bdf8", "#f43f5e", "#10b981", "#fbbf24"];

  return (
    <div className="flex justify-center my-4">
      <div className="relative p-4 bg-slate-900 rounded-xl border border-slate-700 shadow-lg">
        {/* שינינו ל-overflow: hidden ישירות ב-style כדי לחתוך קווים בולטים */}
        <svg width={size} height={size} style={{ overflow: 'hidden' }}>
          {/* רשת (Grid Lines) */}
          {ticks.map((t) => (
            <g key={`grid-${t}`}>
              <line x1={convertX(t)} y1={0} x2={convertX(t)} y2={size} stroke="#334155" strokeWidth="0.5" strokeDasharray="2" />
              <line x1={0} y1={convertY(t)} x2={size} y2={convertY(t)} stroke="#334155" strokeWidth="0.5" strokeDasharray="2" />
            </g>
          ))}
          
          {/* צירים מרכזיים */}
          <line x1={0} y1={size / 2} x2={size} y2={size / 2} stroke="#94a3b8" strokeWidth="2" />
          <line x1={size / 2} y1={0} x2={size / 2} y2={size} stroke="#94a3b8" strokeWidth="2" />
          <path d={`M ${size - 5} ${size/2 - 4} l 6 4 l -6 4 z`} fill="#94a3b8" />
          <path d={`M ${size/2 - 4} 5 l 4 -6 l 4 6 z`} fill="#94a3b8" />
          <text x={size - 15} y={size / 2 + 20} fill="#94a3b8" fontSize="12" fontWeight="bold">X</text>
          <text x={size / 2 + 10} y={15} fill="#94a3b8" fontSize="12" fontWeight="bold">Y</text>
          
          {/* שנתות ומספרים על הצירים */}
          {ticks.map((t) => (
            <g key={`tick-${t}`}>
              <line x1={convertX(t)} y1={size / 2 - 4} x2={convertX(t)} y2={size / 2 + 4} stroke="#94a3b8" strokeWidth="1.5" />
              <text x={convertX(t)} y={size / 2 + 16} fill="#64748b" fontSize="10" textAnchor="middle">{t}</text>
              <line x1={size / 2 - 4} y1={convertY(t)} x2={size / 2 + 4} y2={convertY(t)} stroke="#94a3b8" strokeWidth="1.5" />
              <text x={size / 2 - 8} y={convertY(t) + 4} fill="#64748b" fontSize="10" textAnchor="end">{t}</text>
            </g>
          ))}
          <text x={size / 2 - 10} y={size / 2 + 14} fill="#64748b" fontSize="10">0</text>

          {/* ציור קווים ישרים (פונקציות קוויות) */}
          {lines && lines.map((line: any, idx: number) => {
            const x1 = -maxVal;
            const y1 = line.m * x1 + line.b;
            const x2 = maxVal;
            const y2 = line.m * x2 + line.b;

            const defaultColors = ["#38bdf8", "#f43f5e", "#10b981", "#fbbf24"];
            const lineColor = line.color || defaultColors[idx % defaultColors.length];

            // מציאת מיקום לאות (א,ב,ג) שנשאר בוודאות בתוך גבולות הגרף, גם בישרים תלולים או עם b גדול
            const LABEL_PAD = maxVal - 1; // שוליים קטנים מהקצה, כדי שהאות לא תיגע בגבול
            let labelX = 2;
            let labelY = line.m * labelX + line.b;

            // אם ה-Y יוצא מהתחום האנכי, נזיז את X לאורך אותו הישר עד שה-Y חוזר לתחום
            if (Math.abs(labelY) > LABEL_PAD && line.m !== 0) {
              const targetY = labelY > 0 ? LABEL_PAD : -LABEL_PAD;
              labelX = (targetY - line.b) / line.m;
              labelY = targetY;
            } else if (Math.abs(labelY) > LABEL_PAD) {
              // ישר אופקי (m=0) שכולו מחוץ לתחום - קורה רק אם b עצמו חורג, נהדק ישירות
              labelY = labelY > 0 ? LABEL_PAD : -LABEL_PAD;
            }

            // רשת ביטחון: אם ה-X שהתקבל עדיין חורג (קו כמעט אנכי), מהדקים גם אותו
            if (Math.abs(labelX) > LABEL_PAD) {
              labelX = labelX > 0 ? LABEL_PAD : -LABEL_PAD;
              labelY = Math.max(-LABEL_PAD, Math.min(LABEL_PAD, line.m * labelX + line.b));
            }

            return (
              <g key={`line-${idx}`}>
                <line 
                  x1={convertX(x1)} 
                  y1={convertY(y1)} 
                  x2={convertX(x2)} 
                  y2={convertY(y2)} 
                  stroke={lineColor} 
                  strokeWidth="3" 
                />
                {line.label && (
                  <g>
                    {/* עיגול רקע כהה כדי שהאותיות לא ייחתכו מהקווים */}
                    <circle cx={convertX(labelX)} cy={convertY(labelY)} r="11" fill="#0f172a" stroke={lineColor} strokeWidth="1" />
                    <text 
                      x={convertX(labelX)} 
                      y={convertY(labelY) + 4} 
                      fill={lineColor} 
                      fontSize="12" 
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {line.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* ציור נקודות בודדות */}
          {points && points.map((pt: any, idx: number) => (
            <g key={`pt-${idx}`}>
              <circle cx={convertX(pt.x)} cy={convertY(pt.y)} r="5" fill="#38bdf8" />
              <text x={convertX(pt.x) + 8} y={convertY(pt.y) - 8} fill="#38bdf8" fontSize="12" fontWeight="bold" textAnchor="start">
                {pt.label || `(${pt.x},${pt.y})`}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

interface QuestionItem {
  id: number;
  grade: string;
  topic: string;
  subTopic?: string;
  question: string;
  solution: string;
  difficulty: 'easy' | 'medium' | 'hard';
  correctAnswer: string;
  points?: any;
  numberLine?: NumberLineData; // חדש
  options?: string[];
}

interface ExamHistoryItem {
  question: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
}

// מאגר השאלות המלא (ריק - תדביק לפה את השאלות שלך כרגיל)
const QUESTIONS_DATA: QuestionItem[] = RAW_QUESTIONS as QuestionItem[];
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

QUESTIONS_DATA.forEach(q => {
  if (q.options && q.options.length > 2) {
    q.options = seededShuffle(q.options, q.id);
  }
});
console.log("ערבוב פעיל ✅", QUESTIONS_DATA.filter(q => q.options && q.options.length === 4 && q.options[0] === q.correctAnswer).length, "שאלות עם תשובה נכונה ראשונה");
// ==========================================
// רכיב להצגת כתיב מתמטי חכם ומרונדר (KaTeX)
// ==========================================
function MathText({ text }: { text: string }) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const checkKatex = setInterval(() => {
      if ((window as any).katex) {
        setReady(true);
        clearInterval(checkKatex);
      }
    }, 100);
    return () => clearInterval(checkKatex);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const katex = (window as any).katex;
    if (!katex) { containerRef.current.textContent = text; return; }
    
    const parts = text.split('$');
    containerRef.current.innerHTML = '';
    
    parts.forEach((part, index) => {
      if (index % 2 === 1) {
        const span = document.createElement('span');
        span.style.direction = 'ltr';
        span.style.display = 'inline-block';
        span.className = 'font-sans whitespace-nowrap px-1';
        try { 
          katex.render(part, span, { throwOnError: false, displayMode: false }); 
          containerRef.current?.appendChild(span); 
        } catch (e) { 
          const errorSpan = document.createElement('span'); 
          errorSpan.textContent = '$' + part + '$'; 
          containerRef.current?.appendChild(errorSpan); 
        }
      } else if (part) {
        const textSpan = document.createElement('span');
        textSpan.textContent = part;
        containerRef.current?.appendChild(textSpan);
      }
    });
  }, [text, ready]);

  return <span ref={containerRef} dir="rtl" className="inline-block align-middle" />;
}

// ==========================================
// רכיב שמכווץ אוטומטית את גודל התרגיל המתמטי
// כך שיכנס בשורה אחת בדיוק לפי הרוחב הזמין,
// בלי חיתוך ובלי גלילה אופקית
// ==========================================
function AutoFitMath({ text }: { text: string }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1);

  useEffect(() => {
    const fitToWidth = () => {
      const outer = outerRef.current;
      const measure = measureRef.current;
      if (!outer || !measure) return;

      const availableWidth = outer.clientWidth;
      const naturalWidth = measure.scrollWidth;

      if (availableWidth > 0 && naturalWidth > availableWidth) {
        const nextScale = Math.max((availableWidth / naturalWidth) * 0.96, 0.35);
        setScale(nextScale);
      } else {
        setScale(1);
      }
    };

    // מדידה ראשונית (למקרה ש-KaTeX כבר נטען מקודם)
    fitToWidth();
    const rafIds = [
      requestAnimationFrame(fitToWidth),
      requestAnimationFrame(() => requestAnimationFrame(fitToWidth)),
    ];
    const timeouts = [setTimeout(fitToWidth, 150), setTimeout(fitToWidth, 400), setTimeout(fitToWidth, 800)];

    // עוקב אחרי הזרקת ה-HTML של KaTeX בתוך תיבת המדידה ומודד מחדש בכל שינוי
    const mutationObserver = new MutationObserver(() => fitToWidth());
    if (measureRef.current) {
      mutationObserver.observe(measureRef.current, { childList: true, subtree: true, characterData: true });
    }

    // עוקב אחרי שינויי רוחב של מיכל החוץ (סיבוב מסך, שינוי גודל חלון)
    const resizeObserver = new ResizeObserver(() => fitToWidth());
    if (outerRef.current) resizeObserver.observe(outerRef.current);

    window.addEventListener('resize', fitToWidth);
    return () => {
      rafIds.forEach(cancelAnimationFrame);
      timeouts.forEach(clearTimeout);
      mutationObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('resize', fitToWidth);
    };
  }, [text]);

  return (
    <div ref={outerRef} className="w-full overflow-hidden flex justify-center relative">
      {/* תיבת מדידה: זהה לתוכן המוצג, ברוחב טבעי מלא (scale 1), משמשת רק לחישוב הרוחב האמיתי */}
      <div
        ref={measureRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          visibility: 'hidden',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          top: 0,
          left: 0,
        }}
      >
        <MathText text={text} />
      </div>
      {/* תיבת התצוגה בפועל, מכווצת לפי הסקייל שחושב מהמדידה */}
      <div
        ref={innerRef}
        style={{ transform: `scale(${scale})`, transformOrigin: 'center center', whiteSpace: 'nowrap' }}
      >
        <MathText text={text} />
      </div>
    </div>
  );
}

// ==========================================
// הקומפוננטה המרכזית - האפליקציה של אלפא
// ==========================================
// ==========================================
// משחקים: סבב מהירות והישרדות
// ==========================================
const GAME_DAILY_COIN_CAP = 200; // תקרת מטבעות יומית מכל המשחקים ביחד
const SPEED_SECONDS = 100;
const SPEED_STREAK_BONUS_EVERY = 5; // כל כמה תשובות נכונות ברצף מתווספות שניות
const SPEED_STREAK_BONUS_MS = 3000;
const SPEED_WRONG_PENALTY_MS = 3000;
// מטבעות לפי ניקוד: בסבב מהירות מטבע לכל תשובה נכונה, ומהתשובה ה-14 ואילך 2. בהישרדות 2 לתשובה, ומהתשובה ה-5 ואילך 3
const SPEED_BOOST_AFTER = 13;
const SURVIVAL_BOOST_FROM = 5;
const TARGET_COINS_PER_LEVEL = 3;
const TF_BOOST_AFTER = 15;
const BOOST2_AFTER = 8; // מצא את הטעות וקו המספרים: 2 מטבעות לכל הצלחה, ומההצלחה התשיעית 3
const gameCoinsForScore = (game: GameKey, score: number): number => {
  if (game === 'target') return score * TARGET_COINS_PER_LEVEL;
  if (game === 'mistake' || game === 'numline') return Math.min(score, BOOST2_AFTER) * 2 + Math.max(0, score - BOOST2_AFTER) * 3;
  if (game === 'tf') return Math.min(score, TF_BOOST_AFTER) + Math.max(0, score - TF_BOOST_AFTER) * 2;
  if (game === 'speed') return Math.min(score, SPEED_BOOST_AFTER) + Math.max(0, score - SPEED_BOOST_AFTER) * 2;
  return Math.min(score, SURVIVAL_BOOST_FROM - 1) * 2 + Math.max(0, score - (SURVIVAL_BOOST_FROM - 1)) * 3;
};
const SURVIVAL_HEARTS = 3;
const SURVIVAL_HEART_BACK_EVERY = 8; // כל כמה תשובות נכונות ברצף חוזר לב אחד (עד המקסימום)

type GameStats = { speed: number; survival: number; target: number; tf: number; mistake: number; numline: number; dayDate: string; dayCoins: number; plays: number };
const EMPTY_GAME_STATS: GameStats = { speed: 0, survival: 0, target: 0, tf: 0, mistake: 0, numline: 0, dayDate: '', dayCoins: 0, plays: 0 };
const normalizeGameStats = (raw: any): GameStats => {
  const n = (v: any) => Math.max(0, Math.floor(Number(v) || 0));
  if (!raw || typeof raw !== 'object') return EMPTY_GAME_STATS;
  return { speed: n(raw.speed), survival: n(raw.survival), target: n(raw.target), tf: n(raw.tf), mistake: n(raw.mistake), numline: n(raw.numline), dayDate: typeof raw.dayDate === 'string' ? raw.dayDate : '', dayCoins: n(raw.dayCoins), plays: n(raw.plays) };
};
const mergeGameStats = (a: GameStats, b: GameStats): GameStats => {
  const later = a.dayDate > b.dayDate ? a : b.dayDate > a.dayDate ? b : null;
  return {
    speed: Math.max(a.speed, b.speed),
    survival: Math.max(a.survival, b.survival),
    target: Math.max(a.target, b.target),
    tf: Math.max(a.tf, b.tf),
    mistake: Math.max(a.mistake, b.mistake),
    numline: Math.max(a.numline, b.numline),
    plays: Math.max(a.plays, b.plays),
    dayDate: later ? later.dayDate : a.dayDate,
    dayCoins: later ? later.dayCoins : Math.max(a.dayCoins, b.dayCoins),
  };
};
type GameResult = { coins: number; newBest: boolean; prevBest: number; capLeft: number; chest?: ChestQueueItem };

interface SpeedQ { text: string; options: string[]; answer: string; math: boolean }
const gRnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const gShuffle = <T,>(arr: T[]): T[] => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gGcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gGcd(b, a % b));
const fracTex = (n: number, d: number) => (d === 1 ? String(n) : `$\\frac{${n}}{${d}}$`);

function numberOptions(ans: number): string[] {
  const cand = [ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans - 2, ans + 5, ans - 5, ans + gRnd(3, 9), ans - gRnd(3, 9), ans + 100, ans - 100]
    .filter(v => v !== ans && v >= 0);
  const uniq = Array.from(new Set(cand));
  const picked = gShuffle(uniq).slice(0, 3);
  while (picked.length < 3) { const v = ans + picked.length + 3; if (!picked.includes(v) && v !== ans) picked.push(v); }
  return gShuffle([ans, ...picked]).map(String);
}

function genSpeedQuestion(level: number): SpeedQ {
  const kinds: string[][] = [
    ['add', 'add', 'sub', 'mul'],
    ['add', 'sub', 'mul', 'div'],
    ['add', 'sub', 'mul', 'div', 'frac'],
    ['add', 'sub', 'mul', 'div', 'frac', 'frac'],
  ];
  const L = Math.max(0, Math.min(3, level));
  const kind = kinds[L][gRnd(0, kinds[L].length - 1)];
  if (kind === 'add') {
    const [a, b] = [[gRnd(3, 12), gRnd(3, 9)], [gRnd(12, 60), gRnd(11, 39)], [gRnd(40, 99), gRnd(30, 99)], [gRnd(100, 350), gRnd(40, 199)]][L];
    return { text: `${a} + ${b}`, answer: String(a + b), options: numberOptions(a + b), math: false };
  }
  if (kind === 'sub') {
    let a = [gRnd(10, 20), gRnd(30, 90), gRnd(80, 170), gRnd(200, 500)][L];
    const b = [gRnd(3, 9), gRnd(11, 29), gRnd(30, 79), gRnd(40, 199)][L];
    if (a <= b) a = b + gRnd(3, 20);
    return { text: `${a} − ${b}`, answer: String(a - b), options: numberOptions(a - b), math: false };
  }
  if (kind === 'mul') {
    const [a, b] = [[gRnd(2, 5), gRnd(2, 9)], [gRnd(6, 9), gRnd(6, 9)], [gRnd(11, 15), gRnd(3, 9)], [gRnd(12, 25), gRnd(4, 9)]][L];
    return { text: `${a} × ${b}`, answer: String(a * b), options: numberOptions(a * b), math: false };
  }
  if (kind === 'div') {
    const [b, q] = [[gRnd(2, 5), gRnd(2, 9)], [gRnd(3, 9), gRnd(3, 9)], [gRnd(4, 12), gRnd(5, 12)], [gRnd(6, 15), gRnd(8, 16)]][L];
    return { text: `${b * q} ÷ ${b}`, answer: String(q), options: numberOptions(q), math: false };
  }
  // כפל שברים
  const maxD = L >= 3 ? 8 : 5;
  const d1 = gRnd(2, maxD), d2 = gRnd(2, maxD);
  const n1 = gRnd(1, d1 - 1), n2 = gRnd(1, d2 - 1);
  const g = gGcd(n1 * n2, d1 * d2);
  const pn = (n1 * n2) / g, pd = (d1 * d2) / g;
  const key = (n: number, d: number) => { const k = gGcd(n, d) || 1; return `${n / k}/${d / k}`; };
  const used = new Set([key(pn, pd)]);
  const dist: [number, number][] = [];
  const tryAdd = (n: number, d: number) => {
    if (n <= 0 || d <= 0) return;
    const k = gGcd(n, d) || 1; const nn = n / k, dd = d / k;
    const kk = `${nn}/${dd}`;
    if (used.has(kk) || dist.length >= 3) return;
    used.add(kk); dist.push([nn, dd]);
  };
  tryAdd(n1 + n2, d1 + d2);
  tryAdd(n1 * n2, d1 + d2);
  tryAdd(n1 * d2, d1 * n2);
  tryAdd(pn + 1, pd);
  tryAdd(pn, pd + 1);
  tryAdd(pn + 1, pd + 1);
  let extra = 2;
  while (dist.length < 3) { tryAdd(pn + extra, pd + extra - 1); extra++; }
  const opts = gShuffle([[pn, pd] as [number, number], ...dist]).map(([n, d]) => fracTex(n, d));
  return { text: `$\\frac{${n1}}{${d1}}\\times\\frac{${n2}}{${d2}}$`, answer: fracTex(pn, pd), options: opts, math: true };
}

function GameShell({ title, onExit, children, inProgress, onPause, onResume }: { title: string; onExit: () => void; children: React.ReactNode; inProgress?: boolean; onPause?: () => void; onResume?: () => void }) {
  const [askExit, setAskExit] = useState<boolean>(false);
  const tryExit = () => { if (inProgress) { setAskExit(true); onPause?.(); } else onExit(); };
  const keepPlaying = () => { setAskExit(false); onResume?.(); };
  return (
    <div className="animate-fadeIn pt-2 max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-black text-white">{title}</h2>
        <button type="button" onClick={tryExit} className="text-sm font-bold text-slate-300 bg-white/10 hover:bg-white/15 border border-white/10 rounded-xl px-4 py-2 cursor-pointer">חזרה למשחקים</button>
      </div>
      {children}
      {askExit && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-5 bg-black/80" role="dialog" aria-modal="true" aria-label="יציאה מהמשחק" dir="rtl">
          <div className="w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-amber-400/40 rounded-[2rem] p-6 text-center">
            <div className="text-4xl mb-2">🚪</div>
            <h3 className="text-xl font-black text-white mb-2">לצאת מהמשחק?</h3>
            <p className="text-slate-300 text-sm leading-relaxed mb-5">אם תצא עכשיו, לא תקבל פרס על המשחק הזה: לא מטבעות, לא תיבה ולא שיא חדש.</p>
            <div className="flex gap-3">
              <button type="button" data-no-sound onClick={keepPlaying} className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black py-3 rounded-xl cursor-pointer">המשך לשחק</button>
              <button type="button" data-no-sound onClick={onExit} className="flex-1 bg-white/10 hover:bg-white/15 text-slate-200 font-bold py-3 rounded-xl cursor-pointer">יציאה בלי פרס</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function GameChestButton({ item, onOpen }: { item: ChestQueueItem; onOpen: (item: ChestQueueItem) => void }) {
  const [opened, setOpened] = useState<boolean>(false);
  return (
    <button type="button" disabled={opened} onClick={() => { setOpened(true); onOpen(item); }} className="w-full mb-5 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900 font-black text-lg py-3.5 rounded-2xl cursor-pointer disabled:opacity-60 animate-pulse">
      {opened ? 'התיבה נפתחה' : '🎁 זכית בתיבה! לחץ לפתיחה'}
    </button>
  );
}

function SpeedRound({ best, capLeft, onFinish, openChest, onExit }: { best: number; capLeft: number; onFinish: (score: number) => GameResult; openChest: (item: ChestQueueItem) => void; onExit: () => void }) {
  const [phase, setPhase] = useState<'ready' | 'count' | 'play' | 'done'>('ready');
  const [count, setCount] = useState<number>(3);
  const [leftMs, setLeftMs] = useState<number>(SPEED_SECONDS * 1000);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [q, setQ] = useState<SpeedQ | null>(null);
  const [flash, setFlash] = useState<'ok' | 'bad' | 'bonus' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const endRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);
  const pauseStartRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const streakRef = useRef<number>(0);
  const lastTextRef = useRef<string>('');
  const doneRef = useRef<boolean>(false);
  const flashTimer = useRef<number | undefined>(undefined);

  const nextQuestion = (sc: number) => {
    const level = sc < 5 ? 0 : sc < 12 ? 1 : sc < 20 ? 2 : 3;
    let nq = genSpeedQuestion(level);
    for (let i = 0; i < 4 && nq.text === lastTextRef.current; i++) nq = genSpeedQuestion(level);
    lastTextRef.current = nq.text;
    setQ(nq);
  };

  const start = () => {
    scoreRef.current = 0; streakRef.current = 0; doneRef.current = false; lastTextRef.current = ''; pausedRef.current = false;
    setScore(0); setStreak(0); setResult(null); setFlash(null);
    setPhase('count'); setCount(3);
  };

  useEffect(() => {
    if (phase !== 'count') return;
    TourAudio.countdown(3);
    let n = 3;
    const id = window.setInterval(() => {
      n -= 1;
      if (n <= 0) {
        window.clearInterval(id);
        endRef.current = Date.now() + SPEED_SECONDS * 1000;
        setLeftMs(SPEED_SECONDS * 1000);
        nextQuestion(0);
        TourAudio.pling();
        setPhase('play');
      } else { setCount(n); TourAudio.countdown(n); }
    }, 800);
    return () => window.clearInterval(id);
  }, [phase]);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const res = onFinish(scoreRef.current);
    setResult(res);
    setPhase('done');
    if (res.newBest) TourAudio.victory(); else TourAudio.fanfare();
  };

  useEffect(() => {
    if (phase !== 'play') return;
    TourAudio.startMusic('battle');
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      const left = endRef.current - Date.now();
      if (left <= 0) { setLeftMs(0); window.clearInterval(id); finish(); return; }
      setLeftMs(left);
    }, 100);
    return () => { window.clearInterval(id); TourAudio.stopMusic(); };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'play') return;
    TourAudio.setMusicLevel(Math.min(4, Math.floor(score / 6)));
  }, [score, phase]);

  const secLeft = Math.ceil(leftMs / 1000);
  useEffect(() => {
    if (phase === 'play' && secLeft <= 5 && secLeft > 0) TourAudio.tick();
  }, [secLeft, phase]);

  useEffect(() => () => { if (flashTimer.current) window.clearTimeout(flashTimer.current); }, []);

  const showFlash = (f: 'ok' | 'bad' | 'bonus') => {
    setFlash(f);
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 350);
  };

  const pick = (opt: string) => {
    if (phase !== 'play' || !q || doneRef.current || pausedRef.current) return;
    if (opt === q.answer) {
      const sc = scoreRef.current + 1;
      const st = streakRef.current + 1;
      scoreRef.current = sc; streakRef.current = st;
      setScore(sc); setStreak(st);
      TourAudio.good();
      if (st % SPEED_STREAK_BONUS_EVERY === 0) {
        endRef.current += SPEED_STREAK_BONUS_MS;
        window.setTimeout(() => TourAudio.sparkle(), 120);
        showFlash('bonus');
      } else showFlash('ok');
      nextQuestion(sc);
    } else {
      streakRef.current = 0; setStreak(0);
      endRef.current -= SPEED_WRONG_PENALTY_MS;
      TourAudio.oops();
      showFlash('bad');
      nextQuestion(scoreRef.current);
    }
  };

  const pct = Math.max(0, Math.min(100, (leftMs / (SPEED_SECONDS * 1000)) * 100));
  const lowTime = secLeft <= 10;

  return (
    <GameShell title="⚡ סבב מהירות" onExit={onExit} inProgress={phase === 'play'} onPause={() => { pausedRef.current = true; pauseStartRef.current = Date.now(); }} onResume={() => { if (pausedRef.current) { endRef.current += Date.now() - pauseStartRef.current; pausedRef.current = false; } }}>
      {phase === 'ready' && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <p className="text-slate-200 mb-4 leading-relaxed">יש לך <b>{SPEED_SECONDS} שניות</b> לפתור כמה שיותר תרגילים. התרגילים נהיים קשים בהדרגה.</p>
          <ul className="text-sm text-slate-400 space-y-1 mb-5">
            <li>כל {SPEED_STREAK_BONUS_EVERY} תשובות נכונות ברצף: +{SPEED_STREAK_BONUS_MS / 1000} שניות</li>
            <li>טעות: −{SPEED_WRONG_PENALTY_MS / 1000} שניות ואיפוס הרצף</li>
          </ul>
          <p className="text-cyan-300 font-bold mb-1">השיא שלך: {best}</p>
          <p className="text-slate-500 text-xs mb-2">{capLeft > 0 ? `נשארו ${capLeft} מטבעות לצבירה היום` : 'הגעת לתקרת המטבעות להיום, אבל אפשר להמשיך לשחק על שיאים'}</p>
          <p className="text-amber-300/90 text-xs mb-1">🎁 {GAME_CHEST_MIN.speed} תרגילים ומעלה מזכים בתיבה (עד {GAME_CHEST_MAX_PER_DAY} ביום)</p>
          <p className="text-amber-300/90 text-xs mb-5">מטבע לכל תשובה נכונה, ומהתשובה ה-{SPEED_BOOST_AFTER + 1} ואילך 2 מטבעות</p>
          <button type="button" onClick={start} className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-black text-lg py-4 rounded-2xl cursor-pointer">התחל</button>
        </div>
      )}

      {phase === 'count' && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-10 text-center">
          <div className="text-8xl font-black text-cyan-300" dir="ltr">{count}</div>
          <p className="text-slate-400 mt-3">תתכונן...</p>
        </div>
      )}

      {phase === 'play' && q && (
        <div className={`rounded-3xl p-4 border transition-colors ${flash === 'bad' ? 'bg-red-500/10 border-red-400/50' : flash === 'bonus' ? 'bg-amber-400/10 border-amber-300/60' : flash === 'ok' ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-white/[0.04] border-white/10'}`}>
          <div className="flex items-center justify-between mb-2 text-sm font-black">
            <span className="text-white">ניקוד: {score}</span>
            <span className={lowTime ? 'text-red-300' : 'text-cyan-300'} dir="ltr">{secLeft}s</span>
            <span className="text-amber-300">{streak >= 2 ? `🔥 ${streak} ברצף` : ' '}</span>
          </div>
          <div className="h-2 rounded-full bg-black/50 overflow-hidden mb-5">
            <div className={`h-full ${lowTime ? 'bg-red-400' : 'bg-cyan-400'}`} style={{ width: `${pct}%`, transition: 'width 0.1s linear' }} />
          </div>
          <div className="bg-black/50 border border-white/10 rounded-2xl py-8 text-center mb-4" dir="ltr">
            {q.math ? (
              <div className="text-3xl md:text-4xl text-cyan-200 font-black"><MathText text={q.text} /></div>
            ) : (
              <div className="text-5xl font-black text-white">{q.text} <span className="text-slate-500">=</span> ?</div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {q.options.map((opt, i) => (
              <button
                key={`${q.text}-${i}`}
                type="button"
                data-no-sound
                onClick={() => pick(opt)}
                className="bg-white/10 hover:bg-cyan-500/20 active:scale-95 border border-white/15 text-white font-black text-2xl py-5 rounded-2xl transition-all cursor-pointer"
              >
                {q.math ? <MathText text={opt} /> : <span dir="ltr">{opt}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'done' && result && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <div className="text-5xl mb-2">{result.newBest ? '🏆' : '⏱️'}</div>
          <h3 className="text-2xl font-black text-white mb-1">{result.newBest ? 'שיא חדש!' : 'הזמן נגמר'}</h3>
          <p className="text-slate-300 mb-4">פתרת נכון <b className="text-cyan-300 text-2xl">{score}</b> תרגילים</p>
          <p className="text-slate-400 text-sm mb-4">השיא שלך: {Math.max(best, score)}{result.newBest && result.prevBest > 0 ? ` (קודם ${result.prevBest})` : ''}</p>
          <div className="bg-amber-400/10 border border-amber-400/40 rounded-2xl p-4 mb-5">
            {result.coins > 0 ? (
              <p className="font-black text-2xl text-amber-300" dir="ltr">+<CountUp value={result.coins} fromZero sound="always" /> <CoinIcon /></p>
            ) : (
              <p className="text-slate-300 text-sm">{result.capLeft <= 0 ? 'הגעת לתקרת המטבעות להיום. מחר מתחדש.' : 'הפעם לא נצברו מטבעות. כל תשובה או רמה שנפתרת מוסיפה מטבעות.'}</p>
            )}
            {result.coins > 0 && <p className="text-slate-500 text-xs mt-1">{result.capLeft > 0 ? `נשארו ${result.capLeft} מטבעות לצבירה היום` : 'זו הייתה התקרה להיום'}</p>}
          </div>
          {result.chest && <GameChestButton item={result.chest} onOpen={openChest} />}
          <div className="flex gap-3">
            <button type="button" onClick={onExit} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl cursor-pointer">חזרה</button>
            <button type="button" onClick={start} className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-black py-3 rounded-xl cursor-pointer">שחק שוב</button>
          </div>
        </div>
      )}
    </GameShell>
  );
}

const SURVIVAL_EXCLUDED_TOPICS = ['מערכת צירים', 'פונקציה קווית'];
const survivalUsable = (q: QuestionItem) => !q.points && !q.numberLine && !SURVIVAL_EXCLUDED_TOPICS.includes(q.topic);

function SurvivalGame({ initialGrade, best, capLeft, onFinish, openChest, onExit }: { initialGrade: string; best: number; capLeft: number; onFinish: (score: number) => GameResult; openChest: (item: ChestQueueItem) => void; onExit: () => void }) {
  const [grade, setGrade] = useState<string>(initialGrade);
  const [phase, setPhase] = useState<'pick' | 'play' | 'done'>('pick');
  const [topics, setTopics] = useState<string[]>([]);
  const [hearts, setHearts] = useState<number>(SURVIVAL_HEARTS);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [q, setQ] = useState<QuestionItem | null>(null);
  const [typed, setTyped] = useState<string>('');
  const [answered, setAnswered] = useState<{ picked: string; ok: boolean } | null>(null);
  const [showSol, setShowSol] = useState<boolean>(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const seenRef = useRef<number[]>([]);
  const scoreRef = useRef<number>(0);
  const doneRef = useRef<boolean>(false);
  const advanceTimer = useRef<number | undefined>(undefined);

  const grades = Array.from(new Set(QUESTIONS_DATA.map(x => x.grade)));
  const topicList = grade
    ? Array.from(new Set(QUESTIONS_DATA.filter(x => x.grade === grade && survivalUsable(x)).map(x => x.topic)))
        .filter(t => QUESTIONS_DATA.filter(x => x.grade === grade && x.topic === t && survivalUsable(x)).length >= 8)
    : [];

  useEffect(() => () => { if (advanceTimer.current) window.clearTimeout(advanceTimer.current); }, []);

  const toggleTopic = (t: string) => setTopics(prev => (prev.includes(t) ? prev.filter(x => x !== t) : prev.length >= 3 ? prev : [...prev, t]));

  const pickQuestion = (sc: number) => {
    const pool = QUESTIONS_DATA.filter(x => x.grade === grade && topics.includes(x.topic) && survivalUsable(x));
    const want: Array<'easy' | 'medium' | 'hard'> = sc < 4 ? ['easy', 'medium', 'hard'] : sc < 9 ? ['medium', 'easy', 'hard'] : ['hard', 'medium', 'easy'];
    let fresh = pool.filter(x => !seenRef.current.includes(x.id));
    if (fresh.length === 0) { seenRef.current = []; fresh = pool; }
    let chosen: QuestionItem | undefined;
    for (const d of want) {
      const c = fresh.filter(x => x.difficulty === d);
      if (c.length) { chosen = c[Math.floor(Math.random() * c.length)]; break; }
    }
    if (!chosen) chosen = fresh[Math.floor(Math.random() * fresh.length)];
    seenRef.current.push(chosen.id);
    setQ(chosen); setTyped(''); setAnswered(null); setShowSol(false);
  };

  const start = () => {
    seenRef.current = []; scoreRef.current = 0; doneRef.current = false;
    setHearts(SURVIVAL_HEARTS); setScore(0); setStreak(0); setResult(null);
    pickQuestion(0);
    setPhase('play');
    TourAudio.pling();
  };

  const endGame = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const res = onFinish(scoreRef.current);
    setResult(res);
    setPhase('done');
    if (res.newBest) TourAudio.victory(); else TourAudio.lose();
  };

  const submit = (value: string) => {
    if (!q || answered) return;
    const ok = value.trim() === q.correctAnswer.trim();
    setAnswered({ picked: value, ok });
    if (ok) {
      const sc = scoreRef.current + 1;
      scoreRef.current = sc; setScore(sc);
      const st = streak + 1; setStreak(st);
      TourAudio.good();
      if (st % SURVIVAL_HEART_BACK_EVERY === 0 && hearts < SURVIVAL_HEARTS) { setHearts(h => Math.min(SURVIVAL_HEARTS, h + 1)); window.setTimeout(() => TourAudio.sparkle(), 150); }
      advanceTimer.current = window.setTimeout(() => pickQuestion(sc), 800);
    } else {
      setStreak(0);
      setHearts(h => h - 1);
      TourAudio.oops();
    }
  };

  const continueAfterWrong = () => {
    if (hearts <= 0) { endGame(); return; }
    pickQuestion(scoreRef.current);
  };

  return (
    <GameShell title="❤️ הישרדות" onExit={onExit} inProgress={phase === 'play'}>
      {phase === 'pick' && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-5">
          <p className="text-slate-200 mb-3 leading-relaxed text-center">יש לך <b>3 לבבות</b>. כל טעות לוקחת לב, והשאלות נהיות קשות. כל {SURVIVAL_HEART_BACK_EVERY} תשובות נכונות ברצף מחזירות לב. בחר <b>3 נושאים</b> לתרגול:</p>
          <p className="text-cyan-300 font-bold text-center mb-1">השיא שלך: {best}</p>
          <p className="text-slate-500 text-xs text-center mb-1">{capLeft > 0 ? `נשארו ${capLeft} מטבעות לצבירה היום` : 'הגעת לתקרת המטבעות להיום, אבל אפשר להמשיך לשחק על שיאים'}</p>
          <p className="text-amber-300/90 text-xs text-center mb-1">🎁 {GAME_CHEST_MIN.survival} תשובות נכונות ומעלה מזכות בתיבה (עד {GAME_CHEST_MAX_PER_DAY} ביום)</p>
          <p className="text-amber-300/90 text-xs text-center mb-4">2 מטבעות לתשובה נכונה, ומהתשובה ה-{SURVIVAL_BOOST_FROM} ואילך 3 מטבעות</p>
          <div className="mb-4">
            <p className="text-xs text-slate-400 mb-2">כיתה</p>
            <div className="flex flex-wrap gap-2">
              {grades.map(g => (
                <button key={g} type="button" onClick={() => { setGrade(g); setTopics([]); }} className={`px-4 py-2 rounded-xl border text-sm font-bold cursor-pointer ${grade === g ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100' : 'bg-white/5 border-white/10 text-slate-300'}`}>{g}</button>
              ))}
            </div>
          </div>
          {grade && (
            <div className="mb-5">
              <p className="text-xs text-slate-400 mb-2">נושאים ({topics.length}/3)</p>
              <div className="flex flex-wrap gap-2">
                {topicList.map(t => (
                  <button key={t} type="button" data-no-sound onClick={() => toggleTopic(t)} className={`px-3 py-2 rounded-xl border text-sm font-bold cursor-pointer ${topics.includes(t) ? 'bg-rose-500/25 border-rose-400/60 text-rose-100' : 'bg-white/5 border-white/10 text-slate-300'}`}>{t}</button>
                ))}
              </div>
            </div>
          )}
          <button type="button" onClick={() => { if (topics.length === 3) start(); }} className={`w-full font-black text-lg py-4 rounded-2xl ${topics.length === 3 ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white cursor-pointer' : 'bg-white/10 text-slate-400 cursor-pointer'}`}>
            {topics.length === 3 ? 'התחל' : `בחר עוד ${3 - topics.length} נושאים`}
          </button>
        </div>
      )}

      {phase === 'play' && q && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-4">
          <div className="flex items-center justify-between mb-4 text-sm font-black">
            <span className="text-white">ניקוד: {score}</span>
            <span className="text-lg tracking-wider" aria-label={`${hearts} לבבות`}>{Array.from({ length: SURVIVAL_HEARTS }).map((_, i) => (<span key={i} style={{ opacity: i < hearts ? 1 : 0.2 }}>❤️</span>))}</span>
            <span className="text-amber-300">{streak >= 2 ? `🔥 ${streak}` : ' '}</span>
          </div>
          <p className="text-xs text-slate-500 text-center mb-2">{q.topic}</p>
          <div className="bg-black/50 border border-white/10 rounded-2xl p-4 mb-4 text-white font-bold text-center">
            {q.question.split('$')[0] && <div className="mb-2 text-base leading-relaxed"><MathText text={q.question.split('$')[0]} /></div>}
            {q.question.includes('$') && <div dir="ltr" className="text-cyan-200 text-2xl"><AutoFitMath text={`$${q.question.split('$')[1]}$`} /></div>}
          </div>

          {q.options && q.options.length > 0 ? (
            <div className="grid grid-cols-1 gap-2">
              {q.options.map((opt, i) => {
                const isPicked = answered?.picked === opt;
                const isRight = !!answered && opt.trim() === q.correctAnswer.trim();
                return (
                  <button key={i} type="button" data-no-sound disabled={!!answered} onClick={() => submit(opt)}
                    className={`w-full text-right px-5 py-3.5 rounded-xl border font-bold transition-all cursor-pointer ${isRight ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100' : isPicked ? 'bg-red-500/20 border-red-400/60 text-red-100' : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'}`}>
                    <MathText text={opt} />
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); if (typed.trim()) submit(typed); }} className="flex gap-2">
              <input type="text" value={typed} disabled={!!answered} onChange={(e) => setTyped(e.target.value)} placeholder="הקלד תשובה..." className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-center text-xl text-white focus:outline-none focus:ring-2 focus:ring-rose-400/50 disabled:opacity-50" />
              <button type="submit" disabled={!!answered} className="bg-gradient-to-r from-rose-500 to-orange-500 text-white font-black px-5 rounded-xl cursor-pointer disabled:opacity-50">בדוק</button>
            </form>
          )}

          {answered && !answered.ok && (
            <div className="mt-4 bg-red-500/10 border border-red-400/30 rounded-2xl p-4 text-center">
              <p className="text-red-200 font-black mb-1">טעות, איבדת לב</p>
              <p className="text-slate-200 text-sm mb-3">התשובה הנכונה: <b><MathText text={q.correctAnswer} /></b></p>
              {showSol && q.solution && <div className="text-slate-300 text-sm text-right bg-black/40 rounded-xl p-3 mb-3 leading-relaxed"><MathText text={q.solution} /></div>}
              <div className="flex gap-2">
                {q.solution && !showSol && <button type="button" onClick={() => setShowSol(true)} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-2.5 rounded-xl cursor-pointer">הצג פתרון</button>}
                <button type="button" onClick={continueAfterWrong} className="flex-1 bg-gradient-to-r from-rose-500 to-orange-500 text-white font-black py-2.5 rounded-xl cursor-pointer">{hearts <= 0 ? 'סיום' : 'המשך'}</button>
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'done' && result && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <div className="text-5xl mb-2">{result.newBest ? '🏆' : '💔'}</div>
          <h3 className="text-2xl font-black text-white mb-1">{result.newBest ? 'שיא חדש!' : 'נגמרו הלבבות'}</h3>
          <p className="text-slate-300 mb-4">ענית נכון על <b className="text-rose-300 text-2xl">{score}</b> שאלות</p>
          <p className="text-slate-400 text-sm mb-4">השיא שלך: {Math.max(best, score)}{result.newBest && result.prevBest > 0 ? ` (קודם ${result.prevBest})` : ''}</p>
          <div className="bg-amber-400/10 border border-amber-400/40 rounded-2xl p-4 mb-5">
            {result.coins > 0 ? (
              <p className="font-black text-2xl text-amber-300" dir="ltr">+<CountUp value={result.coins} fromZero sound="always" /> <CoinIcon /></p>
            ) : (
              <p className="text-slate-300 text-sm">{result.capLeft <= 0 ? 'הגעת לתקרת המטבעות להיום. מחר מתחדש.' : 'הפעם לא נצברו מטבעות. כל תשובה או רמה שנפתרת מוסיפה מטבעות.'}</p>
            )}
            {result.coins > 0 && <p className="text-slate-500 text-xs mt-1">{result.capLeft > 0 ? `נשארו ${result.capLeft} מטבעות לצבירה היום` : 'זו הייתה התקרה להיום'}</p>}
          </div>
          {result.chest && <GameChestButton item={result.chest} onOpen={openChest} />}
          <div className="flex gap-3">
            <button type="button" onClick={onExit} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl cursor-pointer">חזרה</button>
            <button type="button" onClick={() => { setPhase('pick'); setTopics([]); }} className="flex-1 bg-gradient-to-r from-rose-500 to-orange-500 text-white font-black py-3 rounded-xl cursor-pointer">שחק שוב</button>
          </div>
        </div>
      )}
    </GameShell>
  );
}

// ==========================================
// מספר היעד: בונים את היעד מהמספרים, ברמות עולות
// ==========================================
const TARGET_LIVES = 3;
type TOp = '+' | '−' | '×' | '÷';
interface TargetPuzzle { nums: number[]; target: number; solution: string }

function genTargetPuzzle(level: number): TargetPuzzle {
  const n = level <= 5 ? 3 : level <= 15 ? 4 : 5;
  const maxNum = level <= 2 ? 9 : level <= 10 ? 12 : Math.min(20, 12 + Math.floor((level - 10) / 2));
  const ops: TOp[] = level <= 2 ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
  const maxTarget = level <= 2 ? 30 : level <= 5 ? 60 : level <= 8 ? 100 : level <= 10 ? 150 : Math.min(400, 150 + (level - 10) * 20);
  for (let attempt = 0; attempt < 400; attempt++) {
    const nums = Array.from({ length: n }, () => gRnd(level <= 2 ? 1 : 2, maxNum));
    let items = nums.map(v => ({ v, e: String(v), top: true }));
    let ok = true;
    while (items.length > 1 && ok) {
      const i = gRnd(0, items.length - 1);
      let j = gRnd(0, items.length - 1);
      if (j === i) j = (i + 1) % items.length;
      let a = items[i], b = items[j];
      const op = ops[gRnd(0, ops.length - 1)];
      let v = 0;
      if (op === '+') v = a.v + b.v;
      else if (op === '×') v = a.v * b.v;
      else if (op === '−') { if (a.v < b.v) [a, b] = [b, a]; v = a.v - b.v; if (v === 0) ok = false; }
      else { if (b.v === 0 || a.v % b.v !== 0) { if (a.v !== 0 && b.v % a.v === 0) [a, b] = [b, a]; else { ok = false; break; } } v = a.v / b.v; }
      const wrap = (x: { e: string; top: boolean }) => (x.top ? x.e : `(${x.e})`);
      const merged = { v, e: `${wrap(a)} ${op} ${wrap(b)}`, top: false };
      items = items.filter((_, k) => k !== i && k !== j);
      items.push(merged);
    }
    if (!ok || items.length !== 1) continue;
    const t = items[0];
    const minTarget = level <= 5 ? 3 : level <= 10 ? 8 : 15;
    if (t.v < minTarget || t.v > maxTarget || nums.includes(t.v)) continue;
    // לא רוצים יעד שאפשר להגיע אליו בלי כלום (למשל סכום פשוט של הכל) ברמות הגבוהות
    if (level > 5 && nums.reduce((s, x) => s + x, 0) === t.v) continue;
    return { nums, target: t.v, solution: t.e };
  }
  return { nums: [2, 3, 4], target: 14, solution: '(3 + 4) × 2' };
}

interface TTile { id: number; v: number }

function TargetNumberGame({ best, capLeft, onFinish, openChest, onExit }: { best: number; capLeft: number; onFinish: (score: number) => GameResult; openChest: (item: ChestQueueItem) => void; onExit: () => void }) {
  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready');
  const [level, setLevel] = useState<number>(1);
  const [lives, setLives] = useState<number>(TARGET_LIVES);
  const [puzzle, setPuzzle] = useState<TargetPuzzle | null>(null);
  const [tiles, setTiles] = useState<TTile[]>([]);
  const [history, setHistory] = useState<TTile[][]>([]);
  const [selTile, setSelTile] = useState<number | null>(null);
  const [selOp, setSelOp] = useState<TOp | null>(null);
  const [msg, setMsg] = useState<string>('');
  const [solved, setSolved] = useState<boolean>(false);
  const [showSol, setShowSol] = useState<string>('');
  const [score, setScore] = useState<number>(0);
  const [confirmEnd, setConfirmEnd] = useState<boolean>(false);
  const [awaitNext, setAwaitNext] = useState<boolean>(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const idRef = useRef<number>(0);
  const doneRef = useRef<boolean>(false);
  const scoreRef = useRef<number>(0);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => { timers.current.forEach(t => window.clearTimeout(t)); }, []);

  const loadPuzzle = (lv: number) => {
    const pz = genTargetPuzzle(lv);
    const t = pz.nums.map(v => ({ id: ++idRef.current, v }));
    setPuzzle(pz); setTiles(t); setHistory([]); setSelTile(null); setSelOp(null); setMsg(''); setSolved(false); setShowSol(''); setAwaitNext(false);
  };

  const start = () => {
    doneRef.current = false; scoreRef.current = 0;
    setScore(0); setLevel(1); setLives(TARGET_LIVES); setResult(null); setConfirmEnd(false);
    loadPuzzle(1); setPhase('play'); TourAudio.pling();
  };

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    timers.current.forEach(t => window.clearTimeout(t)); timers.current = [];
    const res = onFinish(scoreRef.current);
    setConfirmEnd(false); setResult(res); setPhase('done');
    if (res.newBest) TourAudio.victory(); else TourAudio.fanfare();
  };

  const endGame = () => {
    if (!confirmEnd) { setConfirmEnd(true); later(() => setConfirmEnd(false), 3500); return; }
    finish();
  };

  const reset = () => { if (!puzzle) return; setTiles(puzzle.nums.map(v => ({ id: ++idRef.current, v }))); setHistory([]); setSelTile(null); setSelOp(null); setMsg(''); };
  const undo = () => { if (history.length === 0) return; setTiles(history[history.length - 1]); setHistory(h => h.slice(0, -1)); setSelTile(null); setSelOp(null); setMsg(''); };

  const apply = (aId: number, op: TOp, bId: number) => {
    const a = tiles.find(t => t.id === aId), b = tiles.find(t => t.id === bId);
    if (!a || !b || !puzzle) return;
    let v = 0;
    if (op === '+') v = a.v + b.v;
    else if (op === '×') v = a.v * b.v;
    else if (op === '−') { if (a.v < b.v) { setMsg('בחר קודם את המספר הגדול יותר'); TourAudio.oops(); setSelOp(null); return; } v = a.v - b.v; }
    else { if (b.v === 0 || a.v % b.v !== 0) { setMsg('החילוק חייב לצאת מספר שלם'); TourAudio.oops(); setSelOp(null); return; } v = a.v / b.v; }
    const next = [...tiles.filter(t => t.id !== aId && t.id !== bId), { id: ++idRef.current, v }];
    setHistory(h => [...h, tiles]);
    setTiles(next); setSelTile(null); setSelOp(null); setMsg('');
    if (next.length === 1) {
      if (v === puzzle.target) {
        setSolved(true); TourAudio.good();
        const sc = scoreRef.current + 1; scoreRef.current = sc; setScore(sc);
        later(() => { setLevel(l => l + 1); loadPuzzle(level + 1); }, 1000);
      } else {
        setMsg(`יצא ${v}, והיעד הוא ${puzzle.target}. נסה שוב`); TourAudio.oops();
        later(reset, 900);
      }
    } else TourAudio.pling();
  };

  const clickTile = (id: number) => {
    if (solved || awaitNext) return;
    if (selTile !== null && selOp && selTile !== id) { apply(selTile, selOp, id); return; }
    setSelTile(prev => (prev === id ? null : id));
  };
  const clickOp = (op: TOp) => {
    if (solved || awaitNext) return;
    if (selTile === null) { setMsg('בחר קודם מספר'); return; }
    setSelOp(prev => (prev === op ? null : op));
  };

  const skip = () => {
    if (!puzzle || solved || awaitNext) return;
    setShowSol(puzzle.solution);
    setLives(lives - 1);
    setSelTile(null); setSelOp(null); setMsg('');
    setAwaitNext(true);
    TourAudio.oops();
  };

  const nextAfterSkip = () => {
    if (!awaitNext) return;
    if (lives <= 0) finish();
    else loadPuzzle(level);
  };

  return (
    <GameShell title="🧩 מספר היעד" onExit={onExit} inProgress={phase === 'play'}>
      {phase === 'ready' && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <p className="text-slate-200 mb-3 leading-relaxed">מגיעים ליעד מהמספרים שבלוח. בוחרים מספר, פעולה ומספר נוסף, והם הופכים למספר חדש. משתמשים בכל מספר פעם אחת.</p>
          <p className="text-slate-400 text-sm mb-4">הרמות נמשכות בלי סוף ונהיות קשות בהדרגה. יש לך {TARGET_LIVES} דילוגים, והמשחק נגמר כשהם נגמרים.</p>
          <p className="text-cyan-300 font-bold mb-1">השיא שלך: {best} רמות</p>
          <p className="text-slate-500 text-xs mb-1">{capLeft > 0 ? `נשארו ${capLeft} מטבעות לצבירה היום` : 'הגעת לתקרת המטבעות להיום, אבל אפשר להמשיך לשחק על שיאים'}</p>
          <p className="text-amber-300/90 text-xs mb-1">🎁 {GAME_CHEST_MIN.target} רמות ומעלה מזכות בתיבה (עד {GAME_CHEST_MAX_PER_DAY} ביום)</p>
          <p className="text-amber-300/90 text-xs mb-5">{TARGET_COINS_PER_LEVEL} מטבעות לכל רמה שנפתרה</p>
          <button type="button" onClick={start} className="w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-black text-lg py-4 rounded-2xl cursor-pointer">התחל</button>
        </div>
      )}

      {phase === 'play' && puzzle && (
        <div className={`rounded-3xl p-4 border ${solved ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-white/[0.04] border-white/10'}`}>
          <div className="flex items-center justify-between mb-3 text-sm font-black">
            <span className="text-white">רמה {level}</span>
            <span className="text-slate-300">דילוגים: {Array.from({ length: TARGET_LIVES }).map((_, i) => (<span key={i} style={{ opacity: i < lives ? 1 : 0.2 }}>⏭️</span>))}</span>
          </div>
          <div className="bg-black/50 border border-white/10 rounded-2xl py-4 text-center mb-4">
            <div className="text-xs text-slate-400 mb-1">היעד</div>
            <div className="text-5xl font-black text-fuchsia-300" dir="ltr">{puzzle.target}</div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mb-4 min-h-[64px]" dir="ltr">
            {tiles.map(t => (
              <button key={t.id} type="button" data-no-sound onClick={() => clickTile(t.id)}
                className={`min-w-[64px] h-16 px-3 rounded-2xl border-2 text-2xl font-black transition-all cursor-pointer ${selTile === t.id ? 'bg-fuchsia-500/30 border-fuchsia-300 text-white scale-105' : 'bg-white/10 border-white/20 text-white hover:bg-white/15'}`}>{t.v}</button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2 mb-3" dir="ltr">
            {(['+', '−', '×', '÷'] as TOp[]).map(op => (
              <button key={op} type="button" data-no-sound onClick={() => clickOp(op)}
                className={`h-14 rounded-xl border-2 text-2xl font-black cursor-pointer ${selOp === op ? 'bg-cyan-500/30 border-cyan-300 text-white' : 'bg-white/5 border-white/15 text-cyan-200 hover:bg-white/10'}`}>{op}</button>
            ))}
          </div>
          <p className="text-center text-sm min-h-[20px] mb-3 text-amber-200">{msg || (selTile === null ? 'בחר מספר' : !selOp ? 'עכשיו בחר פעולה' : 'ועכשיו מספר נוסף')}</p>
          {showSol && <p className="text-center text-base text-slate-100 bg-black/40 border border-cyan-400/30 rounded-xl p-3 mb-3">הפתרון: <span dir="ltr" className="font-black text-cyan-200">{showSol} = {puzzle.target}</span></p>}
          <div className="flex gap-2">
            {awaitNext ? (
              <button type="button" data-no-sound onClick={nextAfterSkip} className="flex-1 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-black py-3 rounded-xl cursor-pointer">{lives <= 0 ? 'סיום ←' : 'הבא ←'}</button>
            ) : (
              <>
                <button type="button" data-no-sound onClick={undo} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-2.5 rounded-xl cursor-pointer">↩ בטל</button>
                <button type="button" data-no-sound onClick={reset} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-2.5 rounded-xl cursor-pointer">התחל מחדש</button>
                <button type="button" data-no-sound onClick={skip} className="flex-1 bg-white/10 hover:bg-white/15 text-slate-300 font-bold py-2.5 rounded-xl cursor-pointer">דלג</button>
              </>
            )}
          </div>
          <button type="button" data-no-sound onClick={endGame}
            className={`w-full mt-3 font-black py-2.5 rounded-xl cursor-pointer border-2 transition-colors ${confirmEnd ? 'bg-amber-500/25 border-amber-300 text-amber-100' : 'bg-transparent border-amber-400/40 text-amber-200 hover:bg-amber-500/10'}`}>
            {confirmEnd ? (score > 0 ? `לחץ שוב לסיום וקבלת הפרס (${score} רמות)` : 'לחץ שוב לסיום בלי פרס') : '🏁 סיים משחק וקבל פרס'}
          </button>
        </div>
      )}

      {phase === 'done' && result && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <div className="text-5xl mb-2">{result.newBest ? '🏆' : '🧩'}</div>
          <h3 className="text-2xl font-black text-white mb-1">{result.newBest ? 'שיא חדש!' : 'המשחק נגמר'}</h3>
          <p className="text-slate-300 mb-4">פתרת <b className="text-fuchsia-300 text-2xl">{score}</b> רמות</p>
          <p className="text-slate-400 text-sm mb-4">השיא שלך: {Math.max(best, score)}{result.newBest && result.prevBest > 0 ? ` (קודם ${result.prevBest})` : ''}</p>
          <GameRewardBox result={result} />
          {result.chest && <GameChestButton item={result.chest} onOpen={openChest} />}
          <div className="flex gap-3">
            <button type="button" onClick={onExit} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl cursor-pointer">חזרה</button>
            <button type="button" onClick={start} className="flex-1 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-black py-3 rounded-xl cursor-pointer">שחק שוב</button>
          </div>
        </div>
      )}
    </GameShell>
  );
}

// ==========================================
// נכון או לא נכון: החלטה מהירה, ברמות עולות
// ==========================================
const TF_LIVES = 3;
interface TFQ { text: string; truth: boolean; math: boolean; rtl: boolean }

function genTF(level: number): TFQ {
  const L = Math.max(0, Math.min(3, level));
  const truth = Math.random() < 0.5;
  const mk = (text: string, t: boolean, opts: Partial<TFQ> = {}): TFQ => ({ text, truth: t, math: false, rtl: false, ...opts });
  const off = (v: number, spread: number[]) => { const sp = Math.max(1, spread[gRnd(0, spread.length - 1)]); const c = v + sp * (Math.random() < 0.5 ? 1 : -1); return c < 0 ? v + sp : c; }; // תמיד שונה מהנכון ולא שלילי
  const fr = (n: number, d: number) => `\\frac{${n}}{${d}}`;
  const pick = <T,>(arr: T[]): T => arr[gRnd(0, arr.length - 1)];
  // רמה 0: חשבון בסיסי ובעיות מילוליות קלות | רמה 1: סדר פעולות, כפל וחילוק, השוואת שברים
  // רמה 2: שברים, אחוזים פשוטים | רמה 3: סדר פעולות מורכב, שברים, אחוזים, בעיות בשני שלבים
  const kinds = [
    ['add', 'sub', 'mul', 'wadd', 'wsub'],
    ['order', 'mulbig', 'div', 'wmul', 'wdiv', 'cmpfrac'],
    ['cmpfrac', 'fracmul', 'fracadd', 'percent', 'wmul', 'wpercent'],
    ['order2', 'fracmul2', 'fracadd2', 'percent2', 'wtwo', 'wpercent2'],
  ][L];
  const kind = pick(kinds);
  if (kind === 'add') { const a = gRnd(5, 49), b = gRnd(5, 39); const r = a + b; return mk(`${a} + ${b} = ${truth ? r : off(r, [1, 2, 10])}`, truth); }
  if (kind === 'sub') { const a = gRnd(20, 90), b = gRnd(5, 19); const r = a - b; return mk(`${a} − ${b} = ${truth ? r : off(r, [1, 2, 10])}`, truth); }
  if (kind === 'mul') { const a = gRnd(3, 9), b = gRnd(3, 9); const r = a * b; return mk(`${a} × ${b} = ${truth ? r : off(r, [a, b, 1, 2])}`, truth); }
  if (kind === 'order') { const a = gRnd(2, 9), b = gRnd(2, 9), c = gRnd(2, 6); const r = a + b * c; const wrong = (a + b) * c; return mk(`${a} + ${b} × ${c} = ${truth ? r : (wrong !== r ? wrong : r + 2)}`, truth); }
  if (kind === 'mulbig') { const a = gRnd(11, 19), b = gRnd(3, 9); const r = a * b; return mk(`${a} × ${b} = ${truth ? r : off(r, [a, b, 10, 2])}`, truth); }
  if (kind === 'div') { const b = gRnd(3, 12), q = gRnd(4, 12); return mk(`${b * q} ÷ ${b} = ${truth ? q : off(q, [1, 2, 3])}`, truth); }
  if (kind === 'order2') {
    const v = gRnd(0, 2);
    if (v === 0) { const a = gRnd(2, 9), b = gRnd(2, 9), c = gRnd(2, 7); const r = (a + b) * c; const w = a + b * c; return mk(`(${a} + ${b}) × ${c} = ${truth ? r : (w !== r ? w : r + 3)}`, truth); }
    if (v === 1) { const a = gRnd(10, 30), b = gRnd(2, 9), c = gRnd(2, 9), d = gRnd(2, 9); const r = a + b * c - d; const w = (a + b) * c - d; return mk(`${a} + ${b} × ${c} − ${d} = ${truth ? r : (w !== r ? w : r + 2)}`, truth); }
    const a = gRnd(30, 60), b = gRnd(2, 6), c = gRnd(2, 6); const r = a - b * c; const w = (a - b) * c;
    return mk(`${a} − ${b} × ${c} = ${truth ? r : (w !== r ? w : r + 2)}`, truth);
  }
  if (kind === 'cmpfrac') {
    let a = 0, b = 0, c = 0, d = 0;
    do { b = gRnd(2, 9); d = gRnd(2, 9); a = gRnd(1, b - 1); c = gRnd(1, d - 1); } while (a * d === c * b);
    const trueSign = a * d > c * b ? '>' : '<';
    const sign = truth ? trueSign : (trueSign === '>' ? '<' : '>');
    return mk(`$${fr(a, b)} ${sign} ${fr(c, d)}$`, truth, { math: true });
  }
  if (kind === 'fracmul') { // מספר שלם כפול שבר
    const n = gRnd(2, 6), b = gRnd(3, 8), a = gRnd(1, b - 1);
    const num = n * a;
    const shown = truth ? fr(num, b) : (Math.random() < 0.5 ? fr(num, n * b) : fr(num + (Math.random() < 0.5 ? 1 : -1) * (num > 1 ? 1 : -1), b));
    return mk(`$${n} \\times ${fr(a, b)} = ${shown}$`, truth, { math: true });
  }
  if (kind === 'fracadd') { // שברים עם מכנה זהה
    const b = gRnd(4, 10), a = gRnd(1, b - 2), c = gRnd(1, b - 1 - a > 0 ? b - 1 - a : 1);
    const shown = truth ? fr(a + c, b) : fr(a + c, 2 * b);
    return mk(`$${fr(a, b)} + ${fr(c, b)} = ${shown}$`, truth, { math: true });
  }
  if (kind === 'fracmul2') { // שבר כפול שבר
    let a = 1, b = 2, c = 1, d = 2;
    do { b = gRnd(2, 8); d = gRnd(2, 8); a = gRnd(1, b - 1); c = gRnd(1, d - 1); } while (false);
    const tn = a * c, td = b * d;
    let fn = a + c, fd = b + d;
    if (fn * td === tn * fd) { fn = tn + 1; fd = td; }
    const shown = truth ? fr(tn, td) : fr(fn, fd);
    return mk(`$${fr(a, b)} \\times ${fr(c, d)} = ${shown}$`, truth, { math: true });
  }
  if (kind === 'fracadd2') { // שברים עם מכנים שונים
    const [b, d] = pick([[2, 3], [2, 4], [3, 4], [2, 5], [3, 6], [4, 8], [2, 6], [3, 5]]);
    const a = gRnd(1, b - 1), c = gRnd(1, d - 1);
    const tn = a * d + c * b, td = b * d;
    let fn = a + c, fd = b + d;
    if (fn * td === tn * fd) { fn = tn + 1; fd = td; }
    const shown = truth ? fr(tn, td) : fr(fn, fd);
    return mk(`$${fr(a, b)} + ${fr(c, d)} = ${shown}$`, truth, { math: true });
  }
  if (kind === 'percent') {
    const p = pick([10, 20, 25, 50]); const n = pick([40, 60, 80, 120, 200, 160]);
    const r = (p * n) / 100;
    const shown = truth ? r : off(r, [5, 10, r > 20 ? Math.round(r / 2) : 4]);
    return mk(`${p}% מ-${n} הם ${shown}`, shown === r, { rtl: true });
  }
  if (kind === 'percent2') {
    const p = pick([5, 15, 30, 40, 75, 20, 25]); const n = pick([20, 40, 60, 80, 120, 200, 240]);
    const r = (p * n) / 100;
    const shown = truth ? r : off(r, [1, 2, 5, 10]);
    return mk(`${p}% מ-${n} הם ${shown}`, shown === r, { rtl: true });
  }
  // בעיות מילוליות
  if (kind === 'wadd') { const a = gRnd(15, 40), b = gRnd(6, 25); const r = a + b; const s = truth ? r : off(r, [1, 2, 10]); return mk(`בכיתה יש ${a} תלמידים. הצטרפו עוד ${b}. עכשיו יש בכיתה ${s} תלמידים.`, s === r, { rtl: true }); }
  if (kind === 'wsub') { const a = gRnd(30, 80), b = gRnd(8, 25); const r = a - b; const s = truth ? r : off(r, [1, 2, 10]); return mk(`בחנות היו ${a} חולצות. נמכרו ${b}. נשארו ${s} חולצות.`, s === r, { rtl: true }); }
  if (kind === 'wmul') { const a = gRnd(4, 12), b = gRnd(3, 9); const r = a * b; const s = truth ? r : off(r, [a, b, 2, 10]); return mk(`בכל קופסה ${a} עפרונות. ב-${b} קופסאות יש ${s} עפרונות.`, s === r, { rtl: true }); }
  if (kind === 'wdiv') { const k = gRnd(3, 8), q = gRnd(3, 9); const s = truth ? q : off(q, [1, 2, 3]); return mk(`${k * q} תלמידים התחלקו ל-${k} קבוצות שוות. בכל קבוצה ${s} תלמידים.`, s === q, { rtl: true }); }
  if (kind === 'wpercent') { const p = pick([10, 25, 50]); const n = pick([20, 40, 60, 80, 100]); const r = (p * n) / 100; const s = truth ? r : off(r, [2, 5, 10]); return mk(`בכיתה ${n} תלמידים. ${p}% מהם נעדרו. נעדרו ${s} תלמידים.`, s === r, { rtl: true }); }
  if (kind === 'wpercent2') { const p = pick([15, 30, 40, 75, 20]); const n = pick([20, 40, 60, 80, 200]); const r = (p * n) / 100; const s = truth ? r : off(r, [1, 3, 5]); return mk(`מחיר חולצה ${n} שקלים. הנחה של ${p}% היא ${s} שקלים.`, s === r, { rtl: true }); }
  // wtwo: בעיה בשני שלבים (קנייה ועודף)
  const a = gRnd(4, 9), b = gRnd(3, 6); const c = a * b <= 50 ? 50 : 100; const r = c - a * b;
  const s = truth ? r : off(r, [a, 2, 5, 10]);
  return mk(`מחברת עולה ${a} שקלים. קנו ${b} מחברות ושילמו בשטר של ${c} שקלים. העודף הוא ${s} שקלים.`, s === r, { rtl: true });
}

function TrueFalseGame({ best, capLeft, onFinish, openChest, onExit }: { best: number; capLeft: number; onFinish: (score: number) => GameResult; openChest: (item: ChestQueueItem) => void; onExit: () => void }) {
  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready');
  const [hearts, setHearts] = useState<number>(TF_LIVES);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [q, setQ] = useState<TFQ | null>(null);
  const [leftMs, setLeftMs] = useState<number>(7000);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const scoreRef = useRef<number>(0);
  const heartsRef = useRef<number>(TF_LIVES);
  const lockRef = useRef<boolean>(false);
  const doneRef = useRef<boolean>(false);
  const deadlineRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);
  const pauseStartRef = useRef<number>(0);
  const lastRef = useRef<string>('');
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => { timers.current.forEach(t => window.clearTimeout(t)); }, []);

  const timeFor = (sc: number) => Math.max(5, 8 - Math.min(3, Math.floor(sc / 6))) * 1000;
  const nextQ = (sc: number) => {
    const level = Math.floor(sc / 6);
    let nq = genTF(level);
    for (let i = 0; i < 4 && nq.text === lastRef.current; i++) nq = genTF(level);
    lastRef.current = nq.text;
    deadlineRef.current = Date.now() + timeFor(sc);
    setLeftMs(timeFor(sc));
    lockRef.current = false;
    setQ(nq); setFlash(null);
  };

  const start = () => {
    scoreRef.current = 0; heartsRef.current = TF_LIVES; doneRef.current = false; lockRef.current = false; lastRef.current = ''; pausedRef.current = false;
    setScore(0); setHearts(TF_LIVES); setStreak(0); setResult(null);
    nextQ(0); setPhase('play'); TourAudio.pling();
  };

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const res = onFinish(scoreRef.current);
    setResult(res); setPhase('done');
    if (res.newBest) TourAudio.victory(); else TourAudio.lose();
  };

  const settle = (ok: boolean) => {
    if (lockRef.current) return;
    lockRef.current = true;
    if (ok) {
      const sc = scoreRef.current + 1; scoreRef.current = sc; setScore(sc); setStreak(s => s + 1);
      setFlash('ok'); TourAudio.good();
      later(() => nextQ(sc), 350);
    } else {
      const h = heartsRef.current - 1; heartsRef.current = h; setHearts(h); setStreak(0);
      setFlash('bad'); TourAudio.oops();
      if (h <= 0) later(finish, 600); else later(() => nextQ(scoreRef.current), 600);
    }
  };

  const answer = (value: boolean) => { if (phase !== 'play' || !q || pausedRef.current) return; settle(value === q.truth); };

  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(() => {
      if (lockRef.current || pausedRef.current) return;
      const left = deadlineRef.current - Date.now();
      if (left <= 0) { setLeftMs(0); settle(false); return; }
      setLeftMs(left);
    }, 100);
    return () => window.clearInterval(id);
  }, [phase]);

  const total = timeFor(score);
  const pct = Math.max(0, Math.min(100, (leftMs / total) * 100));

  return (
    <GameShell title="✅ נכון או לא נכון" onExit={onExit} inProgress={phase === 'play'} onPause={() => { pausedRef.current = true; pauseStartRef.current = Date.now(); }} onResume={() => { if (pausedRef.current) { deadlineRef.current += Date.now() - pauseStartRef.current; pausedRef.current = false; } }}>
      {phase === 'ready' && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <p className="text-slate-200 mb-3 leading-relaxed">מופיע משפט מתמטי, ויש לך כמה שניות להחליט אם הוא נכון. הרמות עולות: חשבון, סדר פעולות, בעיות מילוליות, שברים ואחוזים.</p>
          <p className="text-slate-400 text-sm mb-4">יש לך {TF_LIVES} לבבות. טעות או איחור לוקחים לב.</p>
          <p className="text-cyan-300 font-bold mb-1">השיא שלך: {best}</p>
          <p className="text-slate-500 text-xs mb-1">{capLeft > 0 ? `נשארו ${capLeft} מטבעות לצבירה היום` : 'הגעת לתקרת המטבעות להיום, אבל אפשר להמשיך לשחק על שיאים'}</p>
          <p className="text-amber-300/90 text-xs mb-1">🎁 {GAME_CHEST_MIN.tf} תשובות נכונות ומעלה מזכות בתיבה (עד {GAME_CHEST_MAX_PER_DAY} ביום)</p>
          <p className="text-amber-300/90 text-xs mb-5">מטבע לכל תשובה נכונה, ומהתשובה ה-{TF_BOOST_AFTER + 1} ואילך 2 מטבעות</p>
          <button type="button" onClick={start} className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-lg py-4 rounded-2xl cursor-pointer">התחל</button>
        </div>
      )}

      {phase === 'play' && q && (
        <div className={`rounded-3xl p-4 border transition-colors ${flash === 'bad' ? 'bg-red-500/10 border-red-400/50' : flash === 'ok' ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-white/[0.04] border-white/10'}`}>
          <div className="flex items-center justify-between mb-2 text-sm font-black">
            <span className="text-white">ניקוד: {score}</span>
            <span className="text-lg tracking-wider" aria-label={`${hearts} לבבות`}>{Array.from({ length: TF_LIVES }).map((_, i) => (<span key={i} style={{ opacity: i < hearts ? 1 : 0.2 }}>❤️</span>))}</span>
            <span className="text-amber-300">{streak >= 3 ? `🔥 ${streak}` : ' '}</span>
          </div>
          <div className="h-2 rounded-full bg-black/50 overflow-hidden mb-5">
            <div className={`h-full ${pct < 30 ? 'bg-red-400' : 'bg-emerald-400'}`} style={{ width: `${pct}%`, transition: 'width 0.1s linear' }} />
          </div>
          <div className="bg-black/50 border border-white/10 rounded-2xl py-10 px-3 text-center mb-4" dir={q.rtl ? 'rtl' : 'ltr'}>
            {q.math
              ? <div className="text-4xl text-cyan-200 font-black" dir="ltr"><MathText text={q.text} /></div>
              : <div className={`font-black text-white ${q.rtl ? 'text-3xl' : 'text-5xl'}`}>{q.text}</div>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" data-no-sound onClick={() => answer(false)} className="bg-red-500/20 hover:bg-red-500/30 active:scale-95 border-2 border-red-400/50 text-red-100 font-black text-2xl py-5 rounded-2xl cursor-pointer transition-all">לא נכון</button>
            <button type="button" data-no-sound onClick={() => answer(true)} className="bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-95 border-2 border-emerald-400/50 text-emerald-100 font-black text-2xl py-5 rounded-2xl cursor-pointer transition-all">נכון</button>
          </div>
        </div>
      )}

      {phase === 'done' && result && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <div className="text-5xl mb-2">{result.newBest ? '🏆' : '💔'}</div>
          <h3 className="text-2xl font-black text-white mb-1">{result.newBest ? 'שיא חדש!' : 'נגמרו הלבבות'}</h3>
          <p className="text-slate-300 mb-4">ענית נכון על <b className="text-emerald-300 text-2xl">{score}</b> משפטים</p>
          <p className="text-slate-400 text-sm mb-4">השיא שלך: {Math.max(best, score)}{result.newBest && result.prevBest > 0 ? ` (קודם ${result.prevBest})` : ''}</p>
          <GameRewardBox result={result} />
          {result.chest && <GameChestButton item={result.chest} onOpen={openChest} />}
          <div className="flex gap-3">
            <button type="button" onClick={onExit} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl cursor-pointer">חזרה</button>
            <button type="button" onClick={start} className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black py-3 rounded-xl cursor-pointer">שחק שוב</button>
          </div>
        </div>
      )}
    </GameShell>
  );
}

// ==========================================
// מצא את הטעות: פתרון עם שגיאה אחת, מוצאים את השורה השגויה
// ==========================================
const MISTAKE_LIVES = 3;
interface MistakeP { prompt: string; lines: string[]; bad: number; why: string }

function genMistake(level: number): MistakeP {
  const L = Math.max(0, Math.min(3, level));
  const pick = <T,>(arr: T[]): T => arr[gRnd(0, arr.length - 1)];
  const fr = (n: number, d: number) => `\\frac{${n}}{${d}}`;
  const tx = (s: string) => `$${s}$`;
  const slip = (v: number) => { const k = pick([1, 2, 3]); return Math.random() < 0.5 || v - k <= 0 ? v + k : v - k; };
  const base = 'מצא את השורה הראשונה שבה נעשתה טעות';
  const mk = (lines: string[], bad: number, why: string, prompt: string = base): MistakeP => ({ prompt, lines, bad, why });
  const kinds = [['order', 'subord'], ['twoprod', 'paren', 'order', 'subord'], ['fracadd', 'fracmul', 'paren', 'twoprod'], ['fracadd', 'fracmul', 'paren', 'fracadd']][L];
  const kind = pick(kinds);
  if (kind === 'order') {
    const a = gRnd(2, 9), b = gRnd(2, 9), c = gRnd(2, 6); const prod = b * c, r = a + prod; const head = `${a} + ${b} × ${c}`; const v = gRnd(0, 2);
    if (v === 0) return mk([head, `= ${a + b} × ${c}`, `= ${(a + b) * c}`], 1, `כפל וחילוק קודמים לחיבור וחיסור, לכן קודם ${b} × ${c}.`);
    if (v === 1) { const wp = slip(prod); return mk([head, `= ${a} + ${wp}`, `= ${a + wp}`], 1, `${b} × ${c} = ${prod}`); }
    return mk([head, `= ${a} + ${prod}`, `= ${slip(r)}`], 2, `${a} + ${prod} = ${r}`);
  }
  if (kind === 'subord') {
    const a = gRnd(40, 70), b = gRnd(2, 6), c = gRnd(2, 6); const prod = b * c, r = a - prod; const head = `${a} − ${b} × ${c}`; const v = gRnd(0, 2);
    if (v === 0) return mk([head, `= ${a - b} × ${c}`, `= ${(a - b) * c}`], 1, `קודם כפל: ${b} × ${c}, ורק אחר כך חיסור.`);
    if (v === 1) { const wp = slip(prod); return mk([head, `= ${a} − ${wp}`, `= ${a - wp}`], 1, `${b} × ${c} = ${prod}`); }
    return mk([head, `= ${a} − ${prod}`, `= ${slip(r)}`], 2, `${a} − ${prod} = ${r}`);
  }
  if (kind === 'twoprod') {
    const a = gRnd(2, 9), b = gRnd(2, 9), c = gRnd(2, 9), d = gRnd(2, 9); const p1 = a * b, p2 = c * d; const head = `${a} × ${b} + ${c} × ${d}`; const v = gRnd(0, 2);
    if (v === 0) { const wp = slip(p1); return mk([head, `= ${wp} + ${p2}`, `= ${wp + p2}`], 1, `${a} × ${b} = ${p1}`); }
    if (v === 1) return mk([head, `= ${p1} + ${p2}`, `= ${slip(p1 + p2)}`], 2, `${p1} + ${p2} = ${p1 + p2}`);
    return mk([head, `= ${p1} × ${p2}`, `= ${p1 * p2}`], 1, 'בין שני המכפלות יש סימן חיבור, לא כפל.');
  }
  if (kind === 'paren') {
    const a = gRnd(3, 9), b = gRnd(3, 9), c = gRnd(3, 6), d = gRnd(2, 9); const s = a + b, m = s * c, r = m - d; const head = `(${a} + ${b}) × ${c} − ${d}`; const v = gRnd(0, 2);
    if (v === 0) return mk([head, `= ${a} + ${b * c} − ${d}`, `= ${a + b * c} − ${d}`, `= ${a + b * c - d}`], 1, 'מה שבתוך הסוגריים מחשבים קודם: ' + `${a} + ${b} = ${s}.`);
    if (v === 1) { const wm = slip(m); return mk([head, `= ${s} × ${c} − ${d}`, `= ${wm} − ${d}`, `= ${wm - d}`], 2, `${s} × ${c} = ${m}`); }
    return mk([head, `= ${s} × ${c} − ${d}`, `= ${m} − ${d}`, `= ${slip(r)}`], 3, `${m} − ${d} = ${r}`);
  }
  if (kind === 'percent') {
    const p = pick([10, 20, 25, 50]), n = pick([40, 60, 80, 120, 200]); const r = (p * n) / 100; const head = `${p}% × ${n}`; const v = gRnd(0, 1);
    if (v === 0) return mk([head, `= ${p} × ${n}`, `= ${p * n}`], 1, `אחוז הוא חלק מ-100, לכן ${p}% זה ${p}/100.`);
    return mk([head, tx(`= ${fr(p, 100)} \\times ${n}`), `= ${slip(r)}`], 2, `${p}/100 × ${n} = ${r}`);
  }
  if (kind === 'discount') {
    const p = pick([10, 20, 25, 50]), n = pick([80, 120, 200]); const disc = (p * n) / 100; const head = `${n} − ${p}% × ${n}`; const v = gRnd(0, 2);
    const prompt = `מחיר חולצה ${n} ש״ח, ובמבצע יש הנחה של ${p}%. מה המחיר אחרי ההנחה?`;
    if (v === 0) return mk([head, `= ${n} − ${p}`, `= ${n - p}`], 1, `ההנחה היא ${p}% מהמחיר, כלומר ${disc} ש״ח, ולא ${p} ש״ח.`, prompt);
    if (v === 1) { const wd = slip(disc); return mk([head, `= ${n} − ${wd}`, `= ${n - wd}`], 1, `${p}% × ${n} = ${disc}`, prompt); }
    return mk([head, `= ${n} − ${disc}`, `= ${slip(n - disc)}`], 2, `${n} − ${disc} = ${n - disc}`, prompt);
  }
  if (kind === 'fracadd') {
    const [b, d] = pick([[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [2, 7], [3, 7]]); const a = gRnd(1, b - 1), c = gRnd(1, d - 1);
    const head = tx(`${fr(a, b)} + ${fr(c, d)}`); const bd = b * d, num = a * d + c * b; const v = gRnd(0, 2);
    const good1 = tx(`= ${fr(a * d, bd)} + ${fr(c * b, bd)}`);
    if (v === 0) return mk([head, tx(`= ${fr(a, bd)} + ${fr(c, bd)}`), tx(`= ${fr(a + c, bd)}`)], 1, 'כשמרחיבים שבר למכנה משותף צריך להכפיל גם את המונה, לא רק את המכנה.');
    if (v === 1) return mk([head, good1, tx(`= ${fr(num, 2 * bd)}`)], 2, 'כשמחברים שברים עם אותו מכנה, המכנה נשאר כמו שהוא.');
    return mk([head, good1, tx(`= ${fr(slip(num), bd)}`)], 2, `${a * d} + ${c * b} = ${num}`);
  }
  // fracmul
  const b = gRnd(2, 8), d = gRnd(2, 8), a = gRnd(1, b - 1), c = gRnd(1, d - 1);
  const head = tx(`${fr(a, b)} \\times ${fr(c, d)}`); const v = gRnd(0, 2);
  const x = (n1: number, n2: number) => `\\frac{${n1} \\times ${n2}}{${b} \\times ${d}}`;
  if (v === 0) return mk([head, tx(`= \\frac{${a} \\times ${d}}{${b} \\times ${c}}`), tx(`= ${fr(a * d, b * c)}`)], 1, 'בכפל שברים מכפילים מונה במונה ומכנה במכנה, בלי להפוך שבר.');
  if (v === 1) return mk([head, tx(`= ${fr(a + c, b + d)}`), tx(`= ${fr(a + c, b + d)}`)], 1, 'בכפל שברים לא מחברים מונים ומכנים. מכפילים מונה במונה ומכנה במכנה.');
  return mk([head, tx(`= ${x(a, c)}`), tx(`= ${fr(slip(a * c), b * d)}`)], 2, `${a} × ${c} = ${a * c} ו-${b} × ${d} = ${b * d}`);
}

function MistakeGame({ best, capLeft, onFinish, openChest, onExit }: { best: number; capLeft: number; onFinish: (score: number) => GameResult; openChest: (item: ChestQueueItem) => void; onExit: () => void }) {
  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready');
  const [hearts, setHearts] = useState<number>(MISTAKE_LIVES);
  const [score, setScore] = useState<number>(0);
  const [prob, setProb] = useState<MistakeP | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [confirmEnd, setConfirmEnd] = useState<boolean>(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const scoreRef = useRef<number>(0);
  const heartsRef = useRef<number>(MISTAKE_LIVES);
  const doneRef = useRef<boolean>(false);
  const lastRef = useRef<string>('');
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => { timers.current.forEach(t => window.clearTimeout(t)); }, []);

  const loadNext = (sc: number) => {
    const level = Math.floor(sc / 4);
    let np = genMistake(level);
    for (let i = 0; i < 4 && np.lines.join('|') === lastRef.current; i++) np = genMistake(level);
    lastRef.current = np.lines.join('|');
    setProb(np); setPicked(null);
  };
  const start = () => {
    scoreRef.current = 0; heartsRef.current = MISTAKE_LIVES; doneRef.current = false; lastRef.current = '';
    setScore(0); setHearts(MISTAKE_LIVES); setResult(null); setConfirmEnd(false);
    loadNext(0); setPhase('play'); TourAudio.pling();
  };
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    timers.current.forEach(t => window.clearTimeout(t)); timers.current = [];
    const res = onFinish(scoreRef.current);
    setConfirmEnd(false); setResult(res); setPhase('done');
    if (res.newBest) TourAudio.victory(); else TourAudio.fanfare();
  };
  const endGame = () => {
    if (!confirmEnd) { setConfirmEnd(true); later(() => setConfirmEnd(false), 3500); return; }
    finish();
  };
  const tap = (i: number) => {
    if (!prob || picked !== null || i === 0) return;
    setPicked(i);
    if (i === prob.bad) { const sc = scoreRef.current + 1; scoreRef.current = sc; setScore(sc); TourAudio.good(); }
    else { const h = heartsRef.current - 1; heartsRef.current = h; setHearts(h); TourAudio.oops(); }
  };
  const next = () => {
    if (picked === null) return;
    if (heartsRef.current <= 0) finish(); else loadNext(scoreRef.current);
  };
  const okPick = prob !== null && picked !== null && picked === prob.bad;

  return (
    <GameShell title="🔍 מצא את הטעות" onExit={onExit} inProgress={phase === 'play'}>
      {phase === 'ready' && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <p className="text-slate-200 mb-3 leading-relaxed">מופיע פתרון של תרגיל, שורה אחרי שורה, ובאחת השורות נעשתה טעות. לוחצים על השורה השגויה הראשונה.</p>
          <p className="text-slate-400 text-sm mb-4">יש לך {MISTAKE_LIVES} לבבות. אחרי כל תשובה מוסבר מה הייתה הטעות.</p>
          <p className="text-cyan-300 font-bold mb-1">השיא שלך: {best}</p>
          <p className="text-slate-500 text-xs mb-1">{capLeft > 0 ? `נשארו ${capLeft} מטבעות לצבירה היום` : 'הגעת לתקרת המטבעות להיום, אבל אפשר להמשיך לשחק על שיאים'}</p>
          <p className="text-amber-300/90 text-xs mb-1">🎁 {GAME_CHEST_MIN.mistake} טעויות שנמצאו ומעלה מזכות בתיבה (עד {GAME_CHEST_MAX_PER_DAY} ביום)</p>
          <p className="text-amber-300/90 text-xs mb-5">2 מטבעות לכל טעות שנמצאה, ומהטעות ה-{BOOST2_AFTER + 1} ואילך 3 מטבעות</p>
          <button type="button" onClick={start} className="w-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-black text-lg py-4 rounded-2xl cursor-pointer">התחל</button>
        </div>
      )}

      {phase === 'play' && prob && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-4">
          <div className="flex items-center justify-between mb-3 text-sm font-black">
            <span className="text-white">ניקוד: {score}</span>
            <span className="text-lg tracking-wider" aria-label={`${hearts} לבבות`}>{Array.from({ length: MISTAKE_LIVES }).map((_, i) => (<span key={i} style={{ opacity: i < hearts ? 1 : 0.2 }}>❤️</span>))}</span>
          </div>
          <p className="text-center text-slate-200 text-sm font-bold mb-3">{prob.prompt}</p>
          <div className="space-y-2 mb-3" dir="ltr">
            {prob.lines.map((ln, i) => {
              const isHead = i === 0;
              const revealed = picked !== null;
              const isBad = revealed && i === prob.bad;
              const isWrongPick = revealed && i === picked && i !== prob.bad;
              const cls = isHead ? 'bg-black/40 border-white/10 text-slate-200'
                : isBad ? 'bg-emerald-500/20 border-emerald-300 text-white'
                : isWrongPick ? 'bg-red-500/20 border-red-400 text-white'
                : revealed ? 'bg-white/[0.03] border-white/10 text-slate-400'
                : 'bg-white/10 border-white/20 text-white hover:bg-white/15 active:scale-[0.98] cursor-pointer';
              return (
                <button key={i} type="button" data-no-sound disabled={isHead || revealed} onClick={() => tap(i)}
                  className={`w-full rounded-2xl border-2 px-4 py-3 flex items-center gap-3 text-2xl font-black transition-all ${cls}`}>
                  <span className="text-xs font-bold text-slate-400 w-12 text-right shrink-0" dir="rtl">{isHead ? 'התרגיל' : `שורה ${i}`}</span>
                  <span className="flex-1 text-left">{ln.includes('$') ? <MathText text={ln} /> : ln}</span>
                  {isBad && <span className="text-lg">✓</span>}
                  {isWrongPick && <span className="text-lg">✗</span>}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className={`rounded-2xl p-3 mb-3 text-center text-sm font-bold ${okPick ? 'bg-emerald-500/10 border border-emerald-400/40 text-emerald-100' : 'bg-red-500/10 border border-red-400/40 text-red-100'}`}>
              <div className="font-black mb-1">{okPick ? 'מצאת!' : `הטעות הייתה בשורה ${prob.bad}`}</div>
              <div className="text-slate-100 font-normal leading-relaxed" dir="rtl">{prob.why}</div>
            </div>
          )}
          {picked !== null ? (
            <button type="button" data-no-sound onClick={next} className="w-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-black py-3 rounded-xl cursor-pointer">{heartsRef.current <= 0 ? 'סיום ←' : 'הבא ←'}</button>
          ) : (
            <p className="text-center text-xs text-slate-500">לחץ על השורה שבה נעשתה הטעות</p>
          )}
          <button type="button" data-no-sound onClick={endGame}
            className={`w-full mt-3 font-black py-2.5 rounded-xl cursor-pointer border-2 transition-colors ${confirmEnd ? 'bg-amber-500/25 border-amber-300 text-amber-100' : 'bg-transparent border-amber-400/40 text-amber-200 hover:bg-amber-500/10'}`}>
            {confirmEnd ? (score > 0 ? `לחץ שוב לסיום וקבלת הפרס (${score})` : 'לחץ שוב לסיום בלי פרס') : '🏁 סיים משחק וקבל פרס'}
          </button>
        </div>
      )}

      {phase === 'done' && result && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <div className="text-5xl mb-2">{result.newBest ? '🏆' : '🔍'}</div>
          <h3 className="text-2xl font-black text-white mb-1">{result.newBest ? 'שיא חדש!' : 'המשחק נגמר'}</h3>
          <p className="text-slate-300 mb-4">מצאת <b className="text-sky-300 text-2xl">{score === 1 ? 'טעות אחת' : `${score} טעויות`}</b></p>
          <p className="text-slate-400 text-sm mb-4">השיא שלך: {Math.max(best, score)}{result.newBest && result.prevBest > 0 ? ` (קודם ${result.prevBest})` : ''}</p>
          <GameRewardBox result={result} />
          {result.chest && <GameChestButton item={result.chest} onOpen={openChest} />}
          <div className="flex gap-3">
            <button type="button" onClick={onExit} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl cursor-pointer">חזרה</button>
            <button type="button" onClick={start} className="flex-1 bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-black py-3 rounded-xl cursor-pointer">שחק שוב</button>
          </div>
        </div>
      )}
    </GameShell>
  );
}

// ==========================================
// קו המספרים: מסמנים את המקום של שברים ואחוזים (ברמות הגבוהות כמה יעדים יחד, עם שנתות עזר)
// ==========================================
const NL_LIVES = 3;
const NL_COLORS = ['#e879f9', '#fbbf24', '#38bdf8']; // צבע לכל יעד
interface NLTarget { value: number; label: string }
interface NLQ { targets: NLTarget[]; ticks: { at: number; label: string }[]; minor: number[]; snap: number[]; tol: number }

function genNL(level: number): NLQ {
  const L = Math.max(0, Math.min(3, level));
  const pick = <T,>(arr: T[]): T => arr[gRnd(0, arr.length - 1)];
  const ft = (n: number, d: number) => `$\\frac{${n}}{${d}}$`;
  const tol = [0.07, 0.055, 0.045, 0.035][L];
  const GAP = 0.16; // מרחק מינימלי בין יעדים, כדי שהסימונים לא יתערבבו
  const whole = (max: number) => Array.from({ length: max + 1 }, (_, i) => ({ at: i / max, label: String(i) }));
  const halfTicks = (): NLQ['ticks'] => [{ at: 0, label: '0' }, { at: 0.5, label: ft(1, 2) }, { at: 1, label: '1' }];
  // שנתות עזר. ברמות הנמוכות כל הקו מחולק לפי המכנה (3/8 עם שמיניות). ברמות הגבוהות יותר השנתות גסות יותר
  // (3/8 עם רבעים), והתלמיד צריך לחצות בעצמו. ההצמדה נשארת למקומות של המכנה, כדי שלא יצטרכו דיוק של פיקסלים
  const gridFor = (d: number, max: number, coarse: boolean): number[] => {
    const g = coarse ? (d % 2 === 0 ? d / 2 : d === 9 ? 3 : d) : d;
    const out: number[] = [];
    for (let k = 1; k < g * max; k++) { if (k % g !== 0) out.push(k / (g * max)); }
    return out;
  };
  const snapFor = (d: number, max: number, extra: number[]): number[] => {
    const out = new Set<number>([0, 1, ...extra]);
    for (let k = 1; k < d * max; k++) out.add(k / (d * max));
    return [...out].sort((x, y) => x - y);
  };
  // בוחר כמה יעדים בלי חפיפה (בין מרחק GAP של הקו)
  const chooseTargets = (cands: NLTarget[], count: number): NLTarget[] => {
    const pool = gShuffle(cands); const out: NLTarget[] = [];
    for (const c of pool) { if (out.every(o => Math.abs(o.value - c.value) >= GAP)) out.push(c); if (out.length >= count) break; }
    return out;
  };
  const family = (d: number, max: number, count: number, coarse: boolean): NLQ => {
    const cands: NLTarget[] = [];
    for (let n = 1; n < d * max; n++) if (gGcd(n, d) === 1) cands.push({ value: n / d / max, label: ft(n, d) });
    const targets = chooseTargets(cands, count);
    return { targets, ticks: max === 1 ? halfTicks() : whole(max), minor: gridFor(d, max, coarse), snap: snapFor(d, max, []), tol };
  };
  if (L === 0) {
    const [n, d] = pick([[1, 2], [1, 4], [3, 4]]);
    return { targets: [{ value: n / d, label: ft(n, d) }], ticks: whole(1), minor: [0.25, 0.5, 0.75], snap: [0, 0.25, 0.5, 0.75, 1], tol };
  }
  if (L === 1) {
    const [n, d] = pick([[1, 3], [2, 3], [1, 5], [2, 5], [3, 5], [4, 5], [1, 8], [3, 8], [5, 8], [7, 8]]);
    return { targets: [{ value: n / d, label: ft(n, d) }], ticks: halfTicks(), minor: gridFor(d, 1, false), snap: snapFor(d, 1, []), tol };
  }
  if (L === 2) return family(pick([3, 5, 6, 8, 10, 12]), 1, 2, true);
  if (gRnd(0, 2) <= 1) return family(pick([6, 8, 9, 10, 12]), 1, 3, true);
  return family(pick([4, 6, 8]), 2, 2, true);
}

function NumberLineGame({ best, capLeft, onFinish, openChest, onExit }: { best: number; capLeft: number; onFinish: (score: number) => GameResult; openChest: (item: ChestQueueItem) => void; onExit: () => void }) {
  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready');
  const [hearts, setHearts] = useState<number>(NL_LIVES);
  const [score, setScore] = useState<number>(0);
  const [q, setQ] = useState<NLQ | null>(null);
  const [marks, setMarks] = useState<(number | null)[]>([]);
  const [active, setActive] = useState<number>(0);
  const [verdict, setVerdict] = useState<null | 'ok' | 'bad'>(null);
  const [okEach, setOkEach] = useState<boolean[]>([]);
  const [confirmEnd, setConfirmEnd] = useState<boolean>(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<boolean>(false);
  const marksRef = useRef<(number | null)[]>([]);
  const activeRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const heartsRef = useRef<number>(NL_LIVES);
  const doneRef = useRef<boolean>(false);
  const lastRef = useRef<string>('');
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => { timers.current.forEach(t => window.clearTimeout(t)); }, []);

  const setMarksBoth = (m: (number | null)[]) => { marksRef.current = m; setMarks(m); };
  const setActiveBoth = (i: number) => { activeRef.current = i; setActive(i); };

  const loadNext = (sc: number) => {
    const level = Math.floor(sc / 4);
    let nq = genNL(level);
    const key = (x: NLQ) => x.targets.map(t => t.label).join('|');
    for (let i = 0; i < 4 && key(nq) === lastRef.current; i++) nq = genNL(level);
    lastRef.current = key(nq);
    setQ(nq); setMarksBoth(nq.targets.map(() => null)); setActiveBoth(0); setVerdict(null); setOkEach([]);
  };
  const start = () => {
    scoreRef.current = 0; heartsRef.current = NL_LIVES; doneRef.current = false; lastRef.current = '';
    setScore(0); setHearts(NL_LIVES); setResult(null); setConfirmEnd(false);
    loadNext(0); setPhase('play'); TourAudio.pling();
  };
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    timers.current.forEach(t => window.clearTimeout(t)); timers.current = [];
    const res = onFinish(scoreRef.current);
    setConfirmEnd(false); setResult(res); setPhase('done');
    if (res.newBest) TourAudio.victory(); else TourAudio.fanfare();
  };
  const endGame = () => {
    if (!confirmEnd) { setConfirmEnd(true); later(() => setConfirmEnd(false), 3500); return; }
    finish();
  };
  const posFromEvent = (e: React.PointerEvent<HTMLDivElement>): number | null => {
    const el = trackRef.current; if (!el) return null;
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    // הצמדה לשנתה הקרובה, כשהקו מחולק בשנתות
    const pts = q ? q.snap : [];
    if (pts.length > 2) {
      let minGap = 1; for (let i = 1; i < pts.length; i++) minGap = Math.min(minGap, pts[i] - pts[i - 1]);
      let nearest = pts[0]; pts.forEach(t => { if (Math.abs(t - p) < Math.abs(nearest - p)) nearest = t; });
      if (Math.abs(nearest - p) <= minGap / 2) return nearest;
    }
    return p;
  };
  const locked = verdict !== null;
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (locked || !q) return;
    const p = posFromEvent(e); if (p === null) return;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    dragRef.current = true;
    // לחיצה ליד סימון קיים בוחרת אותו כדי לתקן. אחרת מציבים את היעד הפעיל
    let near = -1, nd = 0.05;
    marksRef.current.forEach((m, i) => { if (m !== null && Math.abs(m - p) < nd) { nd = Math.abs(m - p); near = i; } });
    if (near >= 0) setActiveBoth(near);
    else { const m = [...marksRef.current]; m[activeRef.current] = p; setMarksBoth(m); }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || locked) return;
    const p = posFromEvent(e); if (p === null) return;
    const m = [...marksRef.current];
    if (m[activeRef.current] === null) return;
    m[activeRef.current] = p; setMarksBoth(m);
  };
  const onUp = () => {
    if (!dragRef.current) return;
    dragRef.current = false;
    const m = marksRef.current; const nextFree = m.findIndex(x => x === null);
    if (nextFree >= 0 && m[activeRef.current] !== null) setActiveBoth(nextFree);
  };
  const allPlaced = marks.length > 0 && marks.every(m => m !== null);
  const check = () => {
    if (!q || !allPlaced || locked) return;
    const oks = q.targets.map((t, i) => Math.abs((marks[i] as number) - t.value) <= q.tol);
    setOkEach(oks);
    if (oks.every(Boolean)) {
      const sc = scoreRef.current + q.targets.length; scoreRef.current = sc; setScore(sc);
      setVerdict('ok'); TourAudio.good();
      later(() => loadNext(sc), 1100);
    } else {
      const h = heartsRef.current - 1; heartsRef.current = h; setHearts(h);
      setVerdict('bad'); TourAudio.oops();
    }
  };
  const next = () => { if (verdict !== 'bad') return; if (heartsRef.current <= 0) finish(); else loadNext(scoreRef.current); };
  const renderLabel = (l: string) => (l.includes('$') ? <MathText text={l} /> : l);
  const multi = !!q && q.targets.length > 1;

  return (
    <GameShell title="📏 קו המספרים" onExit={onExit} inProgress={phase === 'play'}>
      {phase === 'ready' && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <p className="text-slate-200 mb-3 leading-relaxed">מופיע שבר, ואתה מסמן על קו המספרים את המקום שלו. הקו מחולק בשנתות שעוזרות לספור, והסימון נצמד לשנתה. ברמות הגבוהות צריך לסמן כמה שברים יחד.</p>
          <p className="text-slate-400 text-sm mb-4">יש לך {NL_LIVES} לבבות. אם אחד הסימונים רחוק מדי, נלקח לב, והדיוק הנדרש גדל בהדרגה.</p>
          <p className="text-cyan-300 font-bold mb-1">השיא שלך: {best}</p>
          <p className="text-slate-500 text-xs mb-1">{capLeft > 0 ? `נשארו ${capLeft} מטבעות לצבירה היום` : 'הגעת לתקרת המטבעות להיום, אבל אפשר להמשיך לשחק על שיאים'}</p>
          <p className="text-amber-300/90 text-xs mb-1">🎁 {GAME_CHEST_MIN.numline} סימונים נכונים ומעלה מזכים בתיבה (עד {GAME_CHEST_MAX_PER_DAY} ביום)</p>
          <p className="text-amber-300/90 text-xs mb-5">2 מטבעות לכל סימון נכון, ומהסימון ה-{BOOST2_AFTER + 1} ואילך 3 מטבעות. סיבוב עם כמה שברים נחשב לפי מספר השברים</p>
          <button type="button" onClick={start} className="w-full bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-black text-lg py-4 rounded-2xl cursor-pointer">התחל</button>
        </div>
      )}

      {phase === 'play' && q && (
        <div className={`rounded-3xl p-4 border transition-colors ${verdict === 'ok' ? 'bg-emerald-500/10 border-emerald-400/40' : verdict === 'bad' ? 'bg-red-500/10 border-red-400/40' : 'bg-white/[0.04] border-white/10'}`}>
          <div className="flex items-center justify-between mb-3 text-sm font-black">
            <span className="text-white">ניקוד: {score}</span>
            <span className="text-lg tracking-wider" aria-label={`${hearts} לבבות`}>{Array.from({ length: NL_LIVES }).map((_, i) => (<span key={i} style={{ opacity: i < hearts ? 1 : 0.2 }}>❤️</span>))}</span>
          </div>
          <div className="bg-black/50 border border-white/10 rounded-2xl py-4 px-2 text-center mb-4">
            <div className="text-xs text-slate-400 mb-2">{multi ? 'סמן על הקו את כל המספרים (לחץ על מספר כדי לבחור אותו)' : 'סמן על הקו את'}</div>
            <div className="flex items-center justify-center gap-3 flex-wrap" dir="ltr">
              {q.targets.map((t, i) => {
                const isAct = !locked && active === i;
                const done = marks[i] !== null;
                return (
                  <button key={i} type="button" data-no-sound disabled={locked || !multi} onClick={() => setActiveBoth(i)}
                    className={`rounded-2xl border-2 px-4 py-1.5 font-black transition-all ${multi ? 'text-3xl' : 'text-5xl border-transparent'} ${verdict ? '' : isAct && multi ? 'scale-105' : ''}`}
                    style={multi ? { borderColor: isAct ? NL_COLORS[i] : 'rgba(255,255,255,0.15)', color: NL_COLORS[i], background: isAct ? 'rgba(255,255,255,0.08)' : 'transparent', opacity: !isAct && done ? 0.7 : 1 } : { color: '#a5f3fc' }}>
                    {renderLabel(t.label)}{multi && done ? ' ✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>
          <div dir="ltr" className="px-8 mb-3">
            <div ref={trackRef} data-no-sound className="relative h-44 select-none cursor-pointer" style={{ touchAction: 'none' }}
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              <div className="absolute left-0 right-0 top-[84px] h-1.5 rounded-full bg-slate-400/60" />
              {q.minor.map(m => (<div key={m} className="absolute w-px h-6 bg-slate-300/50" style={{ left: `${m * 100}%`, top: 78 }} />))}
              {q.ticks.map(t => (
                <div key={t.at} className="absolute" style={{ left: `${t.at * 100}%`, top: 72 }}>
                  <div className="w-0.5 h-8 bg-white -translate-x-1/2" />
                  <div className="absolute top-9 -translate-x-1/2 text-sm font-bold text-slate-200 whitespace-nowrap">{renderLabel(t.label)}</div>
                </div>
              ))}
              {verdict === 'bad' && q.targets.map((t, i) => (okEach[i] ? null : (
                <div key={'c' + i} className="absolute" style={{ left: `${t.value * 100}%`, top: 40 }}>
                  <div className="w-1 h-[60px] bg-emerald-400 -translate-x-1/2 rounded" />
                  <div className="absolute -top-6 -translate-x-1/2 text-emerald-300 text-sm font-black whitespace-nowrap">{renderLabel(t.label)}</div>
                </div>
              )))}
              {marks.map((m, i) => (m === null ? null : (
                <div key={'m' + i} className="absolute" style={{ left: `${m * 100}%`, top: 40 }}>
                  <div className="w-1 h-[60px] -translate-x-1/2 rounded" style={{ background: verdict ? (okEach[i] ? '#34d399' : '#f87171') : NL_COLORS[i] }} />
                  <div className="absolute -top-3 w-5 h-5 -translate-x-1/2 rounded-full border-2 border-white" style={{ background: verdict ? (okEach[i] ? '#34d399' : '#f87171') : NL_COLORS[i] }} />
                  {multi && <div className="absolute -top-10 -translate-x-1/2 text-xs font-black whitespace-nowrap" style={{ color: verdict ? (okEach[i] ? '#6ee7b7' : '#fca5a5') : NL_COLORS[i] }}>{renderLabel(q.targets[i].label)}</div>}
                </div>
              )))}
            </div>
          </div>
          <p className="text-center text-sm min-h-[20px] mb-3 text-amber-200">{verdict === 'ok' ? 'נכון!' : verdict === 'bad' ? 'לא מדויק. הסימון הירוק מראה את המקום הנכון' : !allPlaced ? (multi ? 'לחץ על הקו כדי לסמן את המספר הפעיל' : 'לחץ על הקו כדי לסמן') : 'אפשר לגרור לתיקון, ואז לחץ "בדוק"'}</p>
          {verdict === 'bad' ? (
            <button type="button" data-no-sound onClick={next} className="w-full bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-black py-3 rounded-xl cursor-pointer">{heartsRef.current <= 0 ? 'סיום ←' : 'הבא ←'}</button>
          ) : (
            <button type="button" data-no-sound onClick={check} disabled={!allPlaced || locked}
              className={`w-full font-black py-3 rounded-xl ${!allPlaced || locked ? 'bg-white/10 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-teal-500 to-cyan-500 text-white cursor-pointer'}`}>בדוק</button>
          )}
          <button type="button" data-no-sound onClick={endGame}
            className={`w-full mt-3 font-black py-2.5 rounded-xl cursor-pointer border-2 transition-colors ${confirmEnd ? 'bg-amber-500/25 border-amber-300 text-amber-100' : 'bg-transparent border-amber-400/40 text-amber-200 hover:bg-amber-500/10'}`}>
            {confirmEnd ? (score > 0 ? `לחץ שוב לסיום וקבלת הפרס (${score})` : 'לחץ שוב לסיום בלי פרס') : '🏁 סיים משחק וקבל פרס'}
          </button>
        </div>
      )}

      {phase === 'done' && result && (
        <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-center">
          <div className="text-5xl mb-2">{result.newBest ? '🏆' : '📏'}</div>
          <h3 className="text-2xl font-black text-white mb-1">{result.newBest ? 'שיא חדש!' : 'המשחק נגמר'}</h3>
          <p className="text-slate-300 mb-4">סימנת נכון <b className="text-teal-300 text-2xl">{score === 1 ? 'פעם אחת' : `${score} פעמים`}</b></p>
          <p className="text-slate-400 text-sm mb-4">השיא שלך: {Math.max(best, score)}{result.newBest && result.prevBest > 0 ? ` (קודם ${result.prevBest})` : ''}</p>
          <GameRewardBox result={result} />
          {result.chest && <GameChestButton item={result.chest} onOpen={openChest} />}
          <div className="flex gap-3">
            <button type="button" onClick={onExit} className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl cursor-pointer">חזרה</button>
            <button type="button" onClick={start} className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-black py-3 rounded-xl cursor-pointer">שחק שוב</button>
          </div>
        </div>
      )}
    </GameShell>
  );
}

function GameRewardBox({ result }: { result: GameResult }) {
  return (
    <div className="bg-amber-400/10 border border-amber-400/40 rounded-2xl p-4 mb-5">
      {result.coins > 0 ? (
        <p className="font-black text-2xl text-amber-300" dir="ltr">+<CountUp value={result.coins} fromZero sound="always" /> <CoinIcon /></p>
      ) : (
        <p className="text-slate-300 text-sm">{result.capLeft <= 0 ? 'הגעת לתקרת המטבעות להיום. מחר מתחדש.' : 'הפעם לא נצברו מטבעות. כל תשובה או רמה שנפתרת מוסיפה מטבעות.'}</p>
      )}
      {result.coins > 0 && <p className="text-slate-500 text-xs mt-1">{result.capLeft > 0 ? `נשארו ${result.capLeft} מטבעות לצבירה היום` : 'זו הייתה התקרה להיום'}</p>}
    </div>
  );
}

function GamesView({ stats, capLeft, selectedGrade, showBasics, openBasics, onFinish, openChest, openBotBattle }: { stats: GameStats; capLeft: number; selectedGrade: string; showBasics: boolean; openBasics: () => void; onFinish: (game: GameKey, score: number) => GameResult; openChest: (item: ChestQueueItem) => void; openBotBattle: () => void }) {
  const [active, setActive] = useState<null | GameKey>(null);
  if (active === 'speed') return <SpeedRound best={stats.speed} capLeft={capLeft} onFinish={(s) => onFinish('speed', s)} openChest={openChest} onExit={() => setActive(null)} />;
  if (active === 'survival') return <SurvivalGame initialGrade={selectedGrade} best={stats.survival} capLeft={capLeft} onFinish={(s) => onFinish('survival', s)} openChest={openChest} onExit={() => setActive(null)} />;
  if (active === 'target') return <TargetNumberGame best={stats.target} capLeft={capLeft} onFinish={(s) => onFinish('target', s)} openChest={openChest} onExit={() => setActive(null)} />;
  if (active === 'mistake') return <MistakeGame best={stats.mistake} capLeft={capLeft} onFinish={(s) => onFinish('mistake', s)} openChest={openChest} onExit={() => setActive(null)} />;
  if (active === 'numline') return <NumberLineGame best={stats.numline} capLeft={capLeft} onFinish={(s) => onFinish('numline', s)} openChest={openChest} onExit={() => setActive(null)} />;
  if (active === 'tf') return <TrueFalseGame best={stats.tf} capLeft={capLeft} onFinish={(s) => onFinish('tf', s)} openChest={openChest} onExit={() => setActive(null)} />;
  const card = 'text-right bg-white/[0.04] hover:bg-white/[0.07] border rounded-3xl p-5 transition-all cursor-pointer w-full';
  return (
    <div data-tour="games-main" className="animate-fadeIn pt-2 max-w-xl mx-auto">
      <header className="text-center mb-6">
        <h1 className="text-3xl md:text-4xl font-black mb-1" style={{ color: '#ffffff' }}>משחקים</h1>
        <p className="text-slate-400 text-sm">{capLeft > 0 ? `אפשר לצבור עוד ${capLeft} מטבעות היום` : 'הגעת לתקרת המטבעות להיום, אבל שיאים תמיד נשמרים'}</p>
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button type="button" onClick={() => setActive('speed')} className={`${card} border-cyan-400/30`}>
          <div className="text-3xl mb-1">⚡</div>
          <div className="text-lg font-black text-white">סבב מהירות</div>
          <div className="text-xs text-slate-400 mb-3">{SPEED_SECONDS} שניות, חשבון בראש</div>
          <div className="text-sm font-bold text-cyan-300">השיא שלך: {stats.speed}</div>
        </button>
        <button type="button" onClick={() => setActive('survival')} className={`${card} border-rose-400/30`}>
          <div className="text-3xl mb-1">❤️</div>
          <div className="text-lg font-black text-white">הישרדות</div>
          <div className="text-xs text-slate-400 mb-3">3 לבבות, 3 נושאים לבחירה</div>
          <div className="text-sm font-bold text-rose-300">השיא שלך: {stats.survival}</div>
        </button>
        <button type="button" onClick={() => setActive('target')} className={`${card} border-fuchsia-400/30`}>
          <div className="text-3xl mb-1">🧩</div>
          <div className="text-lg font-black text-white">מספר היעד</div>
          <div className="text-xs text-slate-400 mb-3">בונים את היעד, רמות בלי סוף</div>
          <div className="text-sm font-bold text-fuchsia-300">השיא שלך: {stats.target} רמות</div>
        </button>
        <button type="button" onClick={() => setActive('tf')} className={`${card} border-emerald-400/30`}>
          <div className="text-3xl mb-1">✅</div>
          <div className="text-lg font-black text-white">נכון או לא נכון</div>
          <div className="text-xs text-slate-400 mb-3">החלטה מהירה, 3 לבבות</div>
          <div className="text-sm font-bold text-emerald-300">השיא שלך: {stats.tf}</div>
        </button>
        <button type="button" onClick={() => setActive('mistake')} className={`${card} border-sky-400/30`}>
          <div className="text-3xl mb-1">🔍</div>
          <div className="text-lg font-black text-white">מצא את הטעות</div>
          <div className="text-xs text-slate-400 mb-3">פתרון עם טעות אחת, מוצאים איפה</div>
          <div className="text-sm font-bold text-sky-300">השיא שלך: {stats.mistake}</div>
        </button>
        <button type="button" onClick={() => setActive('numline')} className={`${card} border-teal-400/30`}>
          <div className="text-3xl mb-1">📏</div>
          <div className="text-lg font-black text-white">קו המספרים</div>
          <div className="text-xs text-slate-400 mb-3">מסמנים שברים על קו עם שנתות</div>
          <div className="text-sm font-bold text-teal-300">השיא שלך: {stats.numline}</div>
        </button>
        <button type="button" onClick={openBotBattle} className={`${card} border-orange-400/30`}>
          <div className="text-3xl mb-1">⚔️</div>
          <div className="text-lg font-black text-white">קרב מול הבוט</div>
          <div className="text-xs text-slate-400 mb-3">קל, בינוני או קשה, עם תיבת פרס</div>
          <div className="text-sm font-bold text-orange-300">בחר רמה והתחל</div>
        </button>
        {showBasics && (
          <button type="button" data-tour="basics" onClick={openBasics} className={`${card} border-emerald-400/30`}>
            <div className="text-3xl mb-1">🧭</div>
            <div className="text-lg font-black text-white">מסע תרגול בסיסי</div>
            <div className="text-xs text-slate-400 mb-3">תחנות שמחזקות את היסודות, עם תיבות בדרך</div>
            <div className="text-sm font-bold text-emerald-300">המשך את המסע</div>
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  // פונקציית "רנדום" דטרמיניסטית - הועברה לכאן (לתחילת הקומפוננטה) כי כמה תכונות
  // (המשימות היומיות, טבלת המובילים) צריכות אותה כבר בזמן הרינדור הראשון,
  // לפני שאר ההגדרות בהמשך הקומפוננטה - אחרת מתקבלת שגיאת ReferenceError שמפילה את כל האפליקציה
  // פונקציית "רנדום" דטרמיניסטית - אותו seed תמיד ייתן אותה תוצאה (כדי שכולם יראו את אותם המספרים לבוטים)
  const seededRandom = (seed: string): number => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) {
      h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
    }
    h = h ^ (h >>> 16);
    h = Math.imul(h, 0x45d9f3b);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  };

  const [passwordInput, setPasswordInput] = useState<string>('');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string>('');

  // ==========================================================
  // התחברות אישית של כל תלמיד (שכבה שנייה, מעל קוד הגישה)
  // ==========================================================
  const [supabaseUser, setSupabaseUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false); // האם כבר בדקנו אם יש session שמור
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [showAuthForm, setShowAuthForm] = useState<boolean>(false); // מסך ההיכרות (לוגו + הסבר) מוצג קודם, ורק בלחיצה עוברים לטופס עצמו
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [signupFullName, setSignupFullName] = useState<string>(''); // נדרש רק בהרשמה - שם מלא (פרטי+משפחה), כדי שיופיע נכון בדף הניהול
  const [authError, setAuthError] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [profileHydrated, setProfileHydrated] = useState<boolean>(false); // האם כבר טענו את הנתונים מהשרת (מונע שכתוב שגוי)

  // ==========================================================
  // אישור ידני של תלמידים חדשים (סוגר את הפרצה שבה מישהו משתף את קוד הגישה)
  // ==========================================================
  const [approvalStatus, setApprovalStatus] = useState<'pending' | 'approved' | 'rejected'>('approved');

  // הודעה מהמנהל (עם אפשרות למטבעות בונוס) - מוצגת עם פעמון ליד המטבעות/רצף, נעלמת אחרי שנצפתה
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [pendingMessageCoins, setPendingMessageCoins] = useState<number>(0);
  const [messageModalOpen, setMessageModalOpen] = useState<boolean>(false);
  const [giftChestOpened, setGiftChestOpened] = useState<boolean>(false); // האם התלמיד כבר פתח את תיבת המתנה מהמורה

  const handleDismissMessage = async () => {
    setMessageModalOpen(false);
    setGiftChestOpened(false);
    setPendingMessage(null);
    setPendingMessageCoins(0);
    if (supabaseUser) {
      await supabase.from('profiles').update({ pending_message: null, pending_message_coins: 0 }).eq('id', supabaseUser.id);
    }
  };

  // דף ניהול נפרד לגמרי - נכנסים אליו רק עם ?admin=1 בכתובת, ולא דרך המסך הרגיל של התלמידים
  const [isAdminMode] = useState<boolean>(() => new URLSearchParams(window.location.search).get('admin') === '1');
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [adminError, setAdminError] = useState<string>('');
  const [adminLoading, setAdminLoading] = useState<boolean>(false);
  const [adminAuthedUserId, setAdminAuthedUserId] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [pendingProfiles, setPendingProfiles] = useState<any[]>([]);
  const [approvedProfiles, setApprovedProfiles] = useState<any[]>([]);
  const [rejectedProfiles, setRejectedProfiles] = useState<any[]>([]);
  const [adminActionBusyId, setAdminActionBusyId] = useState<string | null>(null);
  const [messageComposerId, setMessageComposerId] = useState<string | null>(null); // איזה תלמיד פתוח לכתיבת הודעה כרגע
  const [messageDraft, setMessageDraft] = useState<string>('');
  const [messageCoinsDraft, setMessageCoinsDraft] = useState<string>('');
  const [certificateStudent, setCertificateStudent] = useState<any>(null); // התלמיד שהתעודה השבועית שלו פתוחה כרגע
  const [certificateNote, setCertificateNote] = useState<string>(''); // פסקה אישית שהמורה כותב לתעודה הספציפית הזו
  const [gradeLogOpenId, setGradeLogOpenId] = useState<string | null>(null); // איזה תלמיד מציג כרגע את היסטוריית שינויי הכיתה שלו

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    setAdminLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: adminEmail.trim(), password: adminPassword });
    if (error || !data.user) {
      setAdminError('אימייל או סיסמה שגויים.');
      setAdminLoading(false);
      return;
    }
    const { data: profileRow } = await supabase.from('profiles').select('is_admin').eq('id', data.user.id).maybeSingle();
    if (!profileRow?.is_admin) {
      setAdminError('למשתמש הזה אין הרשאת ניהול.');
      await supabase.auth.signOut();
      setAdminLoading(false);
      return;
    }
    setAdminAuthedUserId(data.user.id);
    setAdminLoading(false);
  };

  const handleAdminLogout = async () => {
    await supabase.auth.signOut();
    setAdminAuthedUserId(null);
    setAdminEmail('');
    setAdminPassword('');
    setPendingProfiles([]);
    setRejectedProfiles([]);
    setApprovedProfiles([]);
    setMessageComposerId(null);
    setMessageDraft('');
    setMessageCoinsDraft('');
  };

  const loadPendingProfiles = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('approval_status', 'pending');
    setPendingProfiles(data ?? []);
  };

  const loadRejectedProfiles = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('approval_status', 'rejected');
    setRejectedProfiles(data ?? []);
  };

  const loadApprovedProfiles = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('approval_status', 'approved').eq('is_admin', false);
    setApprovedProfiles(data ?? []);
  };

  useEffect(() => {
    if (!adminAuthedUserId) return;
    loadPendingProfiles();
    loadRejectedProfiles();
    loadApprovedProfiles();
  }, [adminAuthedUserId]);

  const handleSendMessage = async (student: any) => {
    if (!messageDraft.trim()) {
      alert('כתוב הודעה קודם');
      return;
    }
    const coinsToAdd = parseInt(messageCoinsDraft, 10) || 0;
    setAdminActionBusyId(student.id);
    const newCoins = (student.coins || 0) + coinsToAdd;
    const { error } = await supabase
      .from('profiles')
      .update({ pending_message: messageDraft.trim(), pending_message_coins: coinsToAdd, coins: newCoins })
      .eq('id', student.id);
    if (!error) {
      setApprovedProfiles(prev => prev.map(p => (p.id === student.id ? { ...p, coins: newCoins } : p)));
      setMessageComposerId(null);
      setMessageDraft('');
      setMessageCoinsDraft('');
    } else {
      alert('השליחה נכשלה: ' + error.message);
    }
    setAdminActionBusyId(null);
  };

  const handleApproveUser = async (userId: string) => {
    setAdminActionBusyId(userId);
    const { error } = await supabase.from('profiles').update({ approval_status: 'approved' }).eq('id', userId);
    if (!error) {
      // מוציאים משתי הרשימות - כי אישור יכול לבוא גם מ"ממתינים" וגם כביטול דחייה מ"נדחו"
      setPendingProfiles(prev => prev.filter(p => p.id !== userId));
      setRejectedProfiles(prev => prev.filter(p => p.id !== userId));
      loadApprovedProfiles();
    } else {
      alert('האישור נכשל: ' + error.message);
    }
    setAdminActionBusyId(null);
  };

  const handleRejectUser = async (userId: string) => {
    setAdminActionBusyId(userId);
    const { data, error } = await supabase.from('profiles').update({ approval_status: 'rejected' }).eq('id', userId).select().maybeSingle();
    if (!error) {
      setPendingProfiles(prev => prev.filter(p => p.id !== userId));
      setApprovedProfiles(prev => prev.filter(p => p.id !== userId));
      if (data) setRejectedProfiles(prev => [...prev, data]);
    } else {
      alert('הדחייה נכשלה: ' + error.message);
    }
    setAdminActionBusyId(null);
  };

  // ניהול מסכים: 'home' (תרגול), 'exam_landing' (לובי מבחן), 'exam_active' (מבחן פעיל), 'exam_summary' (דף סיכום)
  const [currentView, setCurrentView] = useState<'home' | 'games' | 'exam_landing' | 'exam_active' | 'exam_summary' | 'progress' | 'account' | 'legal'>('home');
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms'>('privacy');

  // הגדרות המבחן וצבירת המטבעות
  const [examDifficulty, setExamDifficulty] = useState<'easy' | 'hard'>('easy');
  const [examSelectedTopics, setExamSelectedTopics] = useState<string[]>([]);
  const [coins, setCoins] = useState<number>(0);
  // מטבעות שנצברו במבחן הנוכחי בלבד (לצורך הצגה במסך הסיכום) - מתאפס בתחילת כל מבחן, לא נשמר בשרת
  const [examCoinsEarned, setExamCoinsEarned] = useState<number>(0);
  const [examHistory, setExamHistory] = useState<ExamHistoryItem[]>([]);
  const [examPool, setExamPool] = useState<QuestionItem[]>([]);
  const [examCurrentIndex, setExamCurrentIndex] = useState<number>(0);

  // טיימר המבחן - 12 דקות (720 שניות) שסופרות למטה עד 0
  const EXAM_DURATION_SECONDS = 12 * 60;
  const [examTimeLeft, setExamTimeLeft] = useState<number>(EXAM_DURATION_SECONDS);
  const examTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [selectedGrade, setSelectedGrade] = useState<string>('');
  // עקבות שינויי כיתה - כל שינוי (לא הבחירה הראשונה) נרשם כאן כדי שתוכל להבחין בדף הניהול אם תלמיד "גולש" לכיתה קלה יותר לצבירת מטבעות
  const [gradeChangeLog, setGradeChangeLog] = useState<{ from: string; to: string; at: string }[]>([]);

  const handleGradeChange = (newGrade: string) => {
    if (selectedGrade && selectedGrade !== newGrade) {
      setGradeChangeLog(prev => [...prev, { from: selectedGrade, to: newGrade, at: new Date().toISOString() }]);
    }
    setSelectedGrade(newGrade);
  };
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const FOCUS_WEAKNESS_TOPIC = '__FOCUS_WEAKNESS__'; // ערך מיוחד שמסמן "תרגול ממוקד חולשות" (כמה נושאים ביחד)
  const FOCUS_MISTAKES_TOPIC = '__FOCUS_MISTAKES__'; // ערך מיוחד שמסמן "תרגול ממוקד טעויות" - רק שאלות שהתלמיד טעה בהן ועדיין לא תיקן
  const [wrongQuestionIds, setWrongQuestionIds] = useState<number[]>([]); // מזהי שאלות שהתלמיד טעה בהן; מוסר ברגע שהוא עונה עליהן נכון

  // ==========================================================
  // עזרת AI - רמז (לא תשובה!) ממורה וירטואלי, עד AI_HELP_DAILY_LIMIT פעמים ביום
  // ==========================================================
  const AI_HELP_DAILY_LIMIT = 5;
  const [aiHelpUsedToday, setAiHelpUsedToday] = useState<number>(0);
  const [aiHelpDate, setAiHelpDate] = useState<string>('');
  const [aiHelpLoading, setAiHelpLoading] = useState<boolean>(false);
  const [aiHelpModalOpen, setAiHelpModalOpen] = useState<boolean>(false);
  const [aiHelpHintText, setAiHelpHintText] = useState<string>('');
  const [aiHelpError, setAiHelpError] = useState<string>('');

  const handleAiHelp = async () => {
    if (!activeQuestion) return;
    const today = new Date().toISOString().slice(0, 10);
    const usedToday = aiHelpDate === today ? aiHelpUsedToday : 0;
    if (usedToday >= AI_HELP_DAILY_LIMIT) {
      setAiHelpModalOpen(true);
      setAiHelpHintText('');
      setAiHelpError(`ניצלת את כל ${AI_HELP_DAILY_LIMIT} העזרות ל-AI שלך להיום - חזור/י מחר!`);
      return;
    }
    setAiHelpModalOpen(true);
    setAiHelpLoading(true);
    setAiHelpHintText('');
    setAiHelpError('');
    try {
      const { data, error } = await supabase.functions.invoke('ai-hint', {
        body: { question: activeQuestion.question },
      });
      if (error || !data?.hint) {
        setAiHelpError('לא הצלחתי לקבל רמז כרגע, נסה/י שוב בעוד רגע.');
      } else {
        setAiHelpHintText(data.hint);
        setAiHelpDate(today);
        setAiHelpUsedToday(usedToday + 1);
      }
    } catch (e) {
      setAiHelpError('לא הצלחתי לקבל רמז כרגע, נסה/י שוב בעוד רגע.');
    }
    setAiHelpLoading(false);
  };

  // עזרת AI - הסבר מפורט יותר אחרי צפייה בפתרון, מתייחס גם לתשובת התלמיד
  // ==========================================================
  const AI_EXPLAIN_DAILY_LIMIT = 5;
  const [aiExplainUsedToday, setAiExplainUsedToday] = useState<number>(0);
  const [aiExplainDate, setAiExplainDate] = useState<string>('');
  const [aiExplainLoading, setAiExplainLoading] = useState<boolean>(false);
  const [aiExplainModalOpen, setAiExplainModalOpen] = useState<boolean>(false);
  const [aiExplainText, setAiExplainText] = useState<string>('');
  const [aiExplainError, setAiExplainError] = useState<string>('');

  const handleAiExplain = async () => {
    if (!activeQuestion) return;
    const today = new Date().toISOString().slice(0, 10);
    const usedToday = aiExplainDate === today ? aiExplainUsedToday : 0;
  
    setAiExplainModalOpen(true);
    setAiExplainLoading(true);
    setAiExplainText('');
    setAiExplainError('');
    try {
      const { data, error } = await supabase.functions.invoke('ai-explain', {
        body: {
          question: activeQuestion.question,
          solution: activeQuestion.solution,
          correctAnswer: activeQuestion.correctAnswer,
          studentAnswer: userAnswer,
        },
      });
      if (error || !data?.explanation) {
        setAiExplainError('לא הצלחתי לקבל הסבר כרגע, נסה/י שוב בעוד רגע.');
      } else {
        setAiExplainText(data.explanation);
        setAiExplainDate(today);
        setAiExplainUsedToday(usedToday + 1);
      }
    } catch (e) {
      setAiExplainError('לא הצלחתי לקבל הסבר כרגע, נסה/י שוב בעוד רגע.');
    }
    setAiExplainLoading(false);
  };

  // ==========================================================
  // "הבס את הבוט" - דו-קרב מדומה. סיבובים עולים לפי רמה (מאתגר בכוונה - לא קל לנצח).
  // כל תשובה נכונה מזכה מיד ב-10 מטבעות; ניצחון מוסיף בונוס גדול לפי רמה.
  // טעות אחת = המשחק נגמר מיד (הבוט "מנצח"), אבל מה שכבר נצבר נשאר.
  // ==========================================================
  const BOT_BATTLE_LEVELS: Record<'easy' | 'medium' | 'hard', { rounds: number; boxMin: number; boxMax: number; boxName: string; boxEmoji: string; label: string }> = {
    easy: { rounds: 8, boxMin: 150, boxMax: 250, boxName: 'תיבה רגילה', boxEmoji: '📦', label: 'קל' },
    medium: { rounds: 12, boxMin: 250, boxMax: 400, boxName: 'תיבה נדירה', boxEmoji: '🎁', label: 'בינוני' },
    hard: { rounds: 17, boxMin: 400, boxMax: 800, boxName: 'תיבה מטורפת', boxEmoji: '💎', label: 'קשה' },
  };
  const BOT_BATTLE_COINS_PER_QUESTION = 10;

  // מגרילים פרס תיבה בקפיצות של 5, בטווח שנקבע לרמת הקושי
  const rollBoxReward = (min: number, max: number): number => {
    const steps = Math.floor((max - min) / 5) + 1;
    return min + Math.floor(Math.random() * steps) * 5;
  };

  // רמת הקושי בפועל עולה בהדרגה לאורך הקרב, גם אם נבחרה רמה "קשה" מראש -
  // כך שהתרגיל הראשון תמיד קל, וזה נשאר אדפטיבי גם בתוך המשחק הזה
  const getBotBattleDifficulty = (round: number, level: 'easy' | 'medium' | 'hard'): 'easy' | 'medium' | 'hard' => {
    const targetRounds = BOT_BATTLE_LEVELS[level].rounds;
    const progress = round / targetRounds;
    if (level === 'easy') return 'easy';
    if (level === 'medium') return progress < 0.35 ? 'easy' : 'medium';
    if (progress < 0.3) return 'easy';
    if (progress < 0.65) return 'medium';
    return 'hard';
  };

  const [botBattleOpen, setBotBattleOpen] = useState<boolean>(false);
  const [botBattleStage, setBotBattleStage] = useState<'select' | 'playing' | 'bot_turn' | 'bot_defeated' | 'box_opening' | 'won' | 'lost'>('select');
  const [botBattleLevel, setBotBattleLevel] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [botBattleTopic, setBotBattleTopic] = useState<string>('');
  const [botBattleRound, setBotBattleRound] = useState<number>(0);
  const [botBattleQuestion, setBotBattleQuestion] = useState<QuestionItem | null>(null);
  const [botBattleAnswer, setBotBattleAnswer] = useState<string>('');
  const [botBattleCoinsEarned, setBotBattleCoinsEarned] = useState<number>(0);
  // תיבת פרס בסיום הקרב - הסכום מוגרל ברגע הניצחון, ומוצג עם אנימציית פתיחה לפני שהוא נזקף למטבעות
  const [botBattleBoxReward, setBotBattleBoxReward] = useState<number>(0);
  const [botBattleBoxStage, setBotBattleBoxStage] = useState<'ready' | 'shaking' | 'opened'>('ready');
  const botBattleSeenIdsRef = useRef<number[]>([]);
  const [botTurnQuestion, setBotTurnQuestion] = useState<QuestionItem | null>(null);
  const [botTurnAnswered, setBotTurnAnswered] = useState<boolean>(false);
  const [botTurnWrong, setBotTurnWrong] = useState<boolean>(false);
  const [warningPressed, setWarningPressed] = useState<boolean>(false);
  const warningPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openBotBattle = () => {
    setBotBattleOpen(true);
    setBotBattleStage('select');
    setBotBattleLevel('easy');
    setBotBattleTopic('');
    setBotBattleRound(0);
    setBotBattleQuestion(null);
    setBotBattleAnswer('');
    setBotBattleCoinsEarned(0);
    setBotBattleBoxReward(0);
    setBotBattleBoxStage('ready');
    setBotTurnQuestion(null);
    setBotTurnAnswered(false);
    setBotTurnWrong(false);
    botBattleSeenIdsRef.current = [];
  };

  const handleWarningPressStart = () => {
    setWarningPressed(true);
    warningPressTimer.current = setTimeout(() => {
      setWarningPressed(false);
      openBotBattle();
    }, 1400);
  };

  const handleWarningPressEnd = () => {
    setWarningPressed(false);
    if (warningPressTimer.current) {
      clearTimeout(warningPressTimer.current);
      warningPressTimer.current = null;
    }
  };

  const startBotBattle = () => {
    if (!botBattleTopic) return;
    const q = selectRandomQuestion(selectedGrade, botBattleTopic, getBotBattleDifficulty(0, botBattleLevel), []);
    botBattleSeenIdsRef.current = q ? [q.id] : [];
    setBotBattleQuestion(q);
    setBotBattleRound(0);
    setBotBattleCoinsEarned(0);
    setBotBattleAnswer('');
    setBotBattleStage('playing');
  };

  const submitBotBattleAnswer = (answer: string) => {
    if (!botBattleQuestion || botBattleStage !== 'playing') return;
    const isCorrect = answer.trim() === botBattleQuestion.correctAnswer.trim();
    if (!isCorrect) {
      TourAudio.lose();
      setBotBattleStage('lost');
      return;
    }
    TourAudio.rise(botBattleRound + 1);
    addCoins(BOT_BATTLE_COINS_PER_QUESTION);
    setBotBattleCoinsEarned(prev => prev + BOT_BATTLE_COINS_PER_QUESTION);
    const newRound = botBattleRound + 1;
    const targetRounds = BOT_BATTLE_LEVELS[botBattleLevel].rounds;
    setBotBattleRound(newRound);

    if (newRound >= targetRounds) {
      // תור אחרון - הבוט "חושב" יותר זמן ולבסוף טועה, עם אנימציית הבסה לפני מסך הניצחון
      const difficultyNow = getBotBattleDifficulty(newRound, botBattleLevel);
      const btQ = selectRandomQuestion(selectedGrade, botBattleTopic, difficultyNow, []);
      setBotTurnQuestion(btQ);
      setBotTurnAnswered(false);
      setBotTurnWrong(false);
      setBotBattleStage('bot_turn');

      setTimeout(() => {
        setBotTurnAnswered(true);
        setBotTurnWrong(true);
      }, 4200);

      setTimeout(() => {
        setBotBattleStage('bot_defeated');
        TourAudio.victory();
      }, 5600);

      setTimeout(() => {
        // רק מציגים תיבה שמחכה ללחיצה - הפרס לא מוגרל ולא נזקף עד שהתלמיד ילחץ עליה בפועל
        setBotTurnQuestion(null);
        setBotTurnAnswered(false);
        setBotTurnWrong(false);
        setBotBattleBoxStage('ready');
        setBotBattleStage('box_opening');
      }, 8000);
      return;
    }

    // "תור הבוט" - מוצג תרגיל אמיתי על המסך, ואז מסמנים שהבוט "פתר" אותו נכון
    const difficultyNow = getBotBattleDifficulty(newRound, botBattleLevel);
    const btQ = selectRandomQuestion(selectedGrade, botBattleTopic, difficultyNow, []);
    setBotTurnQuestion(btQ);
    setBotTurnAnswered(false);
    setBotBattleStage('bot_turn');

    setTimeout(() => setBotTurnAnswered(true), 2700);

    setTimeout(() => {
      const nextQ = selectRandomQuestion(selectedGrade, botBattleTopic, difficultyNow, botBattleSeenIdsRef.current);
      if (nextQ) botBattleSeenIdsRef.current = [...botBattleSeenIdsRef.current, nextQ.id];
      setBotBattleQuestion(nextQ);
      setBotBattleAnswer('');
      setBotTurnQuestion(null);
      setBotTurnAnswered(false);
      setBotBattleStage('playing');
    }, 3400);
  };

  // התלמיד לוחץ בפועל על תיבת הפרס בסיום קרב הבוט - רק אז מגרילים את הסכום ומריצים את אנימציית הפתיחה
  const handleOpenBotBattleBox = () => {
    if (botBattleStage !== 'box_opening' || botBattleBoxStage !== 'ready') return;
    const tier = BOT_BATTLE_LEVELS[botBattleLevel];
    const reward = rollBoxReward(tier.boxMin, tier.boxMax);
    setBotBattleBoxReward(reward);
    setBotBattleBoxStage('shaking');
    TourAudio.charge();
    setTimeout(() => { setBotBattleBoxStage('opened'); TourAudio.chest('gold'); }, 1500);
    setTimeout(() => {
      addCoins(reward);
      setBotBattleCoinsEarned(prev => prev + reward);
      setBotBattleStage('won');
      bumpDailyTask('botBattlesWonToday');
      if (botBattleLevel === 'hard') bumpDailyTask('hardBotBattleWonToday');
    }, 2200);
  };

  const [focusTopicsList, setFocusTopicsList] = useState<string[]>([]);
  const [selectedSubTopics, setSelectedSubTopics] = useState<string[]>([]);
  const [currentDifficulty, setCurrentDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [activeQuestion, setActiveQuestion] = useState<QuestionItem | null>(null);
  const [answeredIds, setAnsweredIds] = useState<number[]>([]); 
  // מעקב "סיבוב תרגול נוכחי" בלבד - אילו שאלות כבר עלו בסיבוב הזה, כדי לא לחזור עליהן. מתאפס בכל כניסה לנושא, לא נשמר בשרת.
  const [sessionSeenIds, setSessionSeenIds] = useState<number[]>([]);
  // מעקב מצטבר לפי נושא: כמה שאלות נוסו וכמה מהן נענו נכון (משמש לחישוב אחוז הצלחה אמיתי ולזיהוי "נושא חלש")
  const [topicStats, setTopicStats] = useState<Record<string, { attempted: number; correct: number }>>({});

  // ==========================================
  // מד כרטיס-פרס: גלובלי לכל הנושאים - כל תשובה נכונה מקדמת אותו (תשובה שגויה לא משפיעה).
  // מתחיל מסף של 10, וכל פעם שהמד מתמלא והתלמיד פותח קלף - הסף עולה ב-5 (10 -> 15 -> 20 ...)
  // ==========================================
  const [cardMeterProgress, setCardMeterProgress] = useState<number>(0);
  const [cardMeterThreshold, setCardMeterThreshold] = useState<number>(10);
  const [cardMeterReady, setCardMeterReady] = useState<boolean>(false); // המד מלא, ממתין ללחיצה על הקלף
  const [cardRevealOpen, setCardRevealOpen] = useState<boolean>(false); // מודאל בחירת 3 הקלפים פתוח
  const [cardPrizes, setCardPrizes] = useState<number[]>([0, 0, 0]); // 3 הפרסים שהוגרלו מראש (לפני שהתלמיד בחר)
  const [cardPickedIndex, setCardPickedIndex] = useState<number | null>(null);
  const [cardsFlipped, setCardsFlipped] = useState<boolean[]>([false, false, false]);
  const [cardRevealStage, setCardRevealStage] = useState<'choosing' | 'revealing' | 'done'>('choosing');
  const [oddsInfoOpen, setOddsInfoOpen] = useState<boolean>(false); // מודאל טבלת הסיכויים לזכייה

  // טבלת הפרסים והסתברויות הזכייה (יורדות ככל שהפרס גדול). סה"כ המשקלים = 100.
  const CARD_PRIZES: { value: number; weight: number }[] = [
    { value: 80, weight: 30 },
    { value: 100, weight: 25 },
    { value: 200, weight: 20 },
    { value: 500, weight: 13 },
    { value: 750, weight: 7 },
    { value: 1000, weight: 4 },
    { value: 5000, weight: 1 }, // פרס ענק - נדיר במיוחד
  ];
  const GRAND_PRIZE_VALUE = 5000;

  const pickWeightedPrize = (): number => {
    const totalWeight = CARD_PRIZES.reduce((sum, p) => sum + p.weight, 0);
    let rand = Math.random() * totalWeight;
    for (const p of CARD_PRIZES) {
      if (rand < p.weight) return p.value;
      rand -= p.weight;
    }
    return CARD_PRIZES[0].value;
  };
  
  const [userAnswer, setUserAnswer] = useState<string>('');
  const [feedback, setFeedback] = useState<{ status: 'correct' | 'wrong' | 'info' | '', message: string }>({ status: '', message: '' });
  const [showSolution, setShowSolution] = useState<boolean>(false);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState<boolean>(false);
  
  const [streak, setStreak] = useState<number>(0); 
  const [combo, setCombo] = useState<number>(0); // רצף תשובות נכונות (תרגול ומבחן), מתאפס בטעות
  const [hapticOn, setHapticOn] = useState<boolean>(() => Haptics.isOn());
  const [wrongStreak, setWrongStreak] = useState<number>(0);
  const [pendingDifficulty, setPendingDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');

  // ==========================================
  // פרופיל אישי של התלמיד - כרגע נשמר רק ב-state (זיכרון), מובנה כך שיהיה קל
  // לחבר בעתיד ל-Supabase (טבלת profiles, עמודה per key כאן, upsert לפי user id)
  // ==========================================
  interface StudentProfile {
    firstName: string;
    lastName: string;
    grade: string;
    mathLove: number; // 1-5
    lastExamGrade: string;
    school: string;
    weakTopics: string; // טקסט חופשי
  }
  const emptyProfile: StudentProfile = { firstName: '', lastName: '', grade: '', mathLove: 3, lastExamGrade: '', school: '', weakTopics: '' };
  const [profile, setProfile] = useState<StudentProfile>(emptyProfile);
  const [profileSaved, setProfileSaved] = useState<boolean>(false);
  const [showProfileForm, setShowProfileForm] = useState<boolean>(false);
  const [profileDraft, setProfileDraft] = useState<StudentProfile>(emptyProfile);

  // TODO בעתיד: כאן תהיה קריאה ל-Supabase, למשל:
  // await supabase.from('profiles').upsert({ id: currentUserId, ...profileDraft });
  const saveProfile = () => {
    setProfile(profileDraft);
    setProfileSaved(true);
    setShowProfileForm(false);
  };

  // ==========================================
  // רצף ימי תרגול (Streak)
  // TODO בעתיד: lastPracticeDate ו-streak יעברו להיות עמודות בטבלת profiles ב-Supabase,
  // ויתעדכנו שם בכל כניסה במקום רק ב-state המקומי (שמתאפס ברענון).
  // ==========================================
  const [dayStreak, setDayStreak] = useState<number>(0);
  const [lastPracticeDate, setLastPracticeDate] = useState<string | null>(null);

  // בונוס הרצף (כל 7 ימים): שומרים באיזה ערך רצף כבר נוצל הבונוס, כדי שאי אפשר לקבל אותו פעמיים.
  // אם הרצף נשבר ומתחיל מחדש, הסימון מתאפס ואפשר לקבל שוב כשמגיעים שוב ל-7.
  const [streakBonusMarker, setStreakBonusMarker] = useState<number>(0);
  const [streakRushOpen, setStreakRushOpen] = useState<boolean>(false);
  const [streakRushSnoozed, setStreakRushSnoozed] = useState<boolean>(false);
  const saveStreakBonusMarker = (value: number) => {
    setStreakBonusMarker(value);
    const uid = supabaseUser?.id;
    if (!uid) return;
    try { localStorage.setItem('alpha_streak_bonus_' + uid, String(value)); } catch { /* ignore */ }
    (async () => {
      try {
        const { error } = await supabase.from('profiles').update({ streak_bonus_at: value }).eq('id', uid);
        if (error) console.warn('streak_bonus_at לא נשמר בשרת (האם העמודה קיימת?):', error.message);
      } catch (err) {
        console.warn('streak_bonus_at לא נשמר בשרת:', err);
      }
    })();
  };

  const registerPracticeToday = () => {
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    if (lastPracticeDate === today) return; // כבר נרשם היום
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const streakBroke = lastPracticeDate !== yesterday && dayStreak > 1;
    if (streakBroke) setLostStreakValue(dayStreak); // שומרים את הרצף שנשבר, למקרה שירצה לשחזר אותו
    setDayStreak(lastPracticeDate === yesterday ? dayStreak + 1 : 1);
    if (lastPracticeDate !== yesterday && chestSrcRef.current.streakMs.length > 0) updateChestSrc(x => ({ ...x, streakMs: [] })); // הרצף מתחיל מחדש: אבני הדרך זמינות שוב
    if (lastPracticeDate !== yesterday && streakBonusMarker !== 0) saveStreakBonusMarker(0); // הרצף התחיל מחדש - אפשר לקבל שוב את בונוס ה-7
    setLastPracticeDate(today);
    setDaysPracticedThisWeek(prev => Math.min(7, prev + 1));
  };

  // ==========================================================
  // כוחות מיוחדים - שחזור רצף (חודשי) + זמן נוסף למבחן / הכפלת מטבעות (שבועי)
  // TODO בעתיד: כל השדות האלה כבר מסונכרנים ל-Supabase יחד עם שאר הפרופיל
  // ==========================================================
  const [sideMenuOpen, setSideMenuOpen] = useState<boolean>(false);

  // ==========================================================
  // סטטיסטיקות שבועיות (מתאפסות כל 7 ימים) - למען "תעודה שבועית" שהמורה יכול לשלוח להורה
  // ==========================================================
  const [correctThisWeek, setCorrectThisWeek] = useState<number>(0);
  const [wrongThisWeek, setWrongThisWeek] = useState<number>(0);
  const [daysPracticedThisWeek, setDaysPracticedThisWeek] = useState<number>(0);
  const [weekStartDate, setWeekStartDate] = useState<string>('');

  // בודק אם עברו 7 ימים מאז תחילת "השבוע" הנוכחי - אם כן, מחזיר איפוס
  const checkWeeklyRollover = (loadedWeekStart: string) => {
    const today = new Date();
    const start = loadedWeekStart ? new Date(loadedWeekStart) : today;
    const diffDays = Math.floor((today.getTime() - start.getTime()) / 86400000);
    if (!loadedWeekStart || diffDays >= 7) {
      return { reset: true, newStart: today.toISOString().slice(0, 10) };
    }
    return { reset: false, newStart: loadedWeekStart };
  };

  const [streakRestoreTokens, setStreakRestoreTokens] = useState<number>(3);
  const [streakTokensMonth, setStreakTokensMonth] = useState<string>('');
  const [lostStreakValue, setLostStreakValue] = useState<number>(0);
  const [powersWeekStart, setPowersWeekStart] = useState<string>('');
  const [extraTimeUsedThisWeek, setExtraTimeUsedThisWeek] = useState<boolean>(false);
  const [doubleCoinsUsedThisWeek, setDoubleCoinsUsedThisWeek] = useState<boolean>(false);
  const [extraExamTimeActive, setExtraExamTimeActive] = useState<boolean>(false);
  const [doubleCoinsActive, setDoubleCoinsActive] = useState<boolean>(false);
  // "ננעל" ברגע שמבחן מתחיל - קובע אם הכפלת המטבעות תקפה למבחן הנוכחי בלבד, גם אחרי שהכוח עצמו כובה
  const [examDoubleCoinsActive, setExamDoubleCoinsActive] = useState<boolean>(false);

  const getMonthKey = () => new Date().toISOString().slice(0, 7); // YYYY-MM

  const useStreakRestoreToken = () => {
    if (streakRestoreTokens <= 0 || lostStreakValue <= 0) return;
    setDayStreak(lostStreakValue);
    if (lostStreakValue % STREAK_BONUS_EVERY === 0) saveStreakBonusMarker(lostStreakValue); // שחזור רצף לא נותן בונוס פעם נוספת
    setLostStreakValue(0);
    setStreakRestoreTokens(prev => prev - 1);
    bumpDailyTask('powersUsedToday');
  };

  const useExtraExamTimePower = () => {
    if (extraTimeUsedThisWeek) return;
    setExtraExamTimeActive(true);
    setExtraTimeUsedThisWeek(true);
    bumpDailyTask('powersUsedToday');
  };

  const useDoubleCoinsPower = () => {
    if (doubleCoinsUsedThisWeek) return;
    setDoubleCoinsActive(true);
    setDoubleCoinsUsedThisWeek(true);
    bumpDailyTask('powersUsedToday');
  };

  // ==========================================================
  // מטבעות - עוטפים כל מקום שבו התלמיד "מרוויח" מטבעות אמיתיים (לא תיקון ידני של אדמין)
  // כדי שגם יתרת המטבעות הכוללת וגם המטבעות "בעונה הנוכחית" (לטבלת המובילים) יתעדכנו יחד
  // ==========================================================
  const addCoins = (amount: number) => {
    setCoins(prev => prev + amount);
    setSeasonCoins(prev => prev + amount);
    bumpDailyTask('coinsEarnedToday', amount);
  };

  // ==========================================================
  // משימות יומיות - מאגר של 25 משימות, 3 נבחרות אקראית (אבל דטרמיניסטית, לפי תאריך) בכל יום
  // השלמת כל 3 = תיבת פרס (אותה טבלת סיכויים כמו קלפי ההגרלה, רק בחצי מהערכים)
  // ==========================================================
  const [dailyTasksDate, setDailyTasksDate] = useState<string>('');
  const [dailyTasksProgress, setDailyTasksProgress] = useState<Record<string, number>>({});
  const [dailyTasksClaimed, setDailyTasksClaimed] = useState<boolean>(false);
  const [dailyTasksPanelOpen, setDailyTasksPanelOpen] = useState<boolean>(false);
  const [dailyTasksBoxStage, setDailyTasksBoxStage] = useState<'idle' | 'ready' | 'shaking' | 'opened'>('idle');
  const [dailyTasksBoxReward, setDailyTasksBoxReward] = useState<number>(0);

  const todayStr = () => new Date().toISOString().slice(0, 10);

  // מוסיפים ערך למונה יומי כלשהו - אם עברנו יום, מתחילים מונה חדש מאפס באופן שקוף
  const bumpDailyTask = (signal: string, amount: number = 1) => {
    const today = todayStr();
    setDailyTasksProgress(prev => {
      const base = dailyTasksDate === today ? prev : {};
      return { ...base, [signal]: (base[signal] || 0) + amount };
    });
    if (dailyTasksDate !== today) {
      setDailyTasksDate(today);
      setDailyTasksClaimed(false);
    }
  };

  // מזהה את הנושא ה"חלש" הנוכחי (אותה לוגיקה בדיוק כמו במסך התקדמות) - לצורך משימת "תרגלו את הנושא החלש שלכם"
  const getWeakestTopicToday = (): string | null => {
    const gradeTopics = [...new Set(QUESTIONS_DATA.filter(q => q.grade === selectedGrade).map(q => q.topic))];
    const stats = gradeTopics.map(t => {
      const s = topicStats[t] || { attempted: 0, correct: 0 };
      const percent = s.attempted > 0 ? Math.round((s.correct / s.attempted) * 100) : 0;
      return { topic: t, attempted: s.attempted, percent };
    }).filter(s => s.attempted > 0);
    if (stats.length === 0) return null;
    const weakest = stats.reduce((min, s) => (s.percent < min.percent ? s : min), stats[0]);
    return weakest.percent < 45 ? weakest.topic : null;
  };

  // מעדכן את מוני המשימות היומיות הקשורים לסיום מבחן (נקרא משני המקומות שבהם מבחן יכול להסתיים)
  const evaluateExamDailyTasks = (percent: number, difficulty: 'easy' | 'hard') => {
    bumpDailyTask('examsCompletedToday');
    if (difficulty === 'hard') {
      bumpDailyTask('hardExamCompletedToday');
      if (percent >= 70) bumpDailyTask('hardExam70PlusToday');
    }
    if (difficulty === 'easy' && percent >= 100) bumpDailyTask('perfectEasyExamToday');
    if (percent >= 90) bumpDailyTask('exam90PlusToday');
  };

  // מאגר 25 המשימות. כל אחת בודקת ערך אחד או יותר מתוך dailyTasksProgress מול סף
  const DAILY_TASK_POOL: { id: string; label: string; check: (p: Record<string, number>) => boolean }[] = [
    { id: 't1', label: 'פתרו 5 שאלות נכון בתרגול היום', check: p => (p.correctToday || 0) >= 5 },
    { id: 't2', label: 'ענו על 8 שאלות (נכון או לא) בתרגול היום', check: p => (p.attemptedToday || 0) >= 8 },
    { id: 't3', label: 'השיגו רצף של 3 תשובות נכונות ברציפות', check: p => (p.maxStreakToday || 0) >= 3 },
    { id: 't4', label: 'השיגו רצף של 5 תשובות נכונות ברציפות', check: p => (p.maxStreakToday || 0) >= 5 },
    { id: 't5', label: "תקנו שאלה אחת מ'הטעויות שלי'", check: p => (p.mistakesFixedToday || 0) >= 1 },
    { id: 't6', label: "תקנו 3 שאלות מ'הטעויות שלי'", check: p => (p.mistakesFixedToday || 0) >= 3 },
    { id: 't7', label: 'השלימו מבחן אחד (בכל רמה)', check: p => (p.examsCompletedToday || 0) >= 1 },
    { id: 't8', label: 'השלימו 2 מבחנים היום', check: p => (p.examsCompletedToday || 0) >= 2 },
    { id: 't9', label: 'סיימו מבחן קשה בציון 70 ומעלה', check: p => (p.hardExam70PlusToday || 0) >= 1 },
    { id: 't10', label: 'סיימו מבחן קל בציון מושלם (100)', check: p => (p.perfectEasyExamToday || 0) >= 1 },
    { id: 't11', label: 'סיימו מבחן כלשהו בציון 90 ומעלה', check: p => (p.exam90PlusToday || 0) >= 1 },
    { id: 't12', label: 'נצחו קרב בוט אחד (בכל רמה)', check: p => (p.botBattlesWonToday || 0) >= 1 },
    { id: 't13', label: 'נצחו קרב בוט ברמה קשה', check: p => (p.hardBotBattleWonToday || 0) >= 1 },
    { id: 't14', label: 'תרגלו ב-2 נושאים שונים היום', check: p => Object.keys(p).filter(k => k.startsWith('topic_')).length >= 2 },
    { id: 't15', label: 'תרגלו ב-3 נושאים שונים היום', check: p => Object.keys(p).filter(k => k.startsWith('topic_')).length >= 3 },
    { id: 't16', label: 'ענו נכון על שאלה אחת ברמה קשה', check: p => (p.hardCorrectToday || 0) >= 1 },
    { id: 't17', label: 'ענו נכון על 3 שאלות ברמה בינונית', check: p => (p.mediumCorrectToday || 0) >= 3 },
    { id: 't18', label: 'צברו 100 מטבעות היום (מכל מקור)', check: p => (p.coinsEarnedToday || 0) >= 100 },
    { id: 't19', label: 'צברו 200 מטבעות היום (מכל מקור)', check: p => (p.coinsEarnedToday || 0) >= 200 },
    { id: 't20', label: 'פתחו קלף הגרלה אחד', check: p => (p.cardsOpenedToday || 0) >= 1 },
    { id: 't21', label: 'הפעילו כוח מיוחד אחד', check: p => (p.powersUsedToday || 0) >= 1 },
    { id: 't22', label: "פתרו שאלה אחת בנושא ה'חלש' שלכם היום", check: p => (p.weakTopicPracticedToday || 0) >= 1 },
    { id: 't23', label: 'בדקו את מסך ההתקדמות שלכם', check: p => (p.visitedProgressToday || 0) >= 1 },
    { id: 't24', label: 'ענו נכון על 10 שאלות בתרגול היום', check: p => (p.correctToday || 0) >= 10 },
    { id: 't25', label: 'השלימו מבחן קשה כלשהו', check: p => (p.hardExamCompletedToday || 0) >= 1 },
  ];

  // בוחרים 3 משימות באופן דטרמיניסטי לפי תאריך - כולם רואים את אותן 3 באותו יום, בלי לשמור את הבחירה בשרת
  const getDailySelectedTasks = (dateStr: string) => {
    const scored = DAILY_TASK_POOL.map(t => ({ t, score: seededRandom(`dailytask-${dateStr}-${t.id}`) }));
    scored.sort((a, b) => a.score - b.score);
    return scored.slice(0, 3).map(s => s.t);
  };

  const dailyTasksToday = getDailySelectedTasks(todayStr());
  const dailyTasksProgressToday = dailyTasksDate === todayStr() ? dailyTasksProgress : {};
  const dailyTasksCompletedCount = dailyTasksToday.filter(t => t.check(dailyTasksProgressToday)).length;
  const dailyTasksAllDone = dailyTasksCompletedCount >= 3;

  // ברגע שכל 3 המשימות הושלמו (ועוד לא נדרש פרס היום) - רק מציגים תיבה שמחכה ללחיצה, בלי לפתוח אותה אוטומטית
  useEffect(() => {
    if (dailyTasksAllDone && !dailyTasksClaimed && dailyTasksPanelOpen && dailyTasksBoxStage === 'idle') {
      setDailyTasksBoxStage('ready');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyTasksAllDone, dailyTasksClaimed, dailyTasksPanelOpen, dailyTasksBoxStage]);

  // התלמיד לוחץ בפועל על התיבה - רק אז מגרילים פרס (אותה טבלת סיכויים בדיוק כמו הקלפים) ומפעילים את אנימציית הפתיחה
  const handleOpenDailyTasksBox = () => {
    if (dailyTasksBoxStage !== 'ready') return;
    const reward = pickWeightedPrize(); // אותה טבלת סיכויים וסכומים בדיוק כמו הקלפים
    setDailyTasksBoxReward(reward);
    setDailyTasksClaimed(true);
    setDailyTasksBoxStage('shaking');
    setTimeout(() => setDailyTasksBoxStage('opened'), 1500);
    setTimeout(() => addCoins(reward), 2200);
  };

  // ==========================================================
  // רכישת מתנה - כלי ניהול מוסתר להוספה/הפחתה ידנית של מטבעות (מוגן בקוד)
  // ==========================================================
  const GIFT_ADMIN_CODE = 'sS0509451430';
  const [giftPanelOpen, setGiftPanelOpen] = useState<boolean>(false);
  const [giftCodeInput, setGiftCodeInput] = useState<string>('');
  const [giftCodeError, setGiftCodeError] = useState<string>('');
  const [giftUnlocked, setGiftUnlocked] = useState<boolean>(false);
  const [giftCoinAmount, setGiftCoinAmount] = useState<string>('');
  const [purchaseCelebrationOpen, setPurchaseCelebrationOpen] = useState<boolean>(false);
  const [purchaseCelebrationAmount, setPurchaseCelebrationAmount] = useState<number>(0);

  // ==========================================================
  // טבלת המובילים - תחרות של 10 ימים, לפי מטבעות שנצברו "בעונה" הנוכחית בלבד
  // ==========================================================
  const [seasonCoins, setSeasonCoins] = useState<number>(0); // מטבעות שהתלמיד הזה צבר בעונה הנוכחית (לא הסך הכולל)
  const [seasonStart, setSeasonStart] = useState<string>(''); // תאריך תחילת העונה הנוכחית (משותף לכולם, מגיע מהשרת)
  const [seasonLengthDays, setSeasonLengthDays] = useState<number>(10);
  const [prizeCoins, setPrizeCoins] = useState<number>(1500);
  const [leaderboardEntries, setLeaderboardEntries] = useState<{ name: string; coins: number; isBot: boolean }[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState<boolean>(false);
  const [leaderboardLoaded, setLeaderboardLoaded] = useState<boolean>(false);
  const [prizeAdminInput, setPrizeAdminInput] = useState<string>('');

  // שמות הבוטים - צוברים מדי יום מספר רנדומלי בין 70-500, אבל בצורה דטרמיניסטית
  // (אותו מספר בדיוק אצל כל מי שפותח את הטבלה, כי הוא מחושב לפי תאריך ולא נשמר בשרת)
  const LEADERBOARD_BOT_NAMES = ['אריאל', 'נוגה', 'אורי', 'דוד'];


  const computeBotSeasonCoins = (botName: string, seasonStartISO: string, daysElapsed: number, lengthDays: number): number => {
    const cappedDays = Math.max(0, Math.min(daysElapsed, lengthDays));
    const BOT_MIN = 50;
    const BOT_MAX = 350;
    const BOT_STEP = 5;
    const numSteps = Math.floor((BOT_MAX - BOT_MIN) / BOT_STEP) + 1; // 50,55,...,350 = 61 אפשרויות
    let total = 0;
    for (let d = 0; d < cappedDays; d++) {
      const r = seededRandom(`${botName}-${seasonStartISO}-${d}`);
      total += BOT_MIN + Math.floor(r * numSteps) * BOT_STEP;
    }
    return total;
  };

  // טוענים את טבלת המובילים: קודם מפעילים בדיקת סיום עונה (מעניקה פרס ומאפסת אם הגיע הזמן), ואז שולפים נתונים
  const loadLeaderboard = async () => {
    if (!supabaseUser) return;
    setLeaderboardLoading(true);
    try {
      await supabase.rpc('process_season_rollover');

      const { data: cfg } = await supabase.from('leaderboard_config').select('*').eq('id', 1).maybeSingle();
      const nowSeasonStart = cfg?.season_start || new Date().toISOString();
      const nowSeasonLength = cfg?.season_length_days ?? 10;
      const nowPrize = cfg?.prize_coins ?? 1500;
      setSeasonStart(nowSeasonStart);
      setSeasonLengthDays(nowSeasonLength);
      setPrizeCoins(nowPrize);
      setPrizeAdminInput(String(nowPrize));

      // מסנכרנים מחדש את המטבעות שלנו (ייתכן שהתעדכנו בשרת - איפוס עונה חדשה, או שזכינו בפרס)
      const { data: freshProfile } = await supabase.from('profiles').select('coins, season_coins').eq('id', supabaseUser.id).maybeSingle();
      if (freshProfile) {
        setCoins(freshProfile.coins ?? 0);
        setSeasonCoins(freshProfile.season_coins ?? 0);
      }

      const { data: entries } = await supabase.rpc('get_leaderboard');
      const realEntries = (entries || []).map((e: any) => ({
        name: `${e.first_name || ''} ${e.last_name || ''}`.trim() || 'תלמיד/ה',
        coins: e.season_coins || 0,
        isBot: false,
      }));

      const daysElapsed = Math.floor((Date.now() - new Date(nowSeasonStart).getTime()) / 86400000);
      const botEntries = LEADERBOARD_BOT_NAMES.map(name => ({
        name,
        coins: computeBotSeasonCoins(name, nowSeasonStart, daysElapsed, nowSeasonLength),
        isBot: true,
      }));

      const merged = [...realEntries, ...botEntries].sort((a, b) => b.coins - a.coins);
      setLeaderboardEntries(merged);
      setLeaderboardLoaded(true);
    } catch (err) {
      console.error('טעינת טבלת המובילים נכשלה:', err);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  // עדכון גובה הפרס (אדמין בלבד, מוגן באותו קוד של פאנל המתנה)
  const updatePrizeCoins = async () => {
    const amount = parseInt(prizeAdminInput, 10);
    if (!amount || amount <= 0) return;
    const { error } = await supabase.from('leaderboard_config').update({ prize_coins: amount }).eq('id', 1);
    if (!error) setPrizeCoins(amount);
  };

  // טוענים את טבלת המובילים אוטומטית ברגע שנפתח תפריט הכוחות המיוחדים
  useEffect(() => {
    if (sideMenuOpen && supabaseUser) {
      loadLeaderboard();
    }
  }, [sideMenuOpen]);

  // מסמנים שהתלמיד ביקר במסך ההתקדמות היום (למשימה היומית המתאימה)
  useEffect(() => {
    if (currentView === 'progress') {
      bumpDailyTask('visitedProgressToday');
    }
  }, [currentView]);

  // טיימר גדול לספירה לאחור - מתקתק כל שנייה, רק כשהתפריט פתוח (כדי לא לבזבז משאבים כשהוא סגור)
  const [countdownNow, setCountdownNow] = useState<number>(Date.now());
  useEffect(() => {
    if (!sideMenuOpen) return;
    const interval = setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [sideMenuOpen]);

  const seasonEndTime = seasonStart ? new Date(seasonStart).getTime() + seasonLengthDays * 86400000 : 0;
  const timeLeftMs = Math.max(0, seasonEndTime - countdownNow);
  const timeLeftDays = Math.floor(timeLeftMs / 86400000);
  const timeLeftHours = Math.floor((timeLeftMs % 86400000) / 3600000);
  const timeLeftMinutes = Math.floor((timeLeftMs % 3600000) / 60000);
  const timeLeftSeconds = Math.floor((timeLeftMs % 60000) / 1000);

  const submitGiftCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (giftCodeInput === GIFT_ADMIN_CODE) {
      setGiftUnlocked(true);
      setGiftCodeError('');
    } else {
      setGiftCodeError('קוד שגוי');
    }
  };

  const adjustCoinsForGift = (direction: 1 | -1) => {
    const amount = parseInt(giftCoinAmount, 10);
    if (!amount || amount <= 0) return;
    setCoins(prev => Math.max(0, prev + direction * amount));
    setGiftCoinAmount('');
    if (direction === -1) {
      setPurchaseCelebrationAmount(amount);
      setPurchaseCelebrationOpen(true);
      closeGiftPanel();
      setSideMenuOpen(false);
    }
  };

  const closeGiftPanel = () => {
    setGiftPanelOpen(false);
    setGiftCodeInput('');
    setGiftCodeError('');
    setGiftUnlocked(false);
    setGiftCoinAmount('');
  };

  // ==========================================
  // תגים / הישגים - כל תג פותח תיבה מיוחדת (900 עד 1,100 מטבעות) בפעם הראשונה בלבד
  // TODO בעתיד: unlockedBadges יישמר בטבלת profiles ב-Supabase (מערך/JSON),
  // כדי שההישג לא "יאבד" ברענון וישאר קבוע לתלמיד.
  // ==========================================
  // ==========================================================
  // תגים מדורגים: כל קטגוריה עולה ברמות, כל רמה = תיבה מיוחדת
  // הרעיון: מזהה כל רמה כתג נפרד ("streak_10", "streak_25"...) אבל מציגים במסך רק את הרמה הגבוהה שהושגה
  // ==========================================================
  const STREAK_LEVELS = [10, 25, 50, 100];
  const QUESTIONS_LEVELS = [50, 100, 150, 200];
  type BadgeId = `streak_${number}` | `q_${number}` | 'examScore90';
  const [unlockedBadges, setUnlockedBadges] = useState<BadgeId[]>([]);
  const [bestExamScorePercent, setBestExamScorePercent] = useState<number>(0);

  const streakIcon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22c4.4 0 7-2.7 7-6.5 0-3-2-5-3-7 0 2-1 3.2-2 3.2C15 9 14 6 11.5 4c.5 3-1 4.5-2.5 6.5C7.5 12.5 5 13.5 5 15.5 5 19.3 7.6 22 12 22Z" />
    </svg>
  );
  const examIcon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" fill="currentColor" />
    </svg>
  );
  const questionsIcon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12.5 9.5 18 20 6" />
    </svg>
  );

  // הרמה הגבוהה ביותר שהושגה בכל קטגוריה (0 = עדיין לא הושגה אף רמה)
  const currentStreakLevel = [...STREAK_LEVELS].reverse().find(lvl => unlockedBadges.includes(`streak_${lvl}` as BadgeId)) ?? 0;
  const currentQuestionsLevel = [...QUESTIONS_LEVELS].reverse().find(lvl => unlockedBadges.includes(`q_${lvl}` as BadgeId)) ?? 0;
  const nextStreakLevel = STREAK_LEVELS.find(lvl => lvl > currentStreakLevel);
  const nextQuestionsLevel = QUESTIONS_LEVELS.find(lvl => lvl > currentQuestionsLevel);

  const BADGES: { id: BadgeId; title: string; description: string; icon: JSX.Element; isUnlocked: boolean }[] = [
    {
      id: `streak_${currentStreakLevel || STREAK_LEVELS[0]}` as BadgeId,
      title: currentStreakLevel ? `רצף של ${currentStreakLevel} ימים` : `רצף של ${STREAK_LEVELS[0]} ימים`,
      description: nextStreakLevel ? `היעד הבא: ${nextStreakLevel} ימים ברצף` : 'הרמה הגבוהה ביותר הושגה! 🏆',
      icon: streakIcon,
      isUnlocked: currentStreakLevel > 0,
    },
    {
      id: 'examScore90', title: 'ציון 90+ במבחן', description: 'עברת מבחן אלפא עם ציון 90 ומעלה',
      icon: examIcon,
      isUnlocked: unlockedBadges.includes('examScore90'),
    },
    {
      id: `q_${currentQuestionsLevel || QUESTIONS_LEVELS[0]}` as BadgeId,
      title: currentQuestionsLevel ? `${currentQuestionsLevel} שאלות נענו נכון` : `${QUESTIONS_LEVELS[0]} שאלות נענו נכון`,
      description: nextQuestionsLevel ? `היעד הבא: ${nextQuestionsLevel} שאלות נכונות` : 'הרמה הגבוהה ביותר הושגה! 🏆',
      icon: questionsIcon,
      isUnlocked: currentQuestionsLevel > 0,
    },
  ];

  // תגים: כל תג חדש פותח תיבה מיוחדת (תור, למקרה שכמה תגים נפתחים יחד)
  const [badgeChestQueue, setBadgeChestQueue] = useState<{ title: string; amount: number }[]>([]);
  // ==========================================
  // המורה המצויר + "המשך מאיפה שעצרת"
  // ==========================================
  const [lastPractice, setLastPractice] = useState<{ grade: string; topic: string } | null>(null);
  const [mentorVisit, setMentorVisit] = useState<{ message: string; gift: boolean; compact?: boolean; quest?: 'offer' | 'reward'; src?: ChestQueueItem } | null>(null);
  const [mentorGiftDate, setMentorGiftDate] = useState<string>('');
  const [practiceChestFromMentor, setPracticeChestFromMentor] = useState<boolean>(false);
  const [practiceChestFromQuest, setPracticeChestFromQuest] = useState<boolean>(false);
  const [mentorQuest, setMentorQuest] = useState<MentorQuest | null>(null);
  // צלילי האתר: צליל לחיצה על כל כפתור. מתג אחד לכל הצלילים (גם בסיור), והבחירה נשמרת
  const [siteSoundOn, setSiteSoundOn] = useState<boolean>(() => !TourAudio.isMuted());
  useEffect(() => {
    const sync = () => setSiteSoundOn(!TourAudio.isMuted());
    const onClick = (e: MouseEvent) => {
      TourAudio.unlock();
      const el = (e.target as HTMLElement | null)?.closest?.('button, [role="button"], a[href], summary') as HTMLElement | null;
      if (!el) return;
      if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return;
      if (document.querySelector('[data-tour-overlay]') || el.closest('[data-no-sound]')) return; // בסיור יש צלילים משלו
      // צליל רק על כפתורים משמעותיים: גדולים ובעלי טקסט (פעולות ראשיות, פתיחת מסכים), לא על אייקונים, תגיות, סגירה וניווט תחתון.
      // כפתור שרוצים בו צליל תמיד אפשר לסמן ב-data-sound, וכפתור שלא רוצים - ב-data-no-sound
      if (el.getAttribute('data-sound') === null) {
        const r = el.getBoundingClientRect();
        const txt = (el.textContent || '').replace(/[^\p{L}\p{N}]/gu, '');
        if (r.height < 40 || r.width < 120 || txt.length < 3 || el.closest('[data-tour^="nav-"]')) return;
      }
      window.setTimeout(() => { if (!document.querySelector('[data-tour-overlay]')) TourAudio.click(); }, 70); // קצת אחרי, כדי לדעת אם הלחיצה כבר הפעילה צליל אחר
    };
    const onDown = () => TourAudio.unlock();
    window.addEventListener('alpha-sound-change', sync);
    document.addEventListener('click', onClick, true);
    document.addEventListener('pointerdown', onDown, true);
    return () => {
      window.removeEventListener('alpha-sound-change', sync);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointerdown', onDown, true);
    };
  }, []);
  const [tourDone, setTourDone] = useState<boolean>(false); // סיור ההיכרות כבר הושלם (או דולג) בחשבון הזה
  const [tourOpen, setTourOpen] = useState<boolean>(false);
  const [practiceBonusCelebrationOpen, setPracticeBonusCelebrationOpen] = useState<boolean>(false);

  useEffect(() => {
    const uid = supabaseUser?.id;
    if (!uid) return;
    try {
      const r = JSON.parse(localStorage.getItem('alpha_last_practice_' + uid) || 'null');
      if (r && typeof r.grade === 'string' && typeof r.topic === 'string') setLastPractice({ grade: r.grade, topic: r.topic });
    } catch { /* ignore */ }
  }, [supabaseUser?.id]);

  useEffect(() => {
    const uid = supabaseUser?.id;
    if (!uid || !selectedGrade || !selectedTopic) return;
    if (selectedTopic === FOCUS_WEAKNESS_TOPIC || selectedTopic === FOCUS_MISTAKES_TOPIC) return;
    const v = { grade: selectedGrade, topic: selectedTopic };
    setLastPractice(v);
    try { localStorage.setItem('alpha_last_practice_' + uid, JSON.stringify(v)); } catch { /* ignore */ }
  }, [supabaseUser?.id, selectedGrade, selectedTopic]);

  const saveMentorGiftDate = (date: string) => {
    setMentorGiftDate(date);
    const uid = supabaseUser?.id;
    if (!uid) return;
    try { localStorage.setItem('alpha_mentor_gift_' + uid, date); } catch { /* ignore */ }
    (async () => {
      try {
        const { error } = await supabase.from('profiles').update({ mentor_gift_date: date }).eq('id', uid);
        if (error) console.warn('mentor_gift_date לא נשמר בשרת (האם העמודה קיימת?):', error.message);
      } catch (err) {
        console.warn('mentor_gift_date לא נשמר בשרת:', err);
      }
    })();
  };

  const mentorGreeting = (): string => {
    const h = new Date().getHours();
    if (h < 5) return 'לילה טוב';
    if (h < 12) return 'בוקר טוב';
    if (h < 18) return 'שלום';
    return 'ערב טוב';
  };

  const pickMentorMessage = (name: string, gift: boolean): string => {
    const n = name ? `${name}, ` : '';
    if (gift) return `${n}הבאתי לך מתנה! בוא/י לראות מה יש בפנים.`;
    const tasksLeft = 3 - dailyTasksCompletedCount;
    const toNext = PRACTICE_BONUS_INTERVAL - (answeredIds.length % PRACTICE_BONUS_INTERVAL);
    const opts = [
      `${n}גם 10 דקות של תרגול עושות הבדל גדול. בוא/י נתחיל!`,
      `${n}טעות היא לא כישלון, היא הדרך הכי מהירה ללמוד. ננסה עוד שאלה?`,
      tasksLeft > 0 ? `${n}יש ${tasksLeft} משימות יומיות שמחכות לך. אני מאמין בך!` : `${n}סגרת את כל המשימות של היום. כל הכבוד!`,
      `${n}עוד ${toNext} תרגילים נכונים והתיבה הבאה שלך מגיעה. כמעט שם!`,
      `${n}מי שמתרגל כל יום משתפר מהר מכולם. מה היום?`,
    ];
    return opts[Math.floor(Math.random() * opts.length)];
  };

  // ביקור הדמות: הגרלה אחת בכל טעינת אתר (רענון או כניסה חדשה). ביום עם מתנה היא תמיד מגיעה; בשאר הימים לפי הסיכוי
  const mentorRolledForRef = useRef<string>('');
  const mentorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (mentorTimerRef.current) clearTimeout(mentorTimerRef.current); }, []);
  useEffect(() => {
    const uid = supabaseUser?.id;
    if (!uid || !profileHydrated || currentView !== 'home') return;
    if (mentorRolledForRef.current === uid) return;
    mentorRolledForRef.current = uid;
    if (!tourDone) return; // בכניסה הראשונה הסיור מחליף את ביקור הרובוט הרגיל
    const today = todayStr();
    const gift = mentorGiftDate !== today && Math.random() < MENTOR_GIFT_CHANCE; // 33% בכל כניסה, עד מתנה אחת שנפתחה ביום
    // בכניסה בלי מתנה: אחרי היעדרות ארוכה או בסיכוי קטן, הרובוט מציע משימה במקום ברכה רגילה
    const daysAway = lastPracticeDate ? Math.floor((Date.parse(today) - Date.parse(lastPracticeDate)) / 86400000) : 0;
    const questKind: QuestKind | null = gift ? null : daysAway >= MENTOR_QUEST_RETURN_DAYS ? 'return' : Math.random() < MENTOR_QUEST_ENTRY_CHANCE ? 'entry' : null;
    if (!gift && !questKind && Math.random() >= MENTOR_VISIT_CHANCE) return;
    const name = (profile.firstName || '').trim();
    mentorTimerRef.current = setTimeout(() => {
      if (questKind && offerQuestRef.current(questKind)) return;
      if (!gift && questKind && Math.random() >= MENTOR_VISIT_CHANCE) return;
      setMentorVisit({ message: pickMentorMessage(name, gift), gift });
    }, 1200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabaseUser?.id, profileHydrated, currentView]);

  // תגובות הדמות: מעודדת אחרי טעות בתרגול ואחרי סיום מבחן (לא בזמן המבחן עצמו כדי לא להפריע)
  const mentorLastReactRef = useRef<number>(0);
  const mentorReactToWrong = (wrongInARow: number) => {
    // סיכוי ההופעה לפי מספר הטעויות ברצף: 15% / 30% / 60% / 70% / 100% (מהטעות החמישית ומעלה)
    const chance = [0.15, 0.3, 0.6, 0.7, 1][Math.min(wrongInARow, 5) - 1] ?? 1;
    if (mentorVisit) return;
    if (wrongInARow >= 2 && offerQuestRef.current('wrong')) { mentorLastReactRef.current = Date.now(); return; }
    if (wrongInARow < 5 && Date.now() - mentorLastReactRef.current < 40000) return; // מרווח של 40 שניות בין הופעות (למעט מטעות חמישית)
    if (Math.random() >= chance) return;
    mentorLastReactRef.current = Date.now();
    const name = (profile.firstName || '').trim();
    const n = name ? `${name}, ` : '';
    const opts = wrongInARow >= 2
      ? [
          `${n}כמה טעויות ברצף? נשימה עמוקה. קרא/י את השאלה לאט ונסה/י שוב. אני מאמין בך!`,
          `${n}זה בסדר, הקושי הזה הוא סימן שאתה/את לומד/ת משהו חדש. תסתכל/י על הפתרון ונמשיך.`,
        ]
      : [
          `${n}לא נורא, גם הטעויות מלמדות. תעבור/י על דרך הפתרון ונמשיך!`,
          `${n}טעות היא חלק מהדרך. עוד ניסיון אחד ותראה/י שזה מסתדר.`,
          `${n}כל מי שמצליח טעה לפני כן. אתה/את בדרך הנכונה!`,
        ];
    setMentorVisit({ message: opts[Math.floor(Math.random() * opts.length)], gift: false, compact: true });
  };

  useEffect(() => {
    if (currentView !== 'exam_summary') return;
    const total = examHistory.length;
    if (total === 0) return;
    const wrongs = examHistory.filter((h) => !h.isCorrect).length;
    const tryQuest = wrongs > 0 && Math.random() < 0.7;
    const showNormal = Math.random() < 0.75;
    if (!tryQuest && !showNormal) return;
    const percent = Math.round((examHistory.filter((h) => h.isCorrect).length / total) * 100);
    const name = (profile.firstName || '').trim();
    const n = name ? `${name}, ` : '';
    const message =
      percent >= 90 ? `${n}וואו, ${percent}%! ציון מצוין, אני גאה בך!`
      : percent >= 70 ? `${n}מבחן טוב, ${percent}%! עוד קצת תרגול ותגיע/י למצוין.`
      : percent >= 50 ? `${n}${percent}% זה בסיס טוב. נתרגל את הנושאים הקשים ונשפר בפעם הבאה!`
      : `${n}מבחן זה לא קל, ו-${percent}% זו רק נקודת פתיחה. כל תרגיל מקרב אותך, ננסה שוב?`;
    const t = setTimeout(() => {
      if (tryQuest && offerQuestRef.current('exam', percent)) return;
      if (showNormal) setMentorVisit({ message, gift: false, compact: true });
    }, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView]);

  // הדמות מוצגת רק במסך הבית ובסיכום מבחן
  useEffect(() => {
    if (currentView !== 'home' && currentView !== 'exam_summary') { setMentorVisit(null); mentorChestShownRef.current.clear(); } // המסך התחלף: תיבה שלא נפתחה תוצע שוב כשחוזרים
  }, [currentView]);

  // ===== אוסף פעולות החשבון =====
  const [collectionOwned, setCollectionOwned] = useState<string[]>([]);
  const [collectionPrizeClaimed, setCollectionPrizeClaimed] = useState<boolean>(false);
  const [prizeCelebrating, setPrizeCelebrating] = useState<boolean>(false); // אחרי הלחיצה: מסך עם מונה 0 עד 20,000
  const [practiceChestCharging, setPracticeChestCharging] = useState<boolean>(false); // תיבה עם סמל: "מתכוננת להתפוצץ" לפני הפתיחה
  const chestChargeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (chestChargeTimerRef.current) clearTimeout(chestChargeTimerRef.current); }, []);
  // ===== תיבה יומית: כפתור ליד הרצף, פעם ביום =====
  const [dailyChestDate, setDailyChestDate] = useState<string>('');
  const [practiceChestFromDaily, setPracticeChestFromDaily] = useState<boolean>(false);
  const saveDailyChestDate = (date: string) => {
    setDailyChestDate(date);
    const uid = supabaseUser?.id;
    if (!uid) return;
    try { localStorage.setItem('alpha_daily_chest_' + uid, date); } catch { /* ignore */ }
    (async () => {
      try {
        const { error } = await supabase.from('profiles').update({ daily_chest_date: date }).eq('id', uid);
        if (error) console.warn('daily_chest_date לא נשמר בשרת (האם העמודה קיימת?):', error.message);
      } catch (err) {
        console.warn('daily_chest_date לא נשמר בשרת:', err);
      }
    })();
  };
  const dailyChestReady = !!supabaseUser && profileHydrated && dailyChestDate !== todayStr();
  const openDailyChest = () => {
    const today = todayStr();
    if (dailyChestDate === today) return;
    saveDailyChestDate(today); // מסמנים מיד, כך שאי אפשר לקבל פעמיים באותו יום
    const chest = rollPracticeChest(DAILY_CHEST_WEIGHTS, collectionOwned, collectionDry);
    grantChest(chest);
    setPracticeChest(chest);
    setPracticeChestOpened(false);
    setPracticeChestFromMentor(false);
    setPracticeChestFromQuest(false);
    setPracticeChestFromDaily(true);
    setPracticeBonusCelebrationOpen(true);
  };
  // משחקים: שיאים, ותקרת מטבעות יומית (נשמר בפרופיל בעמודה game_stats)
  const [gameStats, setGameStats] = useState<GameStats>(EMPTY_GAME_STATS);
  const gameStatsRef = useRef<GameStats>(EMPTY_GAME_STATS);
  gameStatsRef.current = gameStats;
  const gameCapLeft = (() => {
    const day = gameStats.dayDate === todayStr() ? gameStats.dayCoins : 0;
    return Math.max(0, GAME_DAILY_COIN_CAP - day);
  })();
  const recordGameResult = (game: GameKey, score: number): GameResult => {
    const g = gameStatsRef.current;
    const today = todayStr();
    const dayCoins = g.dayDate === today ? g.dayCoins : 0;
    const prevBest = g[game];
    const newBest = score > prevBest && score > 0;
    const raw = gameCoinsForScore(game, score) + (newBest && prevBest > 0 ? 20 : 0);
    const coins = Math.max(0, Math.min(raw, GAME_DAILY_COIN_CAP - dayCoins));
    if (coins > 0) addCoins(coins);
    const next: GameStats = {
      ...g,
      [game]: Math.max(g[game], score),
      dayDate: today,
      dayCoins: dayCoins + coins,
      plays: g.plays + 1,
    };
    gameStatsRef.current = next;
    setGameStats(next);
    // תיבה על תוצאה טובה (עד GAME_CHEST_MAX_PER_DAY ביום). נכנסת לתור התיבות, ואפשר לפתוח אותה מיד ממסך הסיום
    let chest: ChestQueueItem | undefined;
    if (chestSrcReady() && score >= GAME_CHEST_MIN[game]) {
      const cs = chestSrcRef.current;
      const used = cs.gameDay === today ? cs.gameToday : 0;
      if (used < GAME_CHEST_MAX_PER_DAY) {
        chest = mkChestItem('game', { n: score, topic: game });
        const item = chest;
        updateChestSrc(x => ({ ...x, gameDay: today, gameToday: (x.gameDay === today ? x.gameToday : 0) + 1, queue: [...x.queue, item] }));
        mentorChestShownRef.current.add(item.id); // הרובוט לא יקפיץ אותה בנפרד; היא נשארת בתור ותוצע בבית אם לא נפתחה
      }
    }
    return { coins, newBest, prevBest, capLeft: Math.max(0, GAME_DAILY_COIN_CAP - next.dayCoins), chest };
  };
  useEffect(() => {
    const uid = supabaseUser?.id;
    if (!uid || !profileHydrated) return;
    try { localStorage.setItem('alpha_games_' + uid, JSON.stringify(gameStats)); } catch { /* ignore */ }
    if (gameStats.plays === 0) return;
    (async () => {
      try {
        const { error } = await supabase.from('profiles').update({ game_stats: gameStats }).eq('id', uid);
        if (error) console.warn('game_stats לא נשמר בשרת (האם העמודה קיימת?):', error.message);
      } catch (err) {
        console.warn('game_stats לא נשמר בשרת:', err);
      }
    })();
  }, [supabaseUser?.id, profileHydrated, gameStats]);
  const [collectionDry, setCollectionDry] = useState<number>(0); // כמה תיבות עברו מאז הסמל האחרון (להגנת המזל)
  const [collectionMilestones, setCollectionMilestones] = useState<string[]>([]); // רמות שהבונוס שלהן כבר נתבע
  const grantChest = (chest: PracticeChest) => {
    addCoins(chest.amount); // גם תיבה עם סמל נותנת כמה מטבעות
    if (chest.symbol) {
      setCollectionOwned(prev => (prev.includes(chest.symbol as string) ? prev : [...prev, chest.symbol as string]));
      setCollectionDry(0);
    } else {
      setCollectionDry(prev => prev + 1);
    }
  };
  useEffect(() => {
    const uid = supabaseUser?.id;
    if (!uid || (collectionOwned.length === 0 && !collectionPrizeClaimed && collectionDry === 0 && collectionMilestones.length === 0)) return;
    const value = { owned: collectionOwned, prize: collectionPrizeClaimed, dry: collectionDry, milestones: collectionMilestones };
    try { localStorage.setItem('alpha_collection_' + uid, JSON.stringify(value)); } catch { /* ignore */ }
    (async () => {
      try {
        const { error } = await supabase.from('profiles').update({ collection: value }).eq('id', uid);
        if (error) console.warn('collection לא נשמר בשרת (האם העמודה קיימת?):', error.message);
      } catch (err) {
        console.warn('collection לא נשמר בשרת:', err);
      }
    })();
  }, [supabaseUser?.id, collectionOwned, collectionPrizeClaimed, collectionDry, collectionMilestones]);
  const collectionComplete = collectionOwned.length >= COLLECTION_SYMBOLS.length;
  const pendingMilestone = COLLECTION_MILESTONES.find(r => COLLECTION_SYMBOLS.filter(x => x.rarity === r).every(x => collectionOwned.includes(x.id)) && !collectionMilestones.includes(r));
  const claimMilestone = (r: string) => {
    if (collectionMilestones.includes(r)) return;
    setCollectionMilestones(prev => [...prev, r]); // מסמנים מיד כדי שאי אפשר יהיה לקבל פעמיים
    addCoins(COLLECTION_RARITY_BONUS);
  };
  // מקבלים את בונוס הרמה אוטומטית ברגע שהושלמה (אחרי שחלון התיבה נסגר), ומציגים הודעה על המסך
  const [milestoneNotices, setMilestoneNotices] = useState<string[]>([]);
  useEffect(() => {
    if (!pendingMilestone || practiceBonusCelebrationOpen || !supabaseUser) return;
    claimMilestone(pendingMilestone);
    setMilestoneNotices(prev => [...prev, pendingMilestone]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingMilestone, practiceBonusCelebrationOpen, supabaseUser?.id]);
  const claimCollectionPrize = () => {
    if (collectionPrizeClaimed) return;
    setCollectionPrizeClaimed(true); // מסמנים מיד כדי שאי אפשר יהיה לקבל פעמיים
    setPrizeCelebrating(true);
    addCoins(COLLECTION_PRIZE_COINS);
  };

  // ===== מקורות תיבות נוספים (מבחן, רצף, שבועי, שיא, שליטה בנושא) =====
  const [practiceChestLabel, setPracticeChestLabel] = useState<{ title: string; sub: string; note: string } | null>(null);
  const chestSrcRef = useRef<ChestSources>(EMPTY_CHEST_SOURCES);
  const [chestSrc, setChestSrc] = useState<ChestSources>(EMPTY_CHEST_SOURCES);
  const chestSrcLoadedRef = useRef<boolean>(false);
  const correctRunRef = useRef<number>(0);
  // כל שינוי עובר דרך ה-ref (סינכרוני) ואז לסטייט, כך שגם קריאות כפולות באותו רגע לא ייתנו תיבה פעמיים
  const updateChestSrc = (fn: (s: ChestSources) => ChestSources) => {
    const next = fn(chestSrcRef.current);
    chestSrcRef.current = next;
    setChestSrc(next);
  };
  const mkChestItem = (src: ChestSourceKey, extra?: { n?: number; topic?: string }): ChestQueueItem => ({ id: `${src}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, src, ...extra });
  const chestSrcReady = () => chestSrcLoadedRef.current && !!supabaseUser && profileHydrated;
  useEffect(() => {
    const uid = supabaseUser?.id;
    if (!uid || !chestSrcLoadedRef.current) return;
    try { localStorage.setItem('alpha_chest_src_' + uid, JSON.stringify(chestSrc)); } catch { /* ignore */ }
    const t = setTimeout(() => { // שמירה בשרת בהשהיה קצרה, כדי לא לכתוב אחרי כל תשובה
      (async () => {
        try {
          const { error } = await supabase.from('profiles').update({ chest_sources: chestSrc }).eq('id', uid);
          if (error) console.warn('chest_sources לא נשמר בשרת (האם העמודה קיימת?):', error.message);
        } catch (err) {
          console.warn('chest_sources לא נשמר בשרת:', err);
        }
      })();
    }, 1500);
    return () => clearTimeout(t);
  }, [supabaseUser?.id, chestSrc]);

  // מבחן טוב: מבחן ברמת בינוני ומעלה עם ציון גבוה (פעם ביום). נקרא בסיום המבחן.
  const awardExamChest = (percent: number, total: number, difficulty: string) => {
    if (!chestSrcReady() || difficulty === 'easy' || percent < EXAM_CHEST_MIN_PERCENT || total < EXAM_CHEST_MIN_QUESTIONS) return;
    const today = todayStr();
    if (chestSrcRef.current.examDay === today) return;
    updateChestSrc(x => ({ ...x, examDay: today, queue: [...x.queue, mkChestItem('exam')] }));
  };
  // עשר ברצף: נקרא אחרי כל תשובה בתרגול הרגיל
  const trackCorrectRun = (wasCorrect: boolean) => {
    if (!wasCorrect) { correctRunRef.current = 0; return; }
    correctRunRef.current += 1;
    if (correctRunRef.current < RUN_CHEST_LENGTH) return;
    correctRunRef.current = 0;
    if (!chestSrcReady()) return;
    const today = todayStr();
    if (chestSrcRef.current.runDay === today) return;
    updateChestSrc(x => ({ ...x, runDay: today, queue: [...x.queue, mkChestItem('run')] }));
  };
  // אבני דרך ברצף: רק כשהרצף שווה בדיוק לאבן הדרך, וכל אבן פעם אחת לכל רצף (נמחק כשהרצף נשבר)
  useEffect(() => {
    if (!chestSrcReady() || !STREAK_CHEST_MILESTONES.includes(dayStreak) || chestSrcRef.current.streakMs.includes(dayStreak)) return;
    updateChestSrc(x => ({ ...x, streakMs: [...x.streakMs, dayStreak], queue: [...x.queue, mkChestItem('streak', { n: dayStreak })] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayStreak, profileHydrated]);
  // עקביות שבועית: תרגול ב-5 ימים לפחות בשבוע, פעם בשבוע
  useEffect(() => {
    if (!chestSrcReady() || !weekStartDate || daysPracticedThisWeek < WEEK_CHEST_MIN_DAYS || chestSrcRef.current.weekKey === weekStartDate) return;
    updateChestSrc(x => ({ ...x, weekKey: weekStartDate, queue: [...x.queue, mkChestItem('week')] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daysPracticedThisWeek, weekStartDate, profileHydrated]);
  // שיא אישי: יותר תשובות נכונות בשבוע מהשיא הקודם (רק אם היה שיא קודם משמעותי), פעם בשבוע
  useEffect(() => {
    if (!chestSrcReady() || correctThisWeek <= chestSrcRef.current.bestWeek) return;
    const s = chestSrcRef.current;
    const award = s.bestWeek >= RECORD_MIN_PRIOR_BEST && !!weekStartDate && s.recordWeek !== weekStartDate;
    updateChestSrc(x => ({ ...x, bestWeek: correctThisWeek, recordWeek: award ? weekStartDate : x.recordWeek, queue: award ? [...x.queue, mkChestItem('record')] : x.queue }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [correctThisWeek, weekStartDate, profileHydrated]);
  // שליטה בנושא: 80% הצלחה לפחות אחרי 15 ניסיונות, פעם אחת לכל נושא ועד 2 ביום
  useEffect(() => {
    const t = activeQuestion?.topic;
    if (!chestSrcReady() || !t) return;
    const st = topicStats[t];
    if (!st || st.attempted < MASTERY_MIN_ATTEMPTS || st.correct / st.attempted < MASTERY_MIN_PERCENT) return;
    const s = chestSrcRef.current;
    const today = todayStr();
    if (s.topics.includes(t) || (s.masteryDay === today && s.masteryToday >= MASTERY_MAX_PER_DAY)) return;
    updateChestSrc(x => ({ ...x, topics: [...x.topics, t], masteryDay: today, masteryToday: (x.masteryDay === today ? x.masteryToday : 0) + 1, queue: [...x.queue, mkChestItem('mastery', { topic: t })] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicStats, profileHydrated]);
  // הרובוט מביא את התיבה הבאה בתור (לא חלון שקופץ סתם): מופיע עם התיבה, והתלמיד לוחץ לפתוח.
  // תיבה שהתלמיד סגר בלי לפתוח נשארת בתור ותוצע שוב בכניסה הבאה
  const mentorChestShownRef = useRef<Set<string>>(new Set());
  const mentorChestMessage = (it: ChestQueueItem): string => {
    const n = (profile.firstName || '').trim();
    const nn = n ? n + ', ' : '';
    switch (it.src) {
      case 'exam': return `${nn}ציון מצוין במבחן! הבאתי לך תיבה.`;
      case 'run': return `${nn}${RUN_CHEST_LENGTH} תשובות נכונות ברצף! הבאתי לך תיבה.`;
      case 'week': return `${nn}תרגלת ${WEEK_CHEST_MIN_DAYS} ימים השבוע, עקביות מרשימה! הבאתי לך תיבה.`;
      case 'record': return `${nn}שיא אישי חדש השבוע! הבאתי לך תיבה.`;
      case 'streak': return `${nn}${it.n} ימים ברצף! הבאתי לך תיבה.`;
      case 'mastery': return `${nn}הגעת ל-${Math.round(MASTERY_MIN_PERCENT * 100)}% הצלחה בנושא "${it.topic || ''}"! הבאתי לך תיבה.`;
      case 'game': return `${nn}משחק מעולה! הבאתי לך תיבה.`;
    }
  };
  useEffect(() => {
    if (chestSrc.queue.length === 0 || !supabaseUser || !profileHydrated || !tourDone || tourOpen) return;
    if (currentView !== 'home' && currentView !== 'exam_summary') return;
    if (mentorVisit || practiceBonusCelebrationOpen || streakRushOpen || badgeChestQueue.length > 0 || messageModalOpen || milestoneNotices.length > 0 || pendingMilestone) return;
    const item = chestSrc.queue.find(q => !mentorChestShownRef.current.has(q.id));
    if (!item) return;
    const t = setTimeout(() => {
      mentorChestShownRef.current.add(item.id);
      setMentorVisit({ message: mentorChestMessage(item), gift: true, quest: 'reward', src: item });
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chestSrc.queue.length, currentView, mentorVisit, practiceBonusCelebrationOpen, streakRushOpen, badgeChestQueue.length, messageModalOpen, milestoneNotices.length, pendingMilestone, profileHydrated, supabaseUser?.id, tourDone, tourOpen]);
  const openMentorSourceChest = (item: ChestQueueItem) => {
    setMentorVisit(null);
    if (!chestSrcRef.current.queue.some(q => q.id === item.id)) return; // כבר נפתחה
    updateChestSrc(x => ({ ...x, queue: x.queue.filter(q => q.id !== item.id) })); // מוציאים מהתור מיד, כך שאי אפשר לפתוח פעמיים
    const def = describeChestSource(item);
    const chest = rollPracticeChest(def.weights, collectionOwned, collectionDry);
    grantChest(chest);
    setPracticeChest(chest);
    setPracticeChestOpened(false);
    setPracticeChestFromMentor(false);
    setPracticeChestFromQuest(false);
    setPracticeChestFromDaily(false);
    setPracticeChestLabel({ title: def.title, sub: def.sub, note: def.note });
    setPracticeBonusCelebrationOpen(true);
  };

  const openMentorGift = () => {
    const today = todayStr();
    setMentorVisit(null);
    if (mentorGiftDate === today) return;
    saveMentorGiftDate(today); // מסמנים מיד, כך שאי אפשר לקבל פעמיים באותו יום
    const chest = rollPracticeChest(undefined, collectionOwned, collectionDry);
    grantChest(chest);
    setPracticeChest(chest);
    setPracticeChestOpened(false);
    setPracticeChestFromMentor(true);
    setPracticeChestFromQuest(false);
    setPracticeBonusCelebrationOpen(true);
  };

  // ===== משימת הרובוט: "תקן טעויות וזכה בתיבה" =====
  useEffect(() => {
    const uid = supabaseUser?.id;
    if (!uid) return;
    try {
      const r = JSON.parse(localStorage.getItem('alpha_mentor_quest_' + uid) || 'null');
      if (r && typeof r.date === 'string' && ['offered', 'active', 'done', 'claimed'].includes(r.status)) {
        setMentorQuest({ date: r.date, target: clampInt(r.target, 1, 20), fixed: clampInt(r.fixed, 0, 20), status: r.status });
      }
    } catch { /* ignore */ }
  }, [supabaseUser?.id]);
  useEffect(() => {
    const uid = supabaseUser?.id;
    if (!uid || !mentorQuest) return;
    try { localStorage.setItem('alpha_mentor_quest_' + uid, JSON.stringify(mentorQuest)); } catch { /* ignore */ }
  }, [supabaseUser?.id, mentorQuest]);

  // סופרים זמן פעילות בלבד (לשונית גלויה). אחרי 10 דקות, אם יש מספיק טעויות והמסך פנוי, הרובוט מציע משימה (פעם אחת ביום)
  const mentorActiveMsRef = useRef<number>(0);
  type QuestKind = 'time' | 'wrong' | 'exam' | 'return' | 'entry' | 'evening';
  const offerQuestRef = useRef<(kind: QuestKind, percent?: number) => boolean>(() => false);
  // הצעת משימה: תמיד בכפוף לאותם תנאים (מספיק טעויות, פעם אחת ביום, אין חלון אחר פתוח). מחזיר true אם ההצעה הוצגה
  offerQuestRef.current = (kind, percent) => {
    if (!supabaseUser?.id || !profileHydrated || !selectedGrade) return false;
    if (currentView !== 'home' && currentView !== 'exam_summary') return false;
    if (!tourDone || tourOpen) return false;
    if (mentorVisit || practiceBonusCelebrationOpen || streakRushOpen || badgeChestQueue.length > 0) return false;
    const today = todayStr();
    if (mentorQuest && mentorQuest.date === today) return false; // כבר הוצעה/בוצעה היום
    const mistakes = QUESTIONS_DATA.filter(q => q.grade === selectedGrade && wrongQuestionIds.includes(q.id)).length;
    if (mistakes < MENTOR_QUEST_MIN_MISTAKES) return false;
    const t = kind === 'entry' ? MENTOR_QUEST_EASY_TARGET : MENTOR_QUEST_TARGET;
    const n = (profile.firstName || '').trim();
    const nn = n ? n + ', ' : '';
    const message =
      kind === 'wrong' ? `${nn}כמה טעויות ברצף, זה קורה לכולם. בוא/י נהפוך את זה לתיבה: תקן/י ${t} מהטעויות שלך נכון.`
      : kind === 'exam' ? `${nn}${percent ?? ''}% במבחן. רוצה להפוך את הטעויות לתיבה? תקן/י ${t} מהן נכון.`
      : kind === 'return' ? `${nn}התגעגעתי אליך! תקן/י ${t} מהטעויות שלך ותקבל/י תיבה כדי לחזור לעניינים.`
      : kind === 'entry' ? `${nn}משימה קלה: תקן/י ${t} מהטעויות שלך ותקבל/י תיבה!`
      : kind === 'evening' ? `${nn}עוד משימה אחת לפני שמסיימים? תקן/י ${t} טעויות וקבל/י תיבה.`
      : `${nn}יש לי הצעה: תקן/י ${t} מהטעויות שלך נכון ותקבל/י תיבה!`;
    setMentorQuest({ date: today, target: t, fixed: 0, status: 'offered' });
    setMentorVisit({ message, gift: false, quest: 'offer' });
    return true;
  };
  // סופרים זמן פעילות בלבד (לשונית גלויה): אחרי 10 דקות, או אחרי 20:00 אחרי 2 דקות, הרובוט מציע משימה
  const mentorEveningTriedRef = useRef<boolean>(false);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      mentorActiveMsRef.current += 15000;
      const ms = mentorActiveMsRef.current;
      if (!mentorEveningTriedRef.current && new Date().getHours() >= MENTOR_EVENING_HOUR && ms >= 2 * 60 * 1000) {
        if (offerQuestRef.current('evening')) { mentorEveningTriedRef.current = true; return; }
      }
      if (ms >= MENTOR_QUEST_AFTER_MS) offerQuestRef.current('time');
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const acceptMentorQuest = () => {
    setMentorVisit(null);
    setCurrentView('home');
    setMentorQuest(p => (p ? { ...p, status: 'active' } : p));
    setSelectedSubTopics([]);
    setSelectedTopic(FOCUS_MISTAKES_TOPIC);
    setTimeout(() => document.getElementById('practice-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
  };

  // כשהמשימה הושלמה, הרובוט חוזר עם התיבה (גם אם התלמיד היה במסך אחר באותו רגע)
  useEffect(() => {
    if (mentorQuest?.status !== 'done' || currentView !== 'home' || mentorVisit || practiceBonusCelebrationOpen) return;
    const n = (profile.firstName || '').trim();
    const t = setTimeout(() => setMentorVisit({ message: `${n ? n + ', ' : ''}תיקנת ${mentorQuest.target} טעויות! הרווחת תיבה, בוא/י לפתוח.`, gift: true, quest: 'reward' }), 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mentorQuest?.status, currentView, mentorVisit, practiceBonusCelebrationOpen]);

  const openMentorReward = () => {
    setMentorVisit(null);
    if (mentorQuest?.status !== 'done') return;
    setMentorQuest({ ...mentorQuest, status: 'claimed' }); // מסמנים מיד, כך שאי אפשר לקבל פעמיים
    const chest = rollPracticeChest(MENTOR_QUEST_CHEST_WEIGHTS, collectionOwned, collectionDry);
    grantChest(chest);
    setPracticeChest(chest);
    setPracticeChestOpened(false);
    setPracticeChestFromMentor(true);
    setPracticeChestFromQuest(true);
    setPracticeBonusCelebrationOpen(true);
  };

  const continueWhereILeftOff = () => {
    if (lastPractice) {
      if (lastPractice.grade !== selectedGrade) handleGradeChange(lastPractice.grade);
      setSelectedTopic(lastPractice.topic);
      setTimeout(() => document.getElementById('practice-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    } else {
      document.getElementById('home-selectors')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // מסך בונוס הרצף: מופיע במסך הבית כשהרצף הגיע לכפולה של 7 והבונוס טרם נוצל
  useEffect(() => {
    if (!supabaseUser || currentView !== 'home' || streakRushOpen || streakRushSnoozed) return;
    if (dayStreak > 0 && dayStreak % STREAK_BONUS_EVERY === 0 && streakBonusMarker !== dayStreak) setStreakRushOpen(true);
  }, [supabaseUser, currentView, dayStreak, streakBonusMarker, streakRushOpen, streakRushSnoozed]);

  const [badgeChestOpened, setBadgeChestOpened] = useState<boolean>(false);

  // בונוס תרגול: כל 10 תרגילים שנפתרים נכון (בתרגול הרגיל, לא במבחן) מזכים ב-70 מטבעות + הודעת חגיגה
  const PRACTICE_BONUS_INTERVAL = 10;
  const [practiceBonusMilestone, setPracticeBonusMilestone] = useState<number>(0);
  const [practiceChest, setPracticeChest] = useState<PracticeChest | null>(null);
  const [practiceChestOpened, setPracticeChestOpened] = useState<boolean>(false);

  const badgeLabelFor = (id: BadgeId): string => {
    if (id === 'examScore90') return 'ציון 90+ במבחן';
    if (id.startsWith('streak_')) return `רצף של ${id.replace('streak_', '')} ימים`;
    if (id.startsWith('q_')) return `${id.replace('q_', '')} שאלות נענו נכון`;
    return 'הישג חדש';
  };

  const unlockBadge = (id: BadgeId) => {
    if (unlockedBadges.includes(id)) return;
    setUnlockedBadges(prev => [...prev, id]);
    // תיבה מיוחדת (900 עד 1,100 מטבעות) במקום 1000 קבועים. המטבעות מתווספים מיד, והחלון רק חושף אותם
    const amount = rollSpecialChest();
    addCoins(amount);
    setBadgeChestQueue(prev => [...prev, { title: badgeLabelFor(id), amount }]);
  };

  // בודק אוטומטית אחרי כל שינוי רלוונטי אם עלינו לרמת תג חדשה
  useEffect(() => {
    STREAK_LEVELS.forEach(lvl => { if (dayStreak >= lvl) unlockBadge(`streak_${lvl}` as BadgeId); });
    QUESTIONS_LEVELS.forEach(lvl => { if (answeredIds.length >= lvl) unlockBadge(`q_${lvl}` as BadgeId); });
    if (bestExamScorePercent >= 90) unlockBadge('examScore90');
  }, [dayStreak, answeredIds, bestExamScorePercent]);

  // ==========================================
  // קוד חברים (Referral) - כרגע קוד קבוע לדוגמה בלבד
  // TODO בעתיד: הקוד ייווצר ע"י Supabase (מזהה ייחודי אמיתי לכל תלמיד),
  // ומעקב אחרי הרשמות דרך הקוד יתבצע בטבלה נפרדת בשרת.
  // ==========================================
  const [referralCode, setReferralCode] = useState<string>('');
  const [referralCopied, setReferralCopied] = useState<boolean>(false);

  const copyReferralLink = () => {
    const link = `${window.location.origin}?ref=${referralCode}`;
    navigator.clipboard?.writeText(link);
    setReferralCopied(true);
    setTimeout(() => setReferralCopied(false), 2000);
  };

  const [progressSelectedTopics, setProgressSelectedTopics] = useState<string[]>([]);

  // ==========================================================
  // תפריטים נפתחים מעוצבים לבחירת כיתה/נושא (במקום select רגיל של הדפדפן)
  // ==========================================================
  const [gradeDropdownOpen, setGradeDropdownOpen] = useState<boolean>(false);
  const [topicDropdownOpen, setTopicDropdownOpen] = useState<boolean>(false);
  const gradeDropdownRef = useRef<HTMLDivElement>(null);
  const topicDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (gradeDropdownRef.current && !gradeDropdownRef.current.contains(e.target as Node)) setGradeDropdownOpen(false);
      if (topicDropdownRef.current && !topicDropdownRef.current.contains(e.target as Node)) setTopicDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [showTopicPicker, setShowTopicPicker] = useState<boolean>(false);

  // תרגול בסיסי: המשחק נפתח במסך מלא (iframe) מהכפתור שבדף הבית
  const [basicsOpen, setBasicsOpen] = useState<boolean>(false);
  // הכפתור מוצג רק כשנבחרה כיתה ו' (האות ו כאות עצמאית, או הספרה 6)
  const isGradeSix = /(^|[^\u05D0-\u05EA])ו([^\u05D0-\u05EA]|$)/.test(selectedGrade) || /(^|\D)6(\D|$)/.test(selectedGrade);
  // ===== סיור היכרות עם הרובוט =====
  const tourSteps = TOUR_STEPS.filter(st => !st.gradeSixOnly || isGradeSix);
  const [tourStep, setTourStep] = useState<number>(0);
  const [tourReplay, setTourReplay] = useState<boolean>(false);
  const tourGrantedRef = useRef<boolean>(false);
  const saveTourDone = () => {
    setTourDone(true);
    const uid = supabaseUser?.id;
    if (!uid) return;
    try { localStorage.setItem('alpha_tour_' + uid, '1'); } catch { /* ignore */ }
    (async () => {
      try {
        const { error } = await supabase.from('profiles').update({ tour_done: true }).eq('id', uid);
        if (error) console.warn('tour_done לא נשמר בשרת (האם העמודה קיימת?):', error.message);
      } catch (err) {
        console.warn('tour_done לא נשמר בשרת:', err);
      }
    })();
  };
  // התחלה אוטומטית בכניסה הראשונה לחשבון
  useEffect(() => {
    if (!supabaseUser?.id || !profileHydrated || approvalStatus !== 'approved' || tourDone || tourOpen || currentView !== 'home') return;
    const t = setTimeout(() => { setTourReplay(false); setTourStep(0); tourGrantedRef.current = false; setTourOpen(true); }, 1500);
    return () => clearTimeout(t);
  }, [supabaseUser?.id, profileHydrated, approvalStatus, tourDone, tourOpen, currentView]);
  // מעבר לדף של השלב הנוכחי
  useEffect(() => {
    if (!tourOpen) return;
    const st = tourStep < tourSteps.length ? tourSteps[tourStep] : null;
    const view: TourView = st ? st.view : (tourReplay ? 'account' : 'home');
    if (currentView !== view) { setCurrentView(view); try { window.scrollTo({ top: 0 }); } catch { /* ignore */ } }
    // חלונות האתר שהסיור מסביר (משימות יומיות, תפריט הכוחות והמובילים): פתוחים רק בשלבים שלהם
    const sid = st ? st.id : '';
    setDailyTasksPanelOpen(sid === 'tasks-info');
    setSideMenuOpen(sid === 'powers-info' || sid === 'leaderboard-info');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourOpen, tourStep]);
  // מסך הסיום: מסמנים שהסיור הושלם ונותנים את המטבעות פעם אחת בלבד (גם אם דילג)
  useEffect(() => {
    if (!tourOpen || tourStep < tourSteps.length || tourReplay || tourGrantedRef.current || tourDone) return;
    tourGrantedRef.current = true;
    saveTourDone();
    addCoins(TOUR_REWARD_COINS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourOpen, tourStep, tourReplay, tourDone]);
  const finishTour = () => {
    setTourOpen(false);
    setCurrentView(tourReplay ? 'account' : 'home');
    setTourReplay(false);
    try { window.scrollTo({ top: 0 }); } catch { /* ignore */ }
  };
  const startTourReplay = () => { setTourReplay(true); setTourStep(0); setTourOpen(true); };


  // חיבור התרגול הבסיסי למטבעות: כל עליית רמה במשחק פותחת תיבה (פעם אחת בלבד לכל אבן דרך)
  const basicsFrameRef = useRef<HTMLIFrameElement>(null);
  const basicsClaimedRef = useRef<string[]>([]);
  const basicsHydratedRef = useRef<boolean>(false);
  const basicsUserIdRef = useRef<string | null>(null);
  const basicsProgressRef = useRef<BasicsProgress | null>(null);
  const flushBasicsRef = useRef<() => void>(() => {});
  basicsHydratedRef.current = profileHydrated;
  basicsUserIdRef.current = supabaseUser?.id ?? null;
  const [chestQueue, setChestQueue] = useState<BasicsChest[]>([]);
  const [chestOpened, setChestOpened] = useState<boolean>(false);

  useEffect(() => {
    // שמירת התקדמות המשחק בשרת: דחייה קצרה כדי לא לכתוב אחרי כל שאלה, ושמירה מיידית בסגירה
    let saveTimer: number | null = null;
    let dirty = false;
    const flush = () => {
      if (saveTimer !== null) { window.clearTimeout(saveTimer); saveTimer = null; }
      if (!dirty) return;
      dirty = false;
      const uid = basicsUserIdRef.current;
      const data = basicsProgressRef.current;
      if (!uid || !data) return;
      (async () => {
        try {
          const { error } = await supabase.from('profiles').update({ basics_progress: data }).eq('id', uid);
          if (error) console.warn('basics_progress לא נשמר בשרת (האם העמודה קיימת?):', error.message);
        } catch (err) {
          console.warn('basics_progress לא נשמר בשרת:', err);
        }
      })();
    };
    flushBasicsRef.current = flush;
    const onPageHide = () => flush();
    window.addEventListener('pagehide', onPageHide);

    const onMessage = (e: MessageEvent) => {
      // מקבלים הודעות רק מחלון המשחק עצמו
      if (!basicsFrameRef.current || e.source !== basicsFrameRef.current.contentWindow) return;
      const d = e.data;
      // טעינה ושמירה של הרמה והכוכבים
      if (d && (d.type === 'mg-hello' || d.type === 'mg-state')) {
        const uidP = basicsUserIdRef.current;
        if (!uidP || !basicsHydratedRef.current) return;
        if (d.type === 'mg-hello') {
          (e.source as Window).postMessage({ type: 'mg-load', progress: basicsProgressRef.current }, '*');
          return;
        }
        const incoming = sanitizeBasicsProgress(d.state);
        if (!incoming) return;
        const merged = mergeBasicsProgress(basicsProgressRef.current, incoming);
        basicsProgressRef.current = merged;
        try { localStorage.setItem('alpha_basics_progress_' + uidP, JSON.stringify(merged)); } catch { /* ignore */ }
        dirty = true;
        if (saveTimer !== null) window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(flush, 4000);
        return;
      }
      if (!d || d.type !== 'mg-progress' || !Array.isArray(d.earned)) return;
      const uid = basicsUserIdRef.current;
      if (!uid || !basicsHydratedRef.current) return;

      const fresh: string[] = Array.from(new Set<string>(
        d.earned.filter((id: unknown): id is string => typeof id === 'string' && BASICS_ID_RE.test(id) && !basicsClaimedRef.current.includes(id))
      ));
      if (fresh.length === 0) return;
      fresh.sort((a, b) => Number(a.split(':')[1]) - Number(b.split(':')[1]));

      const items: BasicsChest[] = fresh.map((id) => {
        const [topic, lv] = id.split(':');
        const tier = Number(lv) - 1;
        return { id, topic, tier, amount: rollBasicsChest(tier) };
      });
      const total = items.reduce((s, c) => s + c.amount, 0);

      // מסמנים מיד שהתיבות נוצלו (כך אי אפשר לקבל אותן פעמיים), גם בדפדפן וגם בשרת
      const nextClaimed = [...basicsClaimedRef.current, ...fresh];
      basicsClaimedRef.current = nextClaimed;
      try { localStorage.setItem('alpha_basics_claimed_' + uid, JSON.stringify(nextClaimed)); } catch { /* ignore */ }
      (async () => {
        try {
          const { error } = await supabase.from('profiles').update({ basics_claimed: nextClaimed }).eq('id', uid);
          if (error) console.warn('basics_claimed לא נשמר בשרת (האם העמודה קיימת?):', error.message);
        } catch (err) {
          console.warn('basics_claimed לא נשמר בשרת:', err);
        }
      })();

      // המטבעות נכנסים ליתרה בלבד (לא לטבלת המובילים ולא למשימות היומיות).
      // כדי שיספרו גם שם, החלף את השורה הבאה ב: addCoins(total);
      setCoins((prev) => prev + total);
      setChestQueue((prev) => [...prev, ...items]);
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('pagehide', onPageHide);
      flush();
    };
  }, []);
  // כשחלון המשחק נסגר: שומרים מיד בשרת
  useEffect(() => {
    if (!basicsOpen) flushBasicsRef.current();
  }, [basicsOpen]);
  useEffect(() => {
    if (!basicsOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setBasicsOpen(false); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [basicsOpen]);
  const bottomNavRef = useRef<HTMLDivElement>(null);
  const [navHeight, setNavHeight] = useState<number>(0);

  useEffect(() => {
    const measure = () => {
      if (bottomNavRef.current) {
        setNavHeight(bottomNavRef.current.offsetHeight);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    const interval = setInterval(measure, 500); // תופס גם שינויים בזמן טעינת פונטים/רינדור ראשוני
    return () => {
      window.removeEventListener('resize', measure);
      clearInterval(interval);
    };
  }, []);

  const allAvailableTopics = Array.from(new Set(QUESTIONS_DATA.filter(q => q.grade === selectedGrade).map(q => q.topic)));

  // פונקציית הגרלה לתרגול הרגיל
  const selectRandomQuestion = (grade: string, topic: string, difficulty: 'easy' | 'medium' | 'hard', currentAnswered: number[]) => {
    let pool = QUESTIONS_DATA.filter(q => {
      const matchesGrade = q.grade === grade;
      const matchesTopic =
        topic === FOCUS_WEAKNESS_TOPIC ? focusTopicsList.includes(q.topic) :
        topic === FOCUS_MISTAKES_TOPIC ? wrongQuestionIds.includes(q.id) :
        q.topic === topic;
      const matchesDifficulty = topic === FOCUS_MISTAKES_TOPIC ? true : q.difficulty === difficulty;
      
      const hasSubTopic = (q as any).subTopic !== undefined;
      const matchesSubTopic = !hasSubTopic || selectedSubTopics.length === 0 || selectedSubTopics.includes((q as any).subTopic);
  
      return matchesGrade && matchesTopic && matchesDifficulty && matchesSubTopic;
    });
    if (pool.length === 0) return null;

    let unvisited = pool.filter(q => !currentAnswered.includes(q.id));
    if (unvisited.length === 0) {
      if (difficulty === 'easy') {
        setPendingDifficulty('medium');
        return selectRandomQuestion(grade, topic, 'medium', []);
      } else if (difficulty === 'medium') {
        setPendingDifficulty('hard');
        return selectRandomQuestion(grade, topic, 'hard', []);
      } else {
        unvisited = pool;
        setSessionSeenIds([]);
      }
    }
    const randomIndex = Math.floor(Math.random() * unvisited.length);
    return unvisited[randomIndex];
  };

  useEffect(() => {
    if (selectedGrade && selectedTopic) {
      setCurrentDifficulty('easy');
      setPendingDifficulty('easy');
      setStreak(0);
      setWrongStreak(0);
      setSessionSeenIds([]);
      setUserAnswer('');
      setFeedback({ status: '', message: '' });
      setShowSolution(false);
      setIsAnswerSubmitted(false);
      
      const firstQ = selectRandomQuestion(selectedGrade, selectedTopic, 'easy', []);
      setActiveQuestion(firstQ);
    } else {
      setActiveQuestion(null);
    }
  }, [selectedGrade, selectedTopic]);

  // הפעלת/עצירת טיימר המבחן בהתאם למסך הנוכחי
  useEffect(() => {
    if (currentView === 'exam_active') {
      examTimerRef.current = setInterval(() => {
        setExamTimeLeft(prev => {
          if (prev <= 1) {
            if (examTimerRef.current) clearInterval(examTimerRef.current);
            const totalAnswered = examHistory.length;
            const correctCount = examHistory.filter(h => h.isCorrect).length;
            const percent = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;
            // "המבחן הכי טוב" נספר רק ממבחנים ברמת בינוני ומעלה - לא רוצים שציון מושלם ברמת קל ייצור רושם מוטעה
            if (examDifficulty !== 'easy') {
              setBestExamScorePercent(prevBest => Math.max(prevBest, percent));
            }
            if (totalAnswered > 0) evaluateExamDailyTasks(percent, examDifficulty);
            awardExamChest(percent, totalAnswered, examDifficulty);
            setCurrentView('exam_summary');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (examTimerRef.current) {
        clearInterval(examTimerRef.current);
        examTimerRef.current = null;
      }
    };
  }, [currentView]);

  // פורמט תצוגת הטיימר כ-MM:SS
  const formatExamTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // החלף את הלינק בכתובת ה-Raw של ה-Gist שלך
      const response = await fetch('https://gist.githubusercontent.com/sagif0509451430-sketch/51650f8eb5f94dd4b04077193e36d19c/raw/alpha-codes.json?nocache=' + new Date().getTime(), { cache: "no-store" });
      const data = await response.json();
      
      // בודקים מול הרשימה שחזרה מה-Gist
      if (data.allowedCodes.some(pwd => pwd.toLowerCase() === passwordInput.trim().toLowerCase())) {
        setIsAuthenticated(true);
      } else {
        setLoginError('סיסמה שגויה או שהמנוי פג תוקף.');
      }
    } catch (error) {
      setLoginError('שגיאת תקשורת, נסה שוב.');
    }
  };

  // ==========================================================
  // אם נכנסו עם קישור הזמנה (?ref=ALPHA-XXXXX) - שומרים את הקוד לשימוש בהרשמה
  // ==========================================================
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refFromUrl = params.get('ref');
    if (refFromUrl) {
      localStorage.setItem('alpha_pending_ref', refFromUrl);
    }
  }, []);

  // ==========================================================
  // בדיקה אוטומטית אם יש כבר תלמיד מחובר (session שמור) - רץ פעם אחת בטעינת הדף
  // ==========================================================
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSupabaseUser(data.session?.user ?? null);
      setAuthChecked(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSupabaseUser(session?.user ?? null);
      if (!session) {
        // התנתקות - מנקים את הנתונים המקומיים כדי שלא "ידלפו" למשתמש הבא באותו מכשיר
        setProfileHydrated(false);
        setProfile(emptyProfile);
        setProfileSaved(false);
        setCoins(0);
        setSeasonCoins(0);
        setDailyTasksDate('');
        setDailyTasksProgress({});
        setDailyTasksClaimed(false);
        setLeaderboardLoaded(false);
        setAnsweredIds([]);
        setSessionSeenIds([]);
        setWrongQuestionIds([]);
        setAiHelpUsedToday(0);
        setAiHelpDate('');
        setAiHelpModalOpen(false);
        setAiHelpHintText('');
        setAiHelpError('');
        setCardMeterProgress(0);
        setCardMeterThreshold(10);
        setCardMeterReady(false);
        setCardRevealOpen(false);
        setPendingMessage(null);
        setPendingMessageCoins(0);
        setMessageModalOpen(false);
        setCorrectThisWeek(0);
        setWrongThisWeek(0);
        setDaysPracticedThisWeek(0);
        setWeekStartDate('');
        setDayStreak(0);
        setLastPracticeDate(null);
        setUnlockedBadges([]);
        setCollectionOwned([]);
        setCollectionPrizeClaimed(false);
        chestSrcRef.current = EMPTY_CHEST_SOURCES;
        chestSrcLoadedRef.current = false;
        setChestSrc(EMPTY_CHEST_SOURCES);
        setCollectionDry(0);
        setTourDone(false);
        setTourOpen(false);
        setCollectionMilestones([]);
        setBestExamScorePercent(0);
        setReferralCode('');
        setProgressSelectedTopics([]);
        setSelectedGrade('');
        setGradeChangeLog([]);
        setStreakRestoreTokens(3);
        setStreakTokensMonth('');
        setLostStreakValue(0);
        setPowersWeekStart('');
        setExtraTimeUsedThisWeek(false);
        setDoubleCoinsUsedThisWeek(false);
        setExtraExamTimeActive(false);
        setDoubleCoinsActive(false);
        setExamDoubleCoinsActive(false);
        setPracticeBonusCelebrationOpen(false);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // ==========================================================
  // ברגע שיש תלמיד מחובר - טוענים (או יוצרים) את שורת הפרופיל שלו מהשרת
  // ==========================================================
  useEffect(() => {
    if (!supabaseUser) return;
    basicsClaimedRef.current = [];
    basicsProgressRef.current = null;
    (async () => {
      const { data: existing, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', supabaseUser.id)
        .maybeSingle();

      if (existing) {
        setProfile({
          firstName: existing.first_name || '',
          lastName: existing.last_name || '',
          grade: existing.grade || '',
          school: existing.school || '',
          mathLove: existing.math_love ?? 3,
          lastExamGrade: existing.last_exam_grade || '',
          weakTopics: existing.weak_topics || '',
        });
        setProfileSaved(!!(existing.first_name && existing.last_name));
        setCoins(existing.coins ?? 0);
        setSeasonCoins(existing.season_coins ?? 0);
        setDailyTasksDate(existing.daily_tasks_date || '');
        setDailyTasksProgress(existing.daily_tasks_progress || {});
        setDailyTasksClaimed(existing.daily_tasks_claimed ?? false);
        setAnsweredIds(existing.answered_ids ?? []);
        setTopicStats(existing.topic_stats ?? {});
        setWrongQuestionIds(existing.wrong_question_ids ?? []);
        {
          const todayStr = new Date().toISOString().slice(0, 10);
          if (existing.ai_help_date === todayStr) {
            setAiHelpUsedToday(existing.ai_help_used_today || 0);
          } else {
            setAiHelpUsedToday(0);
          }
          setAiHelpDate(todayStr);
        }
        setCardMeterProgress(existing.card_meter_progress ?? 0);
        setCardMeterThreshold(existing.card_meter_threshold ?? 10);
        setCardMeterReady((existing.card_meter_progress ?? 0) >= (existing.card_meter_threshold ?? 10));
        {
          // בונוס הרצף: הערך הגבוה מבין השרת לגיבוי בדפדפן. נקבע לפני הרצף עצמו כדי שהבונוס לא יקפוץ בטעות בטעינה
          let localM = 0;
          try { localM = Number(localStorage.getItem('alpha_streak_bonus_' + supabaseUser.id) || '0') || 0; } catch { /* ignore */ }
          setStreakBonusMarker(Math.max(Number(existing.streak_bonus_at) || 0, localM));
        }
        {
          // מתנת הדמות: התאריך האחרון שבו נפתחה מתנה (השרת + גיבוי בדפדפן)
          let localG = '';
          try { localG = localStorage.getItem('alpha_mentor_gift_' + supabaseUser.id) || ''; } catch { /* ignore */ }
          const dbG = typeof existing.mentor_gift_date === 'string' ? existing.mentor_gift_date : '';
          setMentorGiftDate(dbG > localG ? dbG : localG);
        }
        {
          let lg: GameStats = EMPTY_GAME_STATS;
          try { lg = normalizeGameStats(JSON.parse(localStorage.getItem('alpha_games_' + supabaseUser.id) || 'null')); } catch { /* ignore */ }
          setGameStats(mergeGameStats(normalizeGameStats(existing.game_stats), lg));
        }
        {
          let lt = false;
          try { lt = localStorage.getItem('alpha_tour_' + supabaseUser.id) === '1'; } catch { /* ignore */ }
          setTourDone(existing.tour_done === true || lt);
        }
        {
          let localD = '';
          try { localD = localStorage.getItem('alpha_daily_chest_' + supabaseUser.id) || ''; } catch { /* ignore */ }
          const dbD = typeof existing.daily_chest_date === 'string' ? existing.daily_chest_date : '';
          setDailyChestDate(dbD > localD ? dbD : localD);
        }
        {
          // אוסף פעולות החשבון: איחוד בין השרת לגיבוי בדפדפן
          let lo: unknown[] = []; let lp = false;
          try { const r = JSON.parse(localStorage.getItem('alpha_collection_' + supabaseUser.id) || 'null'); if (r) { lo = Array.isArray(r.owned) ? r.owned : []; lp = !!r.prize; } } catch { /* ignore */ }
          const db: any = existing.collection && typeof existing.collection === 'object' ? existing.collection : {};
          let lr: any = null;
          try { lr = JSON.parse(localStorage.getItem('alpha_collection_' + supabaseUser.id) || 'null'); } catch { /* ignore */ }
          const valid = new Set(COLLECTION_SYMBOLS.map(x => x.id));
          const dbOwned: unknown[] = Array.isArray(db.owned) ? db.owned : [];
          const owned = Array.from(new Set([...dbOwned, ...lo])).filter((x): x is string => typeof x === 'string' && valid.has(x));
          const ms = Array.from(new Set([...(Array.isArray(db.milestones) ? db.milestones : []), ...(Array.isArray(lr?.milestones) ? lr.milestones : [])])).filter((x): x is string => typeof x === 'string');
          setCollectionMilestones(ms); // קודם הבונוסים שנתבעו, כדי שלא יתקבלו פעמיים
          setCollectionPrizeClaimed(!!db.prize || lp);
          setCollectionOwned(owned);
          setCollectionDry(Math.max(0, Math.floor(Number((lo.length > dbOwned.length ? lr?.dry : db.dry) ?? 0)) || 0));
        }
        {
          // מקורות תיבות נוספים: איחוד בין השרת לגיבוי בדפדפן
          let localSrc: ChestSources = EMPTY_CHEST_SOURCES;
          try { localSrc = normalizeChestSources(JSON.parse(localStorage.getItem('alpha_chest_src_' + supabaseUser.id) || 'null')); } catch { /* ignore */ }
          const merged = mergeChestSources(normalizeChestSources(existing.chest_sources), localSrc);
          chestSrcRef.current = merged;
          setChestSrc(merged);
        }
        setDayStreak(existing.day_streak ?? 0);
        setLastPracticeDate(existing.last_practice_date ?? null);
        setUnlockedBadges((existing.unlocked_badges as BadgeId[]) ?? []);
        {
          // תיבות התרגול הבסיסי שכבר נפתחו (מהשרת + גיבוי בדפדפן)
          let local: unknown = [];
          try { local = JSON.parse(localStorage.getItem('alpha_basics_claimed_' + supabaseUser.id) || '[]'); } catch { /* ignore */ }
          const fromDb: unknown[] = Array.isArray(existing.basics_claimed) ? existing.basics_claimed : [];
          const merged = [...fromDb, ...(Array.isArray(local) ? local : [])].filter((x): x is string => typeof x === 'string');
          basicsClaimedRef.current = Array.from(new Set(merged));
          // התקדמות המשחק (רמה וכוכבים): מהשרת + גיבוי בדפדפן, ולכל תחנה נשארת הגרסה המתקדמת יותר
          let localP: unknown = null;
          try { localP = JSON.parse(localStorage.getItem('alpha_basics_progress_' + supabaseUser.id) || 'null'); } catch { /* ignore */ }
          basicsProgressRef.current = mergeBasicsProgress(sanitizeBasicsProgress(existing.basics_progress), sanitizeBasicsProgress(localP));
        }
        setBestExamScorePercent(existing.best_exam_score_percent ?? 0);
        setReferralCode(existing.referral_code || '');
        setProgressSelectedTopics(existing.selected_progress_topics ?? []);
        setSelectedGrade(existing.selected_grade || '');
        setGradeChangeLog(existing.grade_change_log ?? []);
        setApprovalStatus(existing.approval_status || 'approved');
        setPendingMessage(existing.pending_message || null);
        setPendingMessageCoins(existing.pending_message_coins || 0);

        const rollover = checkWeeklyRollover(existing.week_start_date || '');
        if (rollover.reset) {
          setCorrectThisWeek(0);
          setWrongThisWeek(0);
          setDaysPracticedThisWeek(0);
        } else {
          setCorrectThisWeek(existing.correct_this_week || 0);
          setWrongThisWeek(existing.wrong_this_week || 0);
          setDaysPracticedThisWeek(existing.days_practiced_this_week || 0);
        }
        setWeekStartDate(rollover.newStart);

        // ===== כוחות מיוחדים: בודקים אם הגיע הזמן לאיפוס חודשי/שבועי =====
        const nowMonth = getMonthKey();
        const savedMonth = existing.streak_tokens_month || '';
        if (savedMonth === nowMonth) {
          setStreakRestoreTokens(existing.streak_restore_tokens ?? 3);
        } else {
          setStreakRestoreTokens(3); // חודש חדש - איפוס
        }
        setStreakTokensMonth(nowMonth);
        setLostStreakValue(existing.lost_streak_value ?? 0);

        const savedWeekStart = existing.powers_week_start ? new Date(existing.powers_week_start) : null;
        const weekPassed = !savedWeekStart || (Date.now() - savedWeekStart.getTime()) >= 7 * 86400000;
        if (weekPassed) {
          setExtraTimeUsedThisWeek(false);
          setDoubleCoinsUsedThisWeek(false);
          setPowersWeekStart(new Date().toISOString().slice(0, 10));
        } else {
          setExtraTimeUsedThisWeek(existing.extra_time_used_this_week ?? false);
          setDoubleCoinsUsedThisWeek(existing.double_coins_used_this_week ?? false);
          setPowersWeekStart(existing.powers_week_start || new Date().toISOString().slice(0, 10));
        }
        setDoubleCoinsActive(existing.double_coins_active ?? false);
      } else {
        // תלמיד חדש - יוצרים לו שורה ריקה עם קוד הזמנה ייחודי, וממתין לאישור מנהל
        const newReferral = 'ALPHA-' + Math.random().toString(36).slice(2, 7).toUpperCase();
        const nameParts = signupFullName.trim().split(/\s+/);
        const signupFirst = nameParts[0] || '';
        const signupLast = nameParts.slice(1).join(' ') || '';
        await supabase.from('profiles').insert({ id: supabaseUser.id, referral_code: newReferral, approval_status: 'pending', first_name: signupFirst, last_name: signupLast });
        setApprovalStatus('pending');
        setProfile(prev => ({ ...prev, firstName: signupFirst, lastName: signupLast }));
        setReferralCode(newReferral);
        setStreakTokensMonth(getMonthKey());
        setPowersWeekStart(new Date().toISOString().slice(0, 10));

        // אם הגיע לכאן דרך קישור הזמנה של חבר - ננסה לממש בונוס לשני הצדדים
        const pendingRef = localStorage.getItem('alpha_pending_ref');
        if (pendingRef) {
          await supabase.rpc('redeem_referral', { ref_code: pendingRef });
          localStorage.removeItem('alpha_pending_ref');
          // מרעננים את יתרת המטבעות בפועל מהשרת (יתעדכן רק אם הבונוס אכן ניתן)
          const { data: refreshed } = await supabase.from('profiles').select('coins').eq('id', supabaseUser.id).maybeSingle();
          if (refreshed) setCoins(refreshed.coins ?? 0);
        }
      }
      chestSrcLoadedRef.current = true;
      setProfileHydrated(true);
    })();
  }, [supabaseUser]);

  // ==========================================================
  // כל שינוי רלוונטי (פרופיל, מטבעות, רצף, תגים) נשמר אוטומטית בשרת
  // רק אחרי שכבר טענו את הנתונים הקיימים (כדי לא לדרוס אותם בברירת מחדל ריקה)
  // ==========================================================
  useEffect(() => {
    if (!supabaseUser || !profileHydrated) return;
    const syncToServer = async () => {
      const { error } = await supabase.from('profiles').update({
        first_name: profile.firstName,
        last_name: profile.lastName,
        grade: profile.grade,
        school: profile.school,
        math_love: profile.mathLove,
        last_exam_grade: profile.lastExamGrade,
        weak_topics: profile.weakTopics,
        coins,
        season_coins: seasonCoins,
        daily_tasks_date: dailyTasksDate,
        daily_tasks_progress: dailyTasksProgress,
        daily_tasks_claimed: dailyTasksClaimed,
        answered_ids: answeredIds,
        topic_stats: topicStats,
        wrong_question_ids: wrongQuestionIds,
        ai_help_used_today: aiHelpUsedToday,
        ai_help_date: aiHelpDate,
        card_meter_progress: cardMeterProgress,
        card_meter_threshold: cardMeterThreshold,
        correct_this_week: correctThisWeek,
        wrong_this_week: wrongThisWeek,
        days_practiced_this_week: daysPracticedThisWeek,
        week_start_date: weekStartDate,
        day_streak: dayStreak,
        last_practice_date: lastPracticeDate,
        unlocked_badges: unlockedBadges,
        best_exam_score_percent: bestExamScorePercent,
        selected_progress_topics: progressSelectedTopics,
        selected_grade: selectedGrade,
        grade_change_log: gradeChangeLog,
        streak_restore_tokens: streakRestoreTokens,
        streak_tokens_month: streakTokensMonth,
        lost_streak_value: lostStreakValue,
        powers_week_start: powersWeekStart,
        extra_time_used_this_week: extraTimeUsedThisWeek,
        double_coins_used_this_week: doubleCoinsUsedThisWeek,
        double_coins_active: doubleCoinsActive,
      }).eq('id', supabaseUser.id);
      // חשוב: אם השמירה נכשלת (למשל עמודה חסרה בטבלה), זה יופיע עכשיו בקונסולה במקום להיכשל בשקט
      if (error) {
        console.error('שמירה ל-Supabase נכשלה:', error.message, error);
      }
    };
    syncToServer();
  }, [profile, coins, seasonCoins, dailyTasksDate, dailyTasksProgress, dailyTasksClaimed, answeredIds, topicStats, wrongQuestionIds, aiHelpUsedToday, aiHelpDate, cardMeterProgress, cardMeterThreshold, correctThisWeek, wrongThisWeek, daysPracticedThisWeek, weekStartDate, dayStreak, lastPracticeDate, unlockedBadges, bestExamScorePercent, progressSelectedTopics, selectedGrade, gradeChangeLog, streakRestoreTokens, streakTokensMonth, lostStreakValue, powersWeekStart, extraTimeUsedThisWeek, doubleCoinsUsedThisWeek, doubleCoinsActive]);

  const [authConfirmationSent, setAuthConfirmationSent] = useState<boolean>(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthConfirmationSent(false);
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
        // אם Supabase דורש אימות מייל - אין session מיד אחרי ההרשמה, למרות שאין שגיאה
        if (data.user && !data.session) {
          setAuthConfirmationSent(true);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
      }
    } catch (err: any) {
      const msg = err.message === 'Invalid login credentials' ? 'מייל או סיסמה שגויים'
        : err.message === 'Email not confirmed' ? 'צריך לאשר את המייל קודם - בדוק/י את תיבת הדואר'
        : (err.message || 'שגיאה, נסה שוב');
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  // בדיקת תשובה (תואם גם לתרגול וגם למבחן)
  // הפרמטר השני (optionAnswer) אופציונלי - משמש כשעונים על שאלת אמריקאית (כפתורי options)
  // כדי לא להיתקל בבעיית תזמון של ה-state, אם הוא קיים נשתמש בו במקום ב-userAnswer
  // רצף תשובות נכונות: מתקדם בכל תשובה נכונה, מתאפס בטעות, ובאבני דרך (3, 5, 10, 15...) יש חגיגה קטנה
  const registerCombo = (isCorrect: boolean) => {
    if (!isCorrect) { setCombo(0); return; }
    const n = combo + 1;
    setCombo(n);
    if (n === 3) window.setTimeout(() => { TourAudio.sparkle(); Haptics.buzz([20, 30, 20, 30, 60]); }, 260);
    else if (n >= 5 && n % 5 === 0) window.setTimeout(() => TourAudio.fanfare(), 260);
  };

  const handleCheckAnswer = (e: React.FormEvent, optionAnswer?: string) => {
    e.preventDefault();
    const finalAnswer = optionAnswer !== undefined ? optionAnswer : userAnswer;
    
    // מודול מבחן פעיל
    if (currentView === 'exam_active') {
      if (!activeQuestion || isAnswerSubmitted) return;
      const isCorrect = finalAnswer.trim() === activeQuestion.correctAnswer.trim();
      setIsAnswerSubmitted(true);
      setShowSolution(true);
      if (isCorrect) TourAudio.good(); else TourAudio.oops();
      registerCombo(isCorrect);

      let gainedCoins = 0;
      if (isCorrect) {
        // המטבעות נקבעים לפי רמת המבחן שנבחרה (לא לפי רמת הקושי של כל שאלה בנפרד)
        gainedCoins = examDifficulty === 'easy' ? 15 : 25;
        if (examDoubleCoinsActive) gainedCoins *= 2;
        addCoins(gainedCoins);
        setExamCoinsEarned(prev => prev + gainedCoins);
        setFeedback({ status: 'correct', message: `מצוין! צדקת והרווחת 💰 ${gainedCoins} מטבעות!` });
      } else {
        setFeedback({ status: 'wrong', message: 'תשובה לא מדויקת. המערכת רשמה זאת בגיליון הסיכום.' });
      }
      // עדכון מונים יומיים למשימות היומיות (גם תשובות מבחן נספרות לתרגול/נכון היום)
      bumpDailyTask('attemptedToday');
      if (isCorrect) {
        bumpDailyTask('correctToday');
        if (activeQuestion.difficulty === 'hard') bumpDailyTask('hardCorrectToday');
        if (activeQuestion.difficulty === 'medium') bumpDailyTask('mediumCorrectToday');
      }

      // הוספה להיסטוריית המבחן
      setExamHistory(prev => [...prev, {
        question: activeQuestion.question,
        userAnswer: finalAnswer,
        correctAnswer: activeQuestion.correctAnswer,
        isCorrect: isCorrect,
        difficulty: activeQuestion.difficulty
      }]);
      return;
    }

    // מודול תרגול רגיל
    if (!activeQuestion || isAnswerSubmitted) return;
    const isCorrect = finalAnswer.trim() === activeQuestion.correctAnswer.trim();
    setIsAnswerSubmitted(true);
    setShowSolution(true);
    if (isCorrect) TourAudio.good(); else TourAudio.oops();
    registerCombo(isCorrect);

    // עדכון מונים יומיים למשימות היומיות
    bumpDailyTask('attemptedToday');
    bumpDailyTask(`topic_${activeQuestion.topic}`);
    if (isCorrect) {
      bumpDailyTask('correctToday');
      if (activeQuestion.difficulty === 'hard') bumpDailyTask('hardCorrectToday');
      if (activeQuestion.difficulty === 'medium') bumpDailyTask('mediumCorrectToday');
      if (activeQuestion.topic === getWeakestTopicToday()) bumpDailyTask('weakTopicPracticedToday');
    }

    // עדכון מעקב אחוז ההצלחה המצטבר לפי נושא (לצורך זיהוי "נושא חלש" אמיתי)
    setTopicStats(prev => {
      const topicKey = activeQuestion.topic;
      const current = prev[topicKey] || { attempted: 0, correct: 0 };
      return {
        ...prev,
        [topicKey]: {
          attempted: current.attempted + 1,
          correct: current.correct + (isCorrect ? 1 : 0),
        },
      };
    });

    if (isCorrect) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      setWrongStreak(0); 
      setFeedback({ status: 'correct', message: `תשובה נכונה! (${newStreak}/3 הצלחות לעליית רמה).` });
      setDailyTasksProgress(prev => {
        const today = todayStr();
        const base = dailyTasksDate === today ? prev : {};
        const currentMax = base.maxStreakToday || 0;
        return { ...base, maxStreakToday: Math.max(currentMax, newStreak) };
      });
      if (dailyTasksDate !== todayStr()) { setDailyTasksDate(todayStr()); setDailyTasksClaimed(false); }

      let nextDifficulty = currentDifficulty;
      if (newStreak === 3) {
        if (currentDifficulty !== 'hard') window.setTimeout(() => TourAudio.fanfare(), 350); // עלייה לרמה הבאה
        if (currentDifficulty === 'easy') {
          nextDifficulty = 'medium';
          setFeedback({ status: 'correct', message: '🎯 בום! 3 הצלחות רצופות. מוכן לעלות לרמה: בינוני!' });
        } else if (currentDifficulty === 'medium') {
          nextDifficulty = 'hard';
          setFeedback({ status: 'correct', message: '🔥 אלוף! 3 הצלחות רצופות. מוכן לעלות לרמת האתגר: קשה!' });
        }
      }
      setPendingDifficulty(nextDifficulty);
    } else {
      setStreak(0);
      const newWrongStreak = wrongStreak + 1;
      setWrongStreak(newWrongStreak);
      setFeedback({ status: 'wrong', message: 'תשובה לא מדויקת. תעברו על דרך הפתרון המלאה למטה.' });
      if (currentView === 'home') mentorReactToWrong(newWrongStreak);

      let nextDifficulty = currentDifficulty;
      if (newWrongStreak === 2) {
        if (currentDifficulty === 'hard') {
          nextDifficulty = 'medium';
          setFeedback({ status: 'wrong', message: 'לא נורא, המערכת תכוון אתכם חזרה לרמה בינונית כדי לחזק יסודות.' });
        } else if (currentDifficulty === 'medium') {
          nextDifficulty = 'easy';
          setFeedback({ status: 'wrong', message: 'נחזור לרמה קלה כדי לבנות ביטחון מחדש. קטן עליכם!' });
        }
      }
      setPendingDifficulty(nextDifficulty);
    }
  };

  // נבחרה תשובה מתוך כפתורי האפשרויות (שאלת אמריקאית) - מעדכן את userAnswer ובודק מיד
  const handleOptionSelect = (option: string) => {
    if (isAnswerSubmitted) return;
    setUserAnswer(option);
    handleCheckAnswer({ preventDefault: () => {} } as React.FormEvent, option);
  };

  const handleNextQuestion = () => {
    if (currentView === 'exam_active') {
      const nextIdx = examCurrentIndex + 1;
      if (nextIdx >= examPool.length) {
        const finalHistory = [...examHistory]; // ההיסטוריה כבר עודכנה קודם לכן בשלב הגשת התשובה
        const totalAnswered = finalHistory.length;
        const correctCount = finalHistory.filter(h => h.isCorrect).length;
        const percent = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;
        // "המבחן הכי טוב" נספר רק ממבחנים ברמת בינוני ומעלה
        if (examDifficulty !== 'easy') {
          setBestExamScorePercent(prev => Math.max(prev, percent));
        }
        if (totalAnswered > 0) evaluateExamDailyTasks(percent, examDifficulty);
        awardExamChest(percent, totalAnswered, examDifficulty);
        setCurrentView('exam_summary');
      } else {
        setExamCurrentIndex(nextIdx);
        setActiveQuestion(examPool[nextIdx]);
        setUserAnswer('');
        setFeedback({ status: '', message: '' });
        setShowSolution(false);
        setIsAnswerSubmitted(false);
      }
      return;
    }

    if (!activeQuestion) return;
    const wasCorrect = userAnswer.trim() === activeQuestion.correctAnswer.trim();
    const updatedSessionSeen = wasCorrect ? [...sessionSeenIds, activeQuestion.id] : sessionSeenIds;
    if (wasCorrect) {
      setSessionSeenIds(updatedSessionSeen);
      // מוסיפים למונה הקבוע (הנשמר לתמיד) רק אם השאלה לא נספרה כבר, כדי שהמונה לא ינופח
      if (!answeredIds.includes(activeQuestion.id)) {
        const newAnsweredIds = [...answeredIds, activeQuestion.id];
        setAnsweredIds(newAnsweredIds);
        // בונוס: כל 10 תרגילים שנפתרו נכון - 70 מטבעות + הודעת חגיגה על המסך
        if (newAnsweredIds.length % PRACTICE_BONUS_INTERVAL === 0) {
          // תיבה אקראית (ארד / כסף / זהב / יהלום) במקום בונוס קבוע. המטבעות מתווספים מיד, והחלון רק חושף אותם
          const chest = rollPracticeChest(undefined, collectionOwned, collectionDry);
          grantChest(chest);
          setPracticeChest(chest);
          setPracticeChestOpened(false);
          setPracticeChestFromMentor(false);
          setPracticeChestFromQuest(false);
          setPracticeBonusMilestone(newAnsweredIds.length);
          setPracticeBonusCelebrationOpen(true);
        }
      }
      registerPracticeToday();
      trackCorrectRun(true);
      setCorrectThisWeek(prev => prev + 1);

      // תרגול ממוקד טעויות: אם השאלה הזו הייתה ברשימת הטעויות ועכשיו נענתה נכון - מסירים אותה (התלמיד תיקן את עצמו)
      if (wrongQuestionIds.includes(activeQuestion.id)) {
        setWrongQuestionIds(prev => prev.filter(id => id !== activeQuestion.id));
        bumpDailyTask('mistakesFixedToday');
        setMentorQuest(prev => (prev && prev.status === 'active' && prev.date === todayStr()
          ? (prev.fixed + 1 >= prev.target ? { ...prev, fixed: prev.target, status: 'done' } : { ...prev, fixed: prev.fixed + 1 })
          : prev));
      }

      // מד כרטיס-פרס: מתקדם עם כל תשובה נכונה, גלובלית לכל הנושאים. לא מתאפס בטעות.
      if (!cardMeterReady) {
        setCardMeterProgress(prev => {
          const next = prev + 1;
          if (next >= cardMeterThreshold) {
            setCardMeterReady(true);
            return cardMeterThreshold; // נשאר מלא עד שהתלמיד ילחץ ויפתח את הקלף
          }
          return next;
        });
      }
    } else {
      trackCorrectRun(false);
      setWrongThisWeek(prev => prev + 1);
      // תרגול ממוקד טעויות: שומרים את מזהה השאלה כדי שאפשר יהיה לחזור אליה ממסך ההתקדמות
      if (!wrongQuestionIds.includes(activeQuestion.id)) {
        setWrongQuestionIds(prev => [...prev, activeQuestion.id]);
      }
    }
    
    if (pendingDifficulty !== currentDifficulty) {
      setStreak(0);
      setWrongStreak(0);
    } else if (wasCorrect && streak === 3) {
      setStreak(0);
    } else if (!wasCorrect && wrongStreak === 2) {
      setWrongStreak(0);
    }

    setCurrentDifficulty(pendingDifficulty);
    setUserAnswer('');
    setFeedback({ status: '', message: '' });
    setShowSolution(false);
    setIsAnswerSubmitted(false);

    const nextQ = selectRandomQuestion(selectedGrade, selectedTopic, pendingDifficulty, pendingDifficulty !== currentDifficulty ? [] : updatedSessionSeen);
    setActiveQuestion(nextQ);
  };

  // המד התמלא והתלמיד לחץ על הקלף - מגרילים מראש (לפני שנבחר קלף) את הפרס שמתחת לכל אחד מ-3 הקלפים
  const openCardReveal = () => {
    if (!cardMeterReady) return;
    setCardPrizes([pickWeightedPrize(), pickWeightedPrize(), pickWeightedPrize()]);
    setCardPickedIndex(null);
    setCardsFlipped([false, false, false]);
    setCardRevealStage('choosing');
    setCardRevealOpen(true);
    bumpDailyTask('cardsOpenedToday');
  };

  // התלמיד בחר קלף מתוך ה-3: הופכים אותו קודם, מזכים במטבעות, ואז אחרי רגע חושפים גם את שני האחרים
  const handleCardPick = (index: number) => {
    if (cardRevealStage !== 'choosing') return;
    setCardPickedIndex(index);
    setCardRevealStage('revealing');
    setTimeout(() => {
      setCardsFlipped(prev => {
        const next = [...prev];
        next[index] = true;
        return next;
      });
      addCoins(cardPrizes[index]);
      setTimeout(() => {
        setCardsFlipped([true, true, true]);
        setCardRevealStage('done');
        // מכינים את המד לסבב הבא: מתאפס, והסף הבא גבוה ב-5
        setCardMeterThreshold(prev => prev + 5);
        setCardMeterProgress(0);
        setCardMeterReady(false);
      }, 900);
    }, 700);
  };

  // אתחול והרכבת מבחן
  const startExam = () => {
    if (examSelectedTopics.length < 3) {
      alert('יש לבחור לפחות 3 נושאים כדי להתחיל במבחן!');
      return;
    }

    const shuffleArr = <T,>(arr: T[]): T[] => [...arr].sort(() => 0.5 - Math.random());
    const TARGET_COUNT = 10;

    // מחלק כמות יעד בין הנושאים שנבחרו בצורה מאוזנת (לא 9 שאלות מנושא אחד ו-1 מהשני), תוך "צריכה" מהבריכות שהועברו
    const distributeAcrossTopics = (
      pools: Record<string, typeof QUESTIONS_DATA>,
      topics: string[],
      targetCount: number
    ): typeof QUESTIONS_DATA => {
      let remainingTopics = topics.filter(t => pools[t].length > 0);
      const picked: typeof QUESTIONS_DATA = [];
      while (picked.length < targetCount && remainingTopics.length > 0) {
        const needed = targetCount - picked.length;
        const sharePerTopic = Math.ceil(needed / remainingTopics.length);
        for (const t of [...remainingTopics]) {
          if (picked.length >= targetCount) break;
          const pool = pools[t];
          const take = Math.min(sharePerTopic, pool.length, targetCount - picked.length);
          picked.push(...pool.splice(0, take));
          if (pool.length === 0) {
            remainingTopics = remainingTopics.filter(x => x !== t);
          }
        }
      }
      return picked;
    };

    let selectedQuestions: typeof QUESTIONS_DATA = [];

    if (examDifficulty === 'easy') {
      // מבחן קל = שאלות ברמות קל+בינוני, מעורבב יחד (בלי יחס קבוע), מאוזן בין הנושאים
      const topicPools: Record<string, typeof QUESTIONS_DATA> = {};
      examSelectedTopics.forEach(t => {
        topicPools[t] = shuffleArr(QUESTIONS_DATA.filter(q =>
          q.topic === t && q.grade === selectedGrade && (q.difficulty === 'easy' || q.difficulty === 'medium')
        ));
      });
      selectedQuestions = distributeAcrossTopics(topicPools, examSelectedTopics, TARGET_COUNT);
    } else {
      // מבחן קשה = יחס קבוע: 70% שאלות קשות, 30% שאלות בינוניות - כל אחת בנפרד מאוזנת בין הנושאים
      const hardPools: Record<string, typeof QUESTIONS_DATA> = {};
      const mediumPools: Record<string, typeof QUESTIONS_DATA> = {};
      examSelectedTopics.forEach(t => {
        hardPools[t] = shuffleArr(QUESTIONS_DATA.filter(q => q.topic === t && q.grade === selectedGrade && q.difficulty === 'hard'));
        mediumPools[t] = shuffleArr(QUESTIONS_DATA.filter(q => q.topic === t && q.grade === selectedGrade && q.difficulty === 'medium'));
      });

      const hardTarget = Math.round(TARGET_COUNT * 0.7); // 7 מתוך 10
      const mediumTarget = TARGET_COUNT - hardTarget; // 3 מתוך 10

      const pickedHard = distributeAcrossTopics(hardPools, examSelectedTopics, hardTarget);
      const pickedMedium = distributeAcrossTopics(mediumPools, examSelectedTopics, mediumTarget);
      selectedQuestions = [...pickedHard, ...pickedMedium];

      // אם לא הגענו ל-10 (אין מספיק שאלות במאגר ביחס המבוקש), נשלים את החוסר משאריות שתי הרמות יחד
      if (selectedQuestions.length < TARGET_COUNT) {
        const stillNeeded = TARGET_COUNT - selectedQuestions.length;
        const leftoverPools: Record<string, typeof QUESTIONS_DATA> = {};
        examSelectedTopics.forEach(t => {
          leftoverPools[t] = [...hardPools[t], ...mediumPools[t]];
        });
        selectedQuestions.push(...distributeAcrossTopics(leftoverPools, examSelectedTopics, stillNeeded));
      }
    }

    if (selectedQuestions.length === 0) {
      alert('לא נמצאו שאלות במאגר התואמות לרמה ולנושאים שנבחרו. נסה לשנות את ההגדרות.');
      return;
    }

    const shuffled = shuffleArr(selectedQuestions);
    
    setExamPool(shuffled);
    setExamCurrentIndex(0);
    setExamHistory([]);
    setExamCoinsEarned(0);
    setExamTimeLeft(extraExamTimeActive ? EXAM_DURATION_SECONDS + 300 : EXAM_DURATION_SECONDS);
    if (extraExamTimeActive) setExtraExamTimeActive(false); // הכוח נצרך עם תחילת המבחן
    setExamDoubleCoinsActive(doubleCoinsActive); // "נועל" את הכפלת המטבעות למבחן הזה בלבד
    if (doubleCoinsActive) setDoubleCoinsActive(false); // הכוח נצרך עם תחילת המבחן - לא ישפיע על המבחן הבא
    setActiveQuestion(shuffled[0]);
    setUserAnswer('');
    setFeedback({ status: '', message: '' });
    setShowSolution(false);
    setIsAnswerSubmitted(false);
    setCurrentView('exam_active');
  };

  const toggleTopicSelection = (topicName: string) => {
    if (examSelectedTopics.includes(topicName)) {
      setExamSelectedTopics(examSelectedTopics.filter(t => t !== topicName));
    } else {
      setExamSelectedTopics([...examSelectedTopics, topicName]);
    }
  };

  const grades = [...new Set(QUESTIONS_DATA.map(q => q.grade))];
  const topics = [...new Set(QUESTIONS_DATA.filter(q => q.grade === selectedGrade).map(q => q.topic))];

  // ==========================================================
  // מדיניות פרטיות ותנאי שימוש - נגיש תמיד, גם בלי להתחבר
  // ==========================================================
  // ===== צלילי האתר: תיבות, הישגים, ניווט ומבחן =====
  useEffect(() => { if (practiceChestCharging) TourAudio.charge(); }, [practiceChestCharging]);
  useEffect(() => {
    if (!practiceChestOpened || !practiceChest) return;
    const meta = practiceChest.symbol ? COLLECTION_SYMBOLS.find((x) => x.id === practiceChest.symbol) : null;
    if (meta) TourAudio.symbolBurst(meta.rarity === 'legendary'); else TourAudio.chest(practiceChest.tier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceChestOpened]);
  useEffect(() => { if (practiceBonusCelebrationOpen) TourAudio.sparkle(); }, [practiceBonusCelebrationOpen]);
  const basicsChestShowing = chestQueue.length > 0;
  useEffect(() => { if (basicsChestShowing) TourAudio.sparkle(); }, [basicsChestShowing]);
  useEffect(() => {
    if (chestOpened && chestQueue[0]) TourAudio.chest((['bronze', 'silver', 'gold'] as const)[chestQueue[0].tier] ?? 'bronze');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chestOpened]);
  // משימות יומיות: צליל על כל משימה שהושלמה, ופאנפרה כשכולן הושלמו (לא בטעינת הנתונים)
  const sfxTasksRef = useRef<number | null>(null);
  useEffect(() => {
    if (!profileHydrated) { sfxTasksRef.current = null; return; }
    const prev = sfxTasksRef.current;
    sfxTasksRef.current = dailyTasksCompletedCount;
    if (prev !== null && dailyTasksCompletedCount > prev) { if (dailyTasksAllDone) TourAudio.fanfare(); else TourAudio.pling(); }
  }, [dailyTasksCompletedCount, profileHydrated]);
  // רצף: צליל הצתה כשעולה, ופאנפרה באבן דרך
  const sfxStreakRef = useRef<number | null>(null);
  useEffect(() => {
    if (!profileHydrated) { sfxStreakRef.current = null; return; }
    const prev = sfxStreakRef.current;
    sfxStreakRef.current = dayStreak;
    if (prev !== null && dayStreak > prev) { TourAudio.ignite(); if (STREAK_CHEST_MILESTONES.includes(dayStreak)) window.setTimeout(() => TourAudio.fanfare(), 500); }
  }, [dayStreak, profileHydrated]);
  // אוסף: בונוס רמה, והשלמת האוסף
  const sfxMilestoneRef = useRef<number>(milestoneNotices.length);
  useEffect(() => {
    if (milestoneNotices.length > sfxMilestoneRef.current) TourAudio.fanfare();
    sfxMilestoneRef.current = milestoneNotices.length;
  }, [milestoneNotices.length]);
  const collectionPrizeReady = collectionComplete && !collectionPrizeClaimed;
  useEffect(() => { if (collectionPrizeReady) TourAudio.victory(); }, [collectionPrizeReady]);
  // ניווט ומבחן
  const sfxViewRef = useRef<string>(currentView);
  useEffect(() => {
    const prev = sfxViewRef.current;
    sfxViewRef.current = currentView;
    if (prev === currentView) return;
    if (currentView === 'exam_active') { TourAudio.pling(); return; }
    if (prev === 'exam_active' && currentView === 'exam_summary') { TourAudio.pling(); return; }
    if (!tourOpen) TourAudio.whoosh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView]);
  useEffect(() => { if ((sideMenuOpen || dailyTasksPanelOpen) && !tourOpen) TourAudio.whoosh(); }, [sideMenuOpen, dailyTasksPanelOpen]);
  useEffect(() => { if (currentView === 'exam_active' && examTimeLeft > 0 && examTimeLeft <= 10) TourAudio.countdown(examTimeLeft); }, [examTimeLeft]);

  // מוזיקת קרב: מתנגנת בזמן הקרב מול הבוט (שאלות ותור הבוט), ונעצרת בניצחון, בהפסד, בבחירה ובפתיחת התיבה
  const battleMusicOn = botBattleOpen && (botBattleStage === 'playing' || botBattleStage === 'bot_turn');
  useEffect(() => {
    if (!battleMusicOn) return;
    TourAudio.startMusic('battle');
    return () => TourAudio.stopMusic();
  }, [battleMusicOn]);
  useEffect(() => { TourAudio.setMusicLevel(Math.floor((botBattleRound / BOT_BATTLE_LEVELS[botBattleLevel].rounds) * 5)); }, [botBattleRound, botBattleLevel]); // המתח עולה יחסית להתקדמות בקרב

  if (currentView === 'legal') {
    return (
      <div className="min-h-screen bg-[#05070a] text-white font-['Heebo'] p-4 md:p-8" dir="rtl">
        <div className="max-w-2xl mx-auto">
          <header className="text-center mb-8 pt-4">
            <h1 className="text-2xl md:text-3xl font-black mb-2" style={{ color: '#ffffff' }}>
              מדיניות ותנאים
            </h1>
            <button
              onClick={() => setCurrentView(supabaseUser ? 'account' : 'home')}
              className="text-cyan-300 text-xs hover:underline cursor-pointer"
            >
              ← חזרה
            </button>
          </header>

          <div className="flex gap-2 mb-6 bg-white/[0.03] border border-white/10 rounded-2xl p-1.5">
            <button
              onClick={() => setLegalTab('privacy')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                legalTab === 'privacy' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30' : 'text-slate-400'
              }`}
            >
              מדיניות פרטיות
            </button>
            <button
              onClick={() => setLegalTab('terms')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                legalTab === 'terms' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30' : 'text-slate-400'
              }`}
            >
              תנאי שימוש
            </button>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-[1.75rem] p-6 md:p-8 text-sm leading-relaxed text-slate-300 space-y-5">
            {legalTab === 'privacy' ? (
              <>
                <p className="text-slate-500 text-xs">עדכון אחרון: [27.8.26]</p>

                <div>
                  <h3 className="text-white font-bold mb-2">1. כללי</h3>
                  <p>מדיניות פרטיות זו מסבירה אילו נתונים אלפא מתמטיקה ("האתר", "השירות") אוספת, לשם מה, וכיצד הם נשמרים. השימוש באתר מהווה הסכמה למדיניות זו.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">2. מידע שנאסף</h3>
                  <p>בעת ההרשמה: כתובת מייל וסיסמה (מוצפנת, לא נגישה לנו כטקסט גלוי). בעת מילוי פרופיל אישי (מרצון): שם פרטי, שם משפחה, כיתה, בית ספר, ציון אחרון במבחן, דירוג "אהבה למתמטיקה", ונושאים שהתלמיד/ה ציין/ה כחלשים. בעת השימוש: שאלות שנענו, רמת קושי, מטבעות שנצברו, רצף ימי תרגול, תגים שנפתחו, וקוד הזמנה אישי.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">3. למה המידע נאסף</h3>
                  <p>לצורך התאמת רמת השאלות באופן אישי, מעקב התקדמות, תפעול מערכת התגמולים (מטבעות, תגים, רצף), ותקשורת עם התלמיד/ה וההורים בנוגע ללימודים.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">4. קטינים והורים</h3>
                  <p>חלק ניכר ממשתמשי האתר הם קטינים. אנו ממליצים כי הרשמה של קטין/ה תיעשה בידיעת הורה/אפוטרופוס. הורה המעוניין לעיין במידע שנאסף על ילדו/תו, לתקנו או למחקו, מוזמן/ת לפנות אלינו בפרטי הקשר בסוף מסמך זה.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">5. מי נגיש למידע</h3>
                  <p>המידע נשמר אצל ספק תשתית חיצוני (Supabase) המשמש כמעבד נתונים מטעמנו, ונגיש לצוות אלפא מתמטיקה בלבד לצורך תפעול השירות. אנו לא מוכרים או משתפים מידע אישי עם צדדים שלישיים למטרות שיווקיות.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">6. אבטחת מידע</h3>
                  <p>אנו נוקטים אמצעי אבטחה סבירים (הצפנת סיסמאות, הרשאות גישה מבוססות משתמש) בכדי להגן על המידע, אולם איננו יכולים להבטיח הגנה מוחלטת מפני כל פגיעה אפשרית.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">7. זכות עיון ומחיקה</h3>
                  <p>כל משתמש/ת (או הורה, במקרה של קטין/ה) רשאי/ת לפנות אלינו בבקשה לעיין במידע השמור עליו/ה, לתקנו, או לבקש את מחיקתו מהמערכת.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">8. יצירת קשר</h3>
                  <p>לכל שאלה בנוגע לתנאים אלה, ניתן לפנות אלינו: 0509451430</p>
                </div>
              </>
            ) : (
              <>
                <p className="text-slate-500 text-xs">עדכון אחרון: [27.8.26]</p>

                <div>
                  <h3 className="text-white font-bold mb-2">1. הסכמה לתנאים</h3>
                  <p>השימוש באתר אלפא מתמטיקה מהווה הסכמה לתנאי שימוש אלה. אם אינך מסכים/ה לתנאים, אין להשתמש בשירות.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">2. תיאור השירות</h3>
                  <p>אלפא מתמטיקה מספקת פלטפורמת תרגול אדפטיבי במתמטיקה, כולל מבחני תרגול, מעקב התקדמות, ומערכת תגמולים (מטבעות ותגים). השירות מיועד לשימוש אישי ולא מסחרי.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">3. חשבון משתמש</h3>
                  <p>המשתמש/ת אחראי/ת לשמירה על סודיות פרטי ההתחברות שלו/ה, ולכל פעילות המתבצעת תחת חשבונו/ה. יש להירשם עם פרטים נכונים ועדכניים.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">4. שימוש הוגן</h3>
                  <p>אין לעשות שימוש באתר לצורך פגיעה, הטרדה, או ניסיון לפרוץ/לשבש את פעילות המערכת. אנו שומרים לעצמנו את הזכות להשעות או לחסום גישה של משתמש/ת המפר/ה תנאים אלה.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">5. קניין רוחני</h3>
                  <p>כל הזכויות בתוכן האתר, כולל מאגר השאלות, העיצוב והלוגו, שייכות לאלפא מתמטיקה. אין להעתיק, להפיץ או לעשות שימוש מסחרי בתוכן ללא אישור מראש ובכתב.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">6. הגבלת אחריות</h3>
                  <p>השירות ניתן כפי שהוא ("AS IS"). איננו מתחייבים כי השירות יהיה זמין תמיד או נקי משגיאות, ואיננו אחראים לכל נזק ישיר או עקיף הנובע משימוש בשירות.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">7. שינויים בתנאים</h3>
                  <p>אנו רשאים לעדכן תנאים אלה מעת לעת. המשך שימוש בשירות לאחר עדכון מהווה הסכמה לתנאים המעודכנים.</p>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-2">8. יצירת קשר</h3>
                  <p>לכל שאלה בנוגע לתנאים אלה, ניתן לפנות אלינו: 0509451430</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isAdminMode) {
    if (!adminAuthedUserId) {
      return (
        <div className="min-h-screen bg-[#05070a] text-white flex items-center justify-center p-4 font-['Heebo']" dir="rtl">
          <div className="relative z-10 w-full max-w-md p-8 md:p-10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 rounded-[2rem] text-center backdrop-blur-md shadow-[0_0_60px_rgba(0,0,0,0.6)]">
            <h1 className="text-2xl font-black mb-1" style={{ color: '#ffffff' }}>כניסת ניהול</h1>
            <p className="text-slate-400 text-sm mb-8">אזור מוגבל - רק למנהל המערכת</p>
            <form onSubmit={handleAdminLogin} className="space-y-4 text-right">
              <input
                type="email"
                placeholder="אימייל"
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="סיסמה"
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                required
              />
              {adminError && <p className="text-sm text-red-400 font-medium bg-red-500/10 py-2 rounded-lg text-center">{adminError}</p>}
              <button
                type="submit"
                disabled={adminLoading}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer disabled:opacity-50"
              >
                {adminLoading ? 'בודק...' : 'כניסה'}
              </button>
            </form>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#05070a] text-white p-4 md:p-8 font-['Heebo']" dir="rtl">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-black" style={{ color: '#ffffff' }}>ניהול הרשמות</h1>
            <button onClick={handleAdminLogout} className="text-slate-400 text-sm hover:text-white cursor-pointer">התנתקות</button>
          </div>

          <div className="flex gap-2 mb-6 bg-white/5 border border-white/10 rounded-xl p-1">
            <button
              onClick={() => setAdminTab('pending')}
              className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all cursor-pointer ${
                adminTab === 'pending' ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              ממתינים ({pendingProfiles.length})
            </button>
            <button
              onClick={() => setAdminTab('approved')}
              className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all cursor-pointer ${
                adminTab === 'approved' ? 'bg-green-500/80 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              אושרו ({approvedProfiles.length})
            </button>
            <button
              onClick={() => setAdminTab('rejected')}
              className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all cursor-pointer ${
                adminTab === 'rejected' ? 'bg-red-500/80 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              נדחו ({rejectedProfiles.length})
            </button>
          </div>

          {adminTab === 'approved' && (
            approvedProfiles.length === 0 ? (
              <div className="text-center text-slate-500 py-16">אין עדיין תלמידים מאושרים</div>
            ) : (
              <div className="space-y-4">
                {approvedProfiles.map((p) => (
                  <div key={p.id} className="bg-white/5 border border-white/10 rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-white">{p.first_name || '(ללא שם)'} {p.last_name || ''}</p>
                        <p className="text-slate-400 text-sm">כיתה: {p.grade || '-'} · תרגול בפועל: {p.selected_grade || '-'} · 💰 {p.coins ?? 0} מטבעות · 🔥 {p.day_streak ?? 0}</p>
                        {Array.isArray(p.grade_change_log) && p.grade_change_log.length > 0 && (
                          <button
                            onClick={() => setGradeLogOpenId(gradeLogOpenId === p.id ? null : p.id)}
                            className="mt-1.5 flex items-center gap-1 text-amber-300 text-xs font-bold hover:text-amber-200 cursor-pointer"
                          >
                            ⚠️ שינה כיתת תרגול {p.grade_change_log.length} פעמים {gradeLogOpenId === p.id ? '▲' : '▼'}
                          </button>
                        )}
                        {gradeLogOpenId === p.id && Array.isArray(p.grade_change_log) && (
                          <div className="mt-2 space-y-1 bg-black/30 border border-amber-400/20 rounded-xl p-3">
                            {p.grade_change_log.map((entry: { from: string; to: string; at: string }, idx: number) => (
                              <p key={idx} className="text-slate-400 text-xs">
                                {new Date(entry.at).toLocaleString('he-IL')} · {entry.from || '(ריק)'} ← {entry.to}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => { setCertificateStudent(p); setCertificateNote(''); }}
                          className="bg-amber-400/15 border border-amber-400/40 text-amber-300 font-bold px-4 py-2 rounded-xl hover:bg-amber-400/25 cursor-pointer"
                        >
                          📜 תעודה
                        </button>
                        <button
                          onClick={() => {
                            if (messageComposerId === p.id) {
                              setMessageComposerId(null);
                            } else {
                              setMessageComposerId(p.id);
                              setMessageDraft('');
                              setMessageCoinsDraft('');
                            }
                          }}
                          className="bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-bold px-4 py-2 rounded-xl hover:bg-cyan-500/30 cursor-pointer"
                        >
                          🔔 הודעה
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`לבטל את הגישה של ${p.first_name || 'התלמיד/ה'} לאתר? אפשר יהיה להחזיר אותו/ה מהטאב "נדחו" בכל רגע.`)) {
                              handleRejectUser(p.id);
                            }
                          }}
                          disabled={adminActionBusyId === p.id}
                          className="bg-red-500/15 border border-red-400/30 text-red-300 font-bold px-4 py-2 rounded-xl hover:bg-red-500/25 cursor-pointer disabled:opacity-50"
                        >
                          ⛔ ביטול הרשאה
                        </button>
                      </div>
                    </div>

                    {messageComposerId === p.id && (
                      <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                        <textarea
                          value={messageDraft}
                          onChange={(e) => setMessageDraft(e.target.value)}
                          placeholder="כתוב הודעה לתלמיד/ה..."
                          rows={3}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/60 resize-none"
                        />
                        <div className="flex items-center gap-3">
                          <span className="text-slate-400 text-sm shrink-0">🪙 מטבעות בונוס (אופציונלי):</span>
                          <input
                            type="number"
                            value={messageCoinsDraft}
                            onChange={(e) => setMessageCoinsDraft(e.target.value)}
                            placeholder="0"
                            className="w-24 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white text-sm text-center focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                          />
                        </div>
                        <button
                          onClick={() => handleSendMessage(p)}
                          disabled={adminActionBusyId === p.id}
                          className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-2.5 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                        >
                          {adminActionBusyId === p.id ? 'שולח...' : 'שלח הודעה'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          )}

          {adminTab === 'pending' && (
            pendingProfiles.length === 0 ? (
              <div className="text-center text-slate-500 py-16">אין בקשות ממתינות כרגע 🎉</div>
            ) : (
              <div className="space-y-4">
                {pendingProfiles.map((p) => (
                  <div key={p.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-white">{p.first_name || '(ללא שם)'} {p.last_name || ''}</p>
                      <p className="text-slate-400 text-sm">כיתה: {p.grade || '-'} · בית ספר: {p.school || '-'}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => handleApproveUser(p.id)}
                        disabled={adminActionBusyId === p.id}
                        className="bg-green-500/20 border border-green-400/40 text-green-300 font-bold px-4 py-2 rounded-xl hover:bg-green-500/30 cursor-pointer disabled:opacity-50"
                      >
                        אישור
                      </button>
                      <button
                        onClick={() => handleRejectUser(p.id)}
                        disabled={adminActionBusyId === p.id}
                        className="bg-red-500/20 border border-red-400/40 text-red-300 font-bold px-4 py-2 rounded-xl hover:bg-red-500/30 cursor-pointer disabled:opacity-50"
                      >
                        דחייה
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {adminTab === 'rejected' && (
            rejectedProfiles.length === 0 ? (
              <div className="text-center text-slate-500 py-16">אין משתמשים שנדחו</div>
            ) : (
              <div className="space-y-4">
                {rejectedProfiles.map((p) => (
                  <div key={p.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-white">{p.first_name || '(ללא שם)'} {p.last_name || ''}</p>
                      <p className="text-slate-400 text-sm">כיתה: {p.grade || '-'} · בית ספר: {p.school || '-'}</p>
                    </div>
                    <button
                      onClick={() => handleApproveUser(p.id)}
                      disabled={adminActionBusyId === p.id}
                      className="bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-bold px-4 py-2 rounded-xl hover:bg-cyan-500/30 cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      ↺ ביטול דחייה - אישור
                    </button>
                  </div>
                ))}
              </div>
            )
          )}
        </div>

        {/* ======================================================== */}
        {/* תעודה שבועית - מעוצבת ברוח אלפא, מיועדת לצילום מסך ושליחה להורה */}
        {/* ======================================================== */}
        {certificateStudent && (() => {
          const c = certificateStudent;
          const total = (c.correct_this_week || 0) + (c.wrong_this_week || 0);
          const accuracy = total > 0 ? Math.round(((c.correct_this_week || 0) / total) * 100) : null;
          const daysPracticed = c.days_practiced_this_week || 0;
          const weekStart = c.week_start_date ? new Date(c.week_start_date) : new Date();
          const weekStartLabel = weekStart.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
          const todayLabel = new Date().toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
              <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" onClick={() => setCertificateStudent(null)} />
              <div className="relative w-full max-w-md">
                {/* התעודה עצמה - שטח נקי, בלי כפתורי ניהול בפנים, מוכן לצילום מסך */}
                <div className="relative bg-gradient-to-b from-slate-900 to-black border-2 border-amber-400/40 rounded-[1.75rem] p-1 shadow-[0_0_60px_rgba(251,191,36,0.15)]">
                  <div className="border border-white/10 rounded-[1.5rem] p-7 text-center">
                    <p className="text-cyan-300 text-xs tracking-[0.3em] font-bold mb-1">ALPHA MATH</p>
                    <h1 className="text-xl font-black mb-1" style={{ color: '#ffffff' }}>
                      אלפא <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">מתמטיקה</span>
                    </h1>
                    <div className="flex items-center justify-center gap-2 my-3 opacity-60">
                      <span className="h-px w-8 bg-gradient-to-r from-transparent to-slate-400" />
                      <span className="text-amber-300 text-xs">◆</span>
                      <span className="h-px w-8 bg-gradient-to-l from-transparent to-slate-400" />
                    </div>
                    <p className="text-slate-400 text-xs mb-1">תעודת שבוע · {weekStartLabel} - {todayLabel}</p>
                    <h2 className="text-2xl font-black mb-6" style={{ color: '#ffffff' }}>
                      {c.first_name || 'תלמיד/ה'} {c.last_name || ''}
                    </h2>

                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                        <p className="text-2xl font-black text-cyan-300">{total}</p>
                        <p className="text-slate-400 text-[11px] mt-1">שאלות השבוע</p>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                        <p className="text-2xl font-black text-cyan-300">{accuracy !== null ? `${accuracy}%` : '-'}</p>
                        <p className="text-slate-400 text-[11px] mt-1">אחוז הצלחה</p>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                        <p className="text-2xl font-black text-amber-300">{daysPracticed}/7</p>
                        <p className="text-slate-400 text-[11px] mt-1">ימי תרגול</p>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                        <p className="text-2xl font-black text-orange-300">{c.day_streak ?? 0} 🔥</p>
                        <p className="text-slate-400 text-[11px] mt-1">רצף ימים נוכחי</p>
                      </div>
                    </div>

                    {/* פסקה אישית - נערכת כאן ישירות, ומופיעה בתעודה בדיוק כמו שאר הטקסט */}
                    <div className="mb-5 pb-5 border-b border-white/10">
                      <textarea
                        value={certificateNote}
                        onChange={(e) => setCertificateNote(e.target.value)}
                        placeholder="הוסף/י כאן מילה אישית לתלמיד/ה (אופציונלי)..."
                        rows={2}
                        className="w-full bg-transparent text-slate-200 text-sm text-center leading-relaxed placeholder:text-slate-600 focus:outline-none resize-none italic"
                      />
                    </div>

                    <p className="text-slate-500 text-[11px]">בהצלחה בהמשך הדרך! · אלפא · בית הספר למתמטיקה בגדרה</p>
                  </div>
                </div>

                <button
                  onClick={() => setCertificateStudent(null)}
                  className="w-full mt-4 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl transition-all cursor-pointer"
                >
                  סגירה
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#05070a] text-white flex items-center justify-center p-4 font-['Heebo'] relative overflow-hidden" dir="rtl">

        {/* סמלי רקע דהויים - נותנים תחושת "בית ספר למתמטיקה" יוקרתי */}
        <div className="pointer-events-none select-none absolute inset-0 text-slate-700/20 font-serif italic overflow-hidden">
          <span className="absolute top-[8%] left-[8%] text-7xl">π</span>
          <span className="absolute top-[15%] right-[10%] text-6xl">Σ</span>
          <span className="absolute bottom-[12%] left-[12%] text-6xl">α</span>
          <span className="absolute bottom-[20%] right-[14%] text-7xl">∞</span>
          <span className="absolute top-[45%] left-[4%] text-5xl">√</span>
          <span className="absolute top-[42%] right-[5%] text-5xl">∆</span>
        </div>

        {/* זוהר עדין מאחורי הכרטיס */}
        <div className="pointer-events-none absolute w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[100px]" />

        <div className="relative z-10 w-full max-w-md p-8 md:p-10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 rounded-[2rem] text-center backdrop-blur-md shadow-[0_0_60px_rgba(0,0,0,0.6)]">

          <div className="flex justify-center mb-6">
           
          </div>

          <h1 className="text-3xl md:text-4xl font-black mb-1 tracking-tight" style={{ color: '#ffffff' }}>
            אלפא <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">מתמטיקה</span>
          </h1>

          <div className="flex items-center justify-center gap-3 my-4 opacity-60">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-slate-400" />
            <span className="text-cyan-300 text-xs">◆</span>
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-slate-400" />
          </div>

          <p className="text-slate-400 text-sm mb-8 font-light">הקלד/י את הקוד שקיבלת מהמורה הפרטי כדי להיכנס למערכת</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              placeholder="••••••••"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-center text-lg text-white tracking-widest focus:outline-none focus:ring-2 focus:ring-cyan-400/60 focus:border-cyan-400/60 transition-all"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
            />
            {loginError && <p className="text-sm text-red-400 font-medium bg-red-500/10 py-2 rounded-lg">{loginError}</p>}
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-slate-300 via-slate-100 to-slate-300 text-slate-900 font-black py-4 rounded-xl transition-all cursor-pointer hover:brightness-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)]"
            >
              כניסה למערכת
            </button>
          </form>

          <p className="text-slate-600 text-[11px] mt-8 tracking-wide">אלפא · בית הספר למתמטיקה בגדרה</p>
          <button
            onClick={() => setCurrentView('legal')}
            className="text-slate-600 text-[11px] mt-2 hover:text-slate-400 hover:underline cursor-pointer block mx-auto"
          >
            מדיניות פרטיות ותנאי שימוש
          </button>
        </div>
      </div>
    );
  }

  // ==========================================================
  // מסך שני: לאחר קוד הגישה, כל תלמיד נכנס/נרשם עם החשבון האישי שלו
  // ==========================================================
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#05070a] flex items-center justify-center">
        <div className="text-slate-400 text-sm">טוען...</div>
      </div>
    );
  }

  if (!supabaseUser && !showAuthForm) {
    return (
      <div className="min-h-screen bg-[#05070a] text-white font-['Heebo'] relative overflow-hidden flex items-center justify-center p-5" dir="rtl">
        <div className="pointer-events-none absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-slate-400/10 blur-[120px]" />

        <div className="relative z-10 w-full max-w-md">
          {/* לוגו וכותרת */}
          <div className="text-center mb-6">
            <h1 className="text-3xl md:text-4xl font-black mb-3 tracking-tight" style={{ color: '#ffffff' }}>
              אלפא <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">מתמטיקה</span>
            </h1>
            <p className="text-slate-400 text-sm font-light leading-relaxed">
              תרגול מתמטיקה מותאם אישית - שאלות לפי הרמה שלך, מעקב התקדמות ותגמולים לדרך
            </p>
          </div>

         
          {/* כפתורי המשך */}
          <div className="space-y-3">
            <button
              onClick={() => { setAuthMode('signin'); setShowAuthForm(true); }}
              className="w-full bg-gradient-to-r from-slate-300 via-slate-100 to-slate-300 text-slate-900 font-black py-4 rounded-xl transition-all cursor-pointer hover:brightness-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)]"
            >
              יש לי כבר חשבון - התחברות
            </button>
            <button
              onClick={() => { setAuthMode('signup'); setShowAuthForm(true); }}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-4 rounded-xl transition-all cursor-pointer"
            >
              תלמיד/ה חדש/ה - הרשמה
            </button>
          </div>

          <p className="text-slate-600 text-[11px] text-center mt-8 tracking-wide">אלפא · בית הספר למתמטיקה בגדרה</p>
          <button
            onClick={() => setCurrentView('legal')}
            className="text-slate-600 text-[11px] mt-2 hover:text-slate-400 hover:underline cursor-pointer block mx-auto"
          >
            <a href="https://youtu.be/e3xngU-TsMc" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-800 font-medium underline block my-4">
  להסבר על האתר 🎬
</a>
            מדיניות פרטיות ותנאי שימוש
          </button>
        </div>
      </div>
    );
  }

  if (!supabaseUser) {
    return (
      <div className="min-h-screen bg-[#05070a] text-white flex items-center justify-center p-4 font-['Heebo'] relative overflow-hidden" dir="rtl">
        <div className="pointer-events-none absolute w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[100px]" />
        <div className="relative z-10 w-full max-w-md p-8 md:p-10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 rounded-[2rem] text-center backdrop-blur-md shadow-[0_0_60px_rgba(0,0,0,0.6)]">

          <button
            onClick={() => setShowAuthForm(false)}
            className="text-slate-500 text-xs mb-4 hover:text-slate-300 transition-colors cursor-pointer flex items-center gap-1"
          >
            → חזרה
          </button>

          <div className="flex justify-center mb-6">
           
          </div>

          <h1 className="text-2xl font-black mb-1" style={{ color: '#ffffff' }}>
            {authMode === 'signup' ? 'יצירת חשבון אישי' : 'התחברות'}
          </h1>
          <p className="text-slate-400 text-sm mb-6 font-light">
            {authMode === 'signup' ? 'הפרטים, המטבעות והרצף שלך יישמרו כאן' : 'ברוך/ה השב/ה!'}
          </p>

          {authConfirmationSent ? (
            <div className="space-y-4">
              <div className="text-4xl">📬</div>
              <p className="text-slate-200 text-sm leading-relaxed">
                שלחנו מייל אישור ל-<span className="text-cyan-300 font-bold">{authEmail}</span>.
                <br />יש ללחוץ על הקישור במייל, ואז לחזור לכאן ולהתחבר.
              </p>
              <button
                onClick={() => { setAuthConfirmationSent(false); setAuthMode('signin'); }}
                className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-bold py-3 rounded-xl transition-all cursor-pointer text-sm"
              >
                אישרתי - להתחברות
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {authMode === 'signup' && (
                  <input
                    type="text"
                    placeholder="שם מלא (שם פרטי + שם משפחה)"
                    value={signupFullName}
                    onChange={(e) => setSignupFullName(e.target.value)}
                    required
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/60 text-center"
                  />
                )}
                <input
                  type="email"
                  placeholder="מייל"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/60 text-center"
                />
                <input
                  type="password"
                  placeholder="סיסמה (לפחות 6 תווים)"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/60 text-center"
                />
                {authError && <p className="text-sm text-red-400 font-medium bg-red-500/10 py-2 rounded-lg">{authError}</p>}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3.5 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                >
                  {authLoading ? 'רגע...' : authMode === 'signup' ? 'הרשמה' : 'כניסה'}
                </button>
              </form>

              <button
                onClick={() => { setAuthMode(authMode === 'signup' ? 'signin' : 'signup'); setAuthError(''); }}
                className="text-cyan-300 text-xs mt-5 hover:underline cursor-pointer"
              >
                {authMode === 'signup' ? 'כבר יש לי חשבון - להתחברות' : 'תלמיד/ה חדש/ה? להרשמה'}
              </button>

              <button
                onClick={() => setCurrentView('legal')}
                className="text-slate-600 text-[11px] mt-4 hover:text-slate-400 hover:underline cursor-pointer block mx-auto"
              >
                מדיניות פרטיות ותנאי שימוש
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ==========================================================
  // תלמיד מחובר אבל עדיין לא אושר (או נדחה) - חוסמים כניסה לתרגול עד אישור ידני
  // ==========================================================
  if (profileHydrated && approvalStatus !== 'approved') {
    return (
      <div className="min-h-screen bg-[#05070a] text-white flex items-center justify-center p-4 font-['Heebo']" dir="rtl">
        <div className="relative z-10 w-full max-w-md p-8 md:p-10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 rounded-[2rem] text-center backdrop-blur-md shadow-[0_0_60px_rgba(0,0,0,0.6)]">
          <div className="text-5xl mb-4">{approvalStatus === 'rejected' ? '⛔' : '⏳'}</div>
          <h1 className="text-2xl font-black mb-2" style={{ color: '#ffffff' }}>
            {approvalStatus === 'rejected' ? 'הבקשה נדחתה' : 'החשבון ממתין לאישור'}
          </h1>
          <p className="text-slate-400 text-sm mb-8">
            {approvalStatus === 'rejected'
              ? 'הגישה לחשבון הזה לא אושרה. אם זו טעות, פנה/י למורה הפרטי.'
              : 'ההרשמה שלך התקבלה בהצלחה! ברגע שהמורה הפרטי יאשר את החשבון, תוכל/י להתחיל לתרגל.'}
          </p>
          <button
            onClick={async () => { await supabase.auth.signOut(); }}
            className="text-slate-500 text-sm hover:text-white cursor-pointer underline"
          >
            התנתקות
          </button>
        </div>
      </div>
    );
  }

  const showTopBottomChrome = currentView !== 'exam_active';

  return (
    <div className="min-h-screen bg-[#05070a] text-white font-['Heebo'] relative overflow-hidden" dir="rtl">
      <style>{`
        @keyframes flameFlicker {
          0%, 100% { transform: scale(1, 1) rotate(0deg); }
          20% { transform: scale(1.1, 0.92) rotate(-4deg); }
          40% { transform: scale(0.94, 1.08) rotate(3deg); }
          60% { transform: scale(1.06, 0.95) rotate(-2deg); }
          80% { transform: scale(0.97, 1.05) rotate(3deg); }
        }
        .flame-flicker {
          display: inline-block;
          transform-origin: center bottom;
          animation: flameFlicker 1.1s ease-in-out infinite;
        }
        @keyframes goldPulse {
          0%, 100% { box-shadow: 0 0 25px rgba(251,191,36,0.5), 0 0 55px rgba(251,191,36,0.25); }
          50% { box-shadow: 0 0 40px rgba(251,191,36,0.85), 0 0 80px rgba(251,191,36,0.4); }
        }
        .gold-pulse {
          animation: goldPulse 1.4s ease-in-out infinite;
        }
        @keyframes sparkleFloat {
          0% { transform: translateY(0) scale(0.6); opacity: 0; }
          15% { opacity: 1; }
          100% { transform: translateY(-90px) scale(1.1); opacity: 0; }
        }
        .sparkle-float {
          position: absolute;
          animation: sparkleFloat 1.8s ease-out infinite;
          pointer-events: none;
        }
        @keyframes boxShake {
          0%, 100% { transform: rotate(0deg) scale(1); }
          10% { transform: rotate(-8deg) scale(1.02); }
          20% { transform: rotate(8deg) scale(1.02); }
          30% { transform: rotate(-8deg) scale(1.04); }
          40% { transform: rotate(8deg) scale(1.04); }
          50% { transform: rotate(-6deg) scale(1.06); }
          60% { transform: rotate(6deg) scale(1.06); }
          70% { transform: rotate(-4deg) scale(1.04); }
          80% { transform: rotate(4deg) scale(1.02); }
          90% { transform: rotate(-2deg) scale(1.01); }
        }
        .box-shake {
          display: inline-block;
          animation: boxShake 1.4s ease-in-out infinite;
        }
        @keyframes boxPop {
          0% { transform: scale(1) rotate(0deg); }
          35% { transform: scale(1.45) rotate(-10deg); }
          65% { transform: scale(0.9) rotate(6deg); }
          100% { transform: scale(1.15) rotate(0deg); }
        }
        .box-pop {
          display: inline-block;
          animation: boxPop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        @keyframes rewardPopIn {
          0% { transform: scale(0) translateY(20px); opacity: 0; }
          60% { transform: scale(1.15) translateY(-4px); opacity: 1; }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
        .reward-pop-in {
          animation: rewardPopIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
      `}</style>

      {/* ======================================================== */}
      {/* הילה עדינה לבנה/תכלת - הפינה הימנית העליונה (איפה שהלוגו) נשארת חשוכה לגמרי */}
      {/* ======================================================== */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] rounded-full bg-cyan-400/15 blur-[130px]" />
        <div className="absolute -bottom-40 left-1/4 w-[420px] h-[420px] rounded-full bg-white/10 blur-[120px]" />
        {/* קרן אור יוקרתית שעוברת לאט על המסך מדי פעם - רק במסך הבית */}
        {currentView === 'home' && (
          <div className="lux-sweep-wrap" aria-hidden="true">
            <style>{`
              .lux-sweep-wrap { position: absolute; inset: 0; overflow: hidden; }
              .lux-sweep, .lux-sweep-thin { position: absolute; top: -25%; bottom: -25%; left: 0; pointer-events: none; mix-blend-mode: screen; opacity: 0; will-change: transform, opacity; }
              .lux-sweep { width: 34vw; min-width: 240px; filter: blur(18px);
                background: linear-gradient(100deg, transparent 0%, rgba(125,211,252,0) 18%, rgba(125,211,252,0.13) 40%, rgba(255,255,255,0.20) 50%, rgba(125,211,252,0.13) 60%, rgba(125,211,252,0) 82%, transparent 100%);
                animation: luxSweep 12s cubic-bezier(0.45, 0.05, 0.25, 1) 2s infinite; }
              .lux-sweep-thin { width: 5vw; min-width: 36px; filter: blur(5px);
                background: linear-gradient(100deg, transparent 0%, rgba(255,255,255,0.20) 50%, transparent 100%);
                animation: luxSweepThin 12s cubic-bezier(0.45, 0.05, 0.25, 1) 2.35s infinite; }
              @keyframes luxSweep {
                0% { transform: translateX(135vw) skewX(-18deg); opacity: 0; }
                6% { opacity: 1; }
                30% { opacity: 1; }
                38%, 100% { transform: translateX(-55vw) skewX(-18deg); opacity: 0; }
              }
              @keyframes luxSweepThin {
                0% { transform: translateX(135vw) skewX(-18deg); opacity: 0; }
                6% { opacity: 1; }
                30% { opacity: 1; }
                38%, 100% { transform: translateX(-55vw) skewX(-18deg); opacity: 0; }
              }
              @media (prefers-reduced-motion: reduce) { .lux-sweep, .lux-sweep-thin { animation: none; opacity: 0; } }
            `}</style>
            <div className="lux-sweep" />
            <div className="lux-sweep-thin" />
          </div>
        )}
      </div>

      {combo >= 2 && ((currentView === 'home' && !!activeQuestion) || currentView === 'exam_active') && (
        <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 z-[60]" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 10px)' }} data-no-sound>
          <style>{`@keyframes comboPop{0%{transform:scale(.4);opacity:0}55%{transform:scale(1.25);opacity:1}100%{transform:scale(1)}}@keyframes comboGlow{0%,100%{box-shadow:0 0 14px var(--cg)}50%{box-shadow:0 0 30px var(--cg)}}@media (prefers-reduced-motion: reduce){.combo-pop{animation:none!important}}`}</style>
          <div
            key={combo}
            className="combo-pop flex items-center gap-2 px-4 py-1.5 rounded-full font-black text-white border"
            style={{
              ['--cg' as any]: combo >= 10 ? 'rgba(250,204,21,.9)' : combo >= 5 ? 'rgba(34,211,238,.85)' : 'rgba(251,146,60,.85)',
              background: combo >= 10 ? 'linear-gradient(90deg,#a16207,#eab308)' : combo >= 5 ? 'linear-gradient(90deg,#0e7490,#06b6d4)' : 'linear-gradient(90deg,#c2410c,#f97316)',
              borderColor: 'rgba(255,255,255,.35)',
              animation: 'comboPop .45s ease-out, comboGlow 1.6s ease-in-out infinite',
            }}
          >
            <span className="text-lg">{combo >= 10 ? '👑' : combo >= 5 ? '⚡' : '🔥'}</span>
            <span className="text-sm">{combo} ברצף</span>
          </div>
        </div>
      )}

      <div
        className="max-w-[1600px] mx-auto relative z-10 p-4 md:p-8"
        style={{ paddingBottom: showTopBottomChrome ? navHeight + 24 : undefined }}
      >

        {/* ======================================================== */}
        {/* פס עליון קבוע: לוגו + כפתור חשבון */}
        {/* ======================================================== */}
        {showTopBottomChrome && (
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSideMenuOpen(true)}
                data-tour="logo-btn"
                className="cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95"
                title="תפריט כוחות מיוחדים"
              >
                <img src="/alpha.jpeg" alt="לוגו אלפא" className="w-13 h-13 object-contain" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              {pendingMessage && (
                <button
                  onClick={() => setMessageModalOpen(true)}
                  className="relative w-11 h-11 rounded-full bg-gradient-to-br from-amber-400/20 to-orange-500/20 border border-amber-400/40 flex items-center justify-center text-lg cursor-pointer hover:scale-105 active:scale-95 transition-all animate-pulse"
                  title="יש לך הודעה חדשה!"
                >
                  🔔
                  <span className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-[#05070a]" />
                </button>
              )}
              {dailyChestReady && (
                <button
                  onClick={openDailyChest}
                  className="relative w-11 h-11 rounded-full bg-gradient-to-br from-amber-400/25 to-orange-500/25 border border-amber-300/60 flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all"
                  style={{ boxShadow: '0 0 16px rgba(251,191,36,0.45)' }}
                  title="תיבה יומית: מחכה לך!"
                  aria-label="תיבה יומית"
                >
                  <span className="animate-pulse"><TreasureChest tier="gold" state="closed" size={32} /></span>
                  <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-red-500 border-2 border-[#05070a] text-[9px] font-black text-white flex items-center justify-center">1</span>
                </button>
              )}
              <div data-tour="topbar-pill" className="flex items-center gap-2 bg-slate-500/10 border border-slate-400/25 px-3 py-1.5 rounded-full">
                <div className="flex items-center gap-1.5">
                  <span className="text-base flame-flicker">🔥</span>
                  <span className="text-orange-300 font-black text-sm">{dayStreak}</span>
                </div>
                <span className="w-px h-3.5 bg-slate-400/30" />
                <div className="flex items-center gap-1.5">
                  <span className="text-base"><MoneyBag /></span>
                  <span className="text-slate-200 font-black text-sm"><CountUp value={coins} animate={profileHydrated} sound /></span>
                </div>
              </div>
              <button
                onClick={() => { setDailyTasksBoxStage('idle'); setDailyTasksPanelOpen(true); }}
                data-tour="tasks-btn"
                className={`relative w-11 h-11 rounded-full border flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
                  dailyTasksAllDone
                    ? 'bg-gradient-to-br from-amber-300 to-orange-500 border-amber-200 text-amber-950'
                    : 'bg-gradient-to-br from-slate-700 to-slate-900 border-white/10 text-slate-200 hover:border-amber-400/60'
                }`}
                title="משימות יומיות"
              >
                <span className="text-lg">🏆</span>
                {!dailyTasksAllDone && dailyTasksCompletedCount > 0 && (
                  <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black flex items-center justify-center border-2 border-[#05070a]">
                    {dailyTasksCompletedCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* תפריט צד: כוחות מיוחדים */}
        {/* ======================================================== */}
        {sideMenuOpen && (
          <div className="fixed inset-0 z-50 flex justify-start" dir="rtl">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSideMenuOpen(false)} />
            <div className="relative w-full max-w-xs bg-gradient-to-b from-slate-900 to-black border-l border-white/10 h-full p-6 overflow-y-auto animate-fadeIn">
              <div className="flex items-center justify-between mb-8">
                <h2 className="font-black text-lg" style={{ color: '#ffffff' }}>כוחות מיוחדים</h2>
                <button onClick={() => setSideMenuOpen(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer">✕</button>
              </div>

              <div data-tour="powers">
              {/* שחזור רצף - חודשי */}
              <div className="mb-8">
                <div className="text-xs uppercase text-orange-300 font-bold mb-1">שחזור רצף</div>
                <p className="text-slate-500 text-[11px] mb-3">מתאפס כל חודש · {streakRestoreTokens} מתוך 3 זמינים</p>
                <div className="flex justify-center gap-4">
                  {[0, 1, 2].map((i) => {
                    const available = i < streakRestoreTokens;
                    return (
                      <button
                        key={i}
                        disabled={!available || lostStreakValue <= 0}
                        onClick={useStreakRestoreToken}
                        title={lostStreakValue > 0 ? `שחזר רצף של ${lostStreakValue} ימים` : 'אין רצף שבור לשחזור כרגע'}
                        className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl border-2 transition-all ${
                          available && lostStreakValue > 0
                            ? 'bg-gradient-to-b from-orange-400/30 to-orange-600/10 border-orange-400/50 hover:scale-110 cursor-pointer shadow-[0_0_15px_rgba(251,146,60,0.25)]'
                            : 'bg-black/30 border-white/10 opacity-30 cursor-not-allowed'
                        }`}
                      >
                        🔥
                      </button>
                    );
                  })}
                </div>
                {lostStreakValue > 0 && streakRestoreTokens > 0 && (
                  <p className="text-orange-300 text-[11px] text-center mt-2">יש לך רצף שבור של {lostStreakValue} ימים - אפשר לשחזר!</p>
                )}
              </div>

              {/* כוחות זמינים - שבועי */}
              <div>
                <div className="text-xs uppercase text-cyan-400 font-bold mb-1">כוחות זמינים</div>
                <p className="text-slate-500 text-[11px] mb-3">כל כוח זמין פעם אחת בשבוע</p>
                <div className="flex justify-center gap-5">
                  <button
                    disabled={extraTimeUsedThisWeek}
                    onClick={useExtraExamTimePower}
                    title="עוד 5 דקות במבחן הבא"
                    className={`w-20 h-20 rounded-full flex flex-col items-center justify-center gap-1 border-2 transition-all ${
                      extraTimeUsedThisWeek
                        ? 'bg-black/30 border-white/10 opacity-30 cursor-not-allowed'
                        : `border-cyan-400/50 hover:scale-110 cursor-pointer shadow-[0_0_15px_rgba(34,211,238,0.25)] ${extraExamTimeActive ? 'bg-gradient-to-b from-cyan-400/40 to-cyan-600/20' : 'bg-gradient-to-b from-cyan-400/20 to-cyan-600/5'}`
                    }`}
                  >
                    <span className="text-xl">⏱️</span>
                    <span className="text-[10px] text-white font-bold leading-tight">+5 דק'<br/>למבחן</span>
                  </button>
                  <button
                    disabled={doubleCoinsUsedThisWeek}
                    onClick={useDoubleCoinsPower}
                    title="הכפלת מטבעות במבחן הבא"
                    className={`w-20 h-20 rounded-full flex flex-col items-center justify-center gap-1 border-2 transition-all ${
                      doubleCoinsUsedThisWeek
                        ? 'bg-black/30 border-white/10 opacity-30 cursor-not-allowed'
                        : `border-amber-400/50 hover:scale-110 cursor-pointer shadow-[0_0_15px_rgba(251,191,36,0.25)] ${doubleCoinsActive ? 'bg-gradient-to-b from-amber-400/40 to-amber-600/20' : 'bg-gradient-to-b from-amber-400/20 to-amber-600/5'}`
                    }`}
                  >
                    <span className="text-xl"><MoneyBag /></span>
                    <span className="text-[10px] text-white font-bold leading-tight">הכפלת<br/>מטבעות</span>
                  </button>
                </div>
                {(extraExamTimeActive || doubleCoinsActive) && (
                  <p className="text-cyan-300 text-[11px] text-center mt-3">
                    {extraExamTimeActive && doubleCoinsActive ? 'שני הכוחות מופעלים במבחן הבא! 🎉' : extraExamTimeActive ? 'זמן נוסף מופעל במבחן הבא!' : 'הכפלת מטבעות מופעלת במבחן הבא!'}
                  </p>
                )}
              </div>
              </div>

              {/* ============================================ */}
              {/* טבלת המובילים - תחרות 10 ימים */}
              {/* ============================================ */}
              <div data-tour="leaderboard" className="mt-10 pt-6 border-t border-white/10">
                <div className="text-xs uppercase text-amber-300 font-bold mb-3 text-center">🏆 טבלת המובילים</div>

                {seasonStart && (
                  <div className="bg-gradient-to-b from-amber-500/15 to-transparent border border-amber-400/25 rounded-2xl p-4 mb-4 text-center">
                    <div className="text-slate-400 text-[10px] font-bold mb-2">הזמן שנותר לתחרות</div>
                    <div className="flex items-center justify-center gap-1.5 mb-2" dir="ltr">
                      {[
                        { v: timeLeftDays, l: 'ימים' },
                        { v: timeLeftHours, l: 'שעות' },
                        { v: timeLeftMinutes, l: 'דק׳' },
                        { v: timeLeftSeconds, l: 'שנ׳' },
                      ].map((u, i) => (
                        <div key={i} className="bg-black/40 border border-amber-400/20 rounded-lg px-2 py-1.5 min-w-[44px]">
                          <div className="text-white font-black text-lg leading-none">{String(u.v).padStart(2, '0')}</div>
                          <div className="text-amber-300/70 text-[8px] mt-0.5">{u.l}</div>
                        </div>
                      ))}
                    </div>
                    <p className="text-amber-200 text-[11px] font-bold">🥇 המקום הראשון בסיום מקבל {prizeCoins} מטבעות!</p>
                  </div>
                )}

                {leaderboardLoading && !leaderboardLoaded ? (
                  <p className="text-slate-500 text-xs text-center py-4">טוען טבלה...</p>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                    {leaderboardEntries.map((entry, i) => {
                      const isMe = !entry.isBot && profile.firstName && `${profile.firstName} ${profile.lastName}`.trim() === entry.name;
                      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null;
                      return (
                        <div
                          key={i}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                            isMe ? 'bg-cyan-500/10 border-cyan-400/40' : 'bg-white/[0.03] border-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-slate-500 text-xs font-bold w-5 text-center flex-shrink-0">{medal || i + 1}</span>
                            <span className={`text-sm font-bold truncate ${isMe ? 'text-cyan-300' : 'text-slate-200'}`}>{entry.name}{isMe ? ' (את/ה)' : ''}</span>
                          </div>
                          <span className="text-amber-300 font-black text-sm flex-shrink-0"><MoneyBag /> {entry.coins}</span>
                        </div>
                      );
                    })}
                    {leaderboardEntries.length === 0 && (
                      <p className="text-slate-500 text-xs text-center py-4">עדיין אין נתונים להצגה</p>
                    )}
                  </div>
                )}
              </div>

              {/* ============================================ */}
              {/* רכישת מתנה - כלי ניהול מוסתר */}
              {/* ============================================ */}
              <div className="mt-10 pt-6 border-t border-white/10">
                {!giftPanelOpen ? (
                  <button
                    onClick={() => setGiftPanelOpen(true)}
                    className="w-full bg-gradient-to-r from-slate-200 via-white to-slate-200 text-slate-900 font-black text-sm py-3 rounded-xl transition-all cursor-pointer hover:brightness-95 shadow-[0_4px_15px_rgba(255,255,255,0.15)] flex items-center justify-center gap-2"
                  >
                    🎁 אני רוצה לרכוש מתנה
                  </button>
                ) : (
                  <div className="bg-black/40 border border-white/10 rounded-2xl p-4">
                    {!giftUnlocked ? (
                      <form onSubmit={submitGiftCode} className="space-y-3">
                        <label className="block text-xs text-slate-400 text-center">יש להזין קוד לצורך המשך</label>
                        <input
                          type="password"
                          value={giftCodeInput}
                          onChange={(e) => setGiftCodeInput(e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-white text-center focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                          placeholder="קוד"
                        />
                        {giftCodeError && <p className="text-red-400 text-xs text-center">{giftCodeError}</p>}
                        <div className="flex gap-2">
                          <button type="submit" className="flex-1 bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-bold text-sm py-2 rounded-xl cursor-pointer">אישור</button>
                          <button type="button" onClick={closeGiftPanel} className="px-4 bg-white/5 border border-white/10 text-slate-300 text-sm py-2 rounded-xl cursor-pointer">ביטול</button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-3">
                        <label className="block text-xs text-slate-400 text-center">כמות מטבעות (כמה עלה הפרס)</label>
                        <input
                          type="number"
                          value={giftCoinAmount}
                          onChange={(e) => setGiftCoinAmount(e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-white text-center focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                          placeholder="לדוגמה: 500"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => adjustCoinsForGift(-1)}
                            className="flex-1 bg-red-500/15 border border-red-400/30 text-red-300 font-bold text-sm py-2.5 rounded-xl cursor-pointer"
                          >
                            ➖ הפחת (נוצל פרס)
                          </button>
                          <button
                            onClick={() => adjustCoinsForGift(1)}
                            className="flex-1 bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold text-sm py-2.5 rounded-xl cursor-pointer"
                          >
                            ➕ הוסף
                          </button>
                        </div>
                        <button onClick={closeGiftPanel} className="w-full text-slate-500 text-xs hover:underline cursor-pointer pt-1">סגור</button>

                        {/* בקרת גובה הפרס בטבלת המובילים - זמינה כאן, אחרי הזנת אותו קוד אדמין */}
                        <div className="pt-4 mt-4 border-t border-white/10 space-y-2">
                          <label className="block text-xs text-amber-300 font-bold text-center">🏆 גובה הפרס למקום הראשון בטבלת המובילים</label>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              value={prizeAdminInput}
                              onChange={(e) => setPrizeAdminInput(e.target.value)}
                              className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-2 text-white text-center focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                              placeholder="1500"
                            />
                            <button
                              onClick={updatePrizeCoins}
                              className="px-4 bg-amber-500/15 border border-amber-400/30 text-amber-300 font-bold text-sm py-2 rounded-xl cursor-pointer"
                            >
                              עדכן
                            </button>
                          </div>
                          <p className="text-slate-500 text-[10px] text-center">כרגע: {prizeCoins} מטבעות</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* משימות יומיות - 3 מתוך מאגר 25, מתחלפות כל יום, השלמת כולן = תיבת פרס */}
        {/* ======================================================== */}
        {dailyTasksPanelOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setDailyTasksPanelOpen(false)} />
            <div data-tour="tasks-panel" className="relative w-full max-w-sm bg-gradient-to-b from-slate-900 to-black border border-amber-400/20 rounded-[2rem] p-6 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-black text-lg flex items-center gap-2" style={{ color: '#ffffff' }}>🏆 משימות יומיות</h2>
                <button onClick={() => setDailyTasksPanelOpen(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer">✕</button>
              </div>
              <p className="text-slate-500 text-[11px] mb-6">3 משימות חדשות כל יום · השלימו את כולן וזכו בתיבת פרס</p>

              {dailyTasksBoxStage !== 'idle' ? (
                <div className="py-8 text-center">
                  {dailyTasksBoxStage === 'ready' ? (
                    <button
                      type="button"
                      onClick={handleOpenDailyTasksBox}
                      className="cursor-pointer group"
                    >
                      <div className="mb-5 flex justify-center transition-transform group-hover:scale-110 group-active:scale-95"><TreasureChest tier="gold" state="closed" size={170} /></div>
                      <p className="text-amber-300 font-bold">כל הכבוד! לחצ/י על התיבה כדי לפתוח אותה</p>
                    </button>
                  ) : dailyTasksBoxStage === 'shaking' ? (
                    <>
                      <div className="mb-5 flex justify-center"><TreasureChest tier="gold" state="shaking" size={170} /></div>
                      <p className="text-slate-300 font-bold">התיבה שלך מוכנה...</p>
                    </>
                  ) : (
                    <>
                      <div className="mb-3 flex justify-center"><TreasureChest tier="gold" state="open" size={190} /></div>
                      <div className="reward-pop-in">
                        <p className="text-slate-300 font-bold text-sm mb-1">התיבה נפתחה!</p>
                        <p className="text-4xl font-black text-amber-300"><CoinIcon size={34} /> {dailyTasksBoxReward}</p>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-3 mb-5">
                    {dailyTasksToday.map((task, i) => {
                      const done = task.check(dailyTasksProgressToday);
                      return (
                        <div
                          key={task.id}
                          className={`flex items-center gap-3 px-4 py-3 rounded-2xl border ${
                            done ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-white/[0.03] border-white/10'
                          }`}
                        >
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0 ${
                            done ? 'bg-emerald-400 text-emerald-950' : 'bg-white/10 text-slate-500'
                          }`}>
                            {done ? '✓' : i + 1}
                          </span>
                          <span className={`text-sm font-bold ${done ? 'text-emerald-300 line-through decoration-emerald-500/50' : 'text-slate-200'}`}>
                            {task.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {dailyTasksAllDone && dailyTasksClaimed && (
                    <div className="bg-amber-400/10 border border-amber-400/30 rounded-2xl p-4 mb-5 text-center">
                      <p className="text-amber-200 text-sm font-bold">🎉 השלמת את כל המשימות היום! חוזרות מחר עם 3 חדשות.</p>
                    </div>
                  )}

                  <button
                    onClick={() => setOddsInfoOpen(true)}
                    className="w-full text-cyan-300 text-xs font-bold hover:underline cursor-pointer text-center"
                  >
                    🎲 מה הסיכויים לזכייה בתיבה? 
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* מסך חגיגה - נפתח אחרי מימוש פרס (הפחתת מטבעות) */}
        {/* ======================================================== */}
        {purchaseCelebrationOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setPurchaseCelebrationOpen(false)} />
            <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-amber-400/30 rounded-[2rem] p-8 text-center shadow-[0_0_60px_rgba(251,191,36,0.15)] animate-fadeIn">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-black mb-2" style={{ color: '#ffffff' }}>
                מזל טוב על <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-100">הקנייה!</span>
              </h2>
              <p className="text-amber-300 font-bold text-sm mb-5">מומשו {purchaseCelebrationAmount} מטבעות <MoneyBag /></p>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-6">
                <p className="text-slate-300 text-sm leading-relaxed">
                  ההתמדה היא המפתח 🔑<br />
                  כל הכבוד על התרגול וההשקעה שלך - תמשיך/י ככה, אתה/את בדרך הנכונה!
                </p>
              </div>

              <button
                onClick={() => setPurchaseCelebrationOpen(false)}
                className="w-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900 font-black py-3 rounded-xl transition-all cursor-pointer hover:brightness-95"
              >
                תודה! ממשיכ/ה לתרגל 💪
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* מסך חגיגה - נפתח כשמשלימים תג/רמה חדשה */}
        {/* ======================================================== */}
        {basicsOpen && (
          <div className="fixed inset-0 z-[200] flex flex-col bg-[#050913]" dir="rtl" role="dialog" aria-modal="true" aria-label="מסע תרגול בסיסי">
            <div className="flex items-center justify-between px-4 h-12 shrink-0 border-b border-white/10 bg-slate-950">
              <span className="text-white font-black text-sm">מסע תרגול בסיסי</span>
              <button
                type="button"
                onClick={() => setBasicsOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/15 text-white text-sm font-bold hover:bg-slate-700 cursor-pointer"
              >
                ✕ חזרה לאלפא
              </button>
            </div>
            <iframe
              ref={basicsFrameRef}
              srcDoc={MATH_GAME_HTML}
              title="מסע תרגול בסיסי"
              className="flex-1 w-full border-0 block"
            />
          </div>
        )}

        {chestQueue.length > 0 && (() => {
          const chest = chestQueue[0];
          const tier = BASICS_CHEST_TIERS[chest.tier];
          const closeChest = () => { setChestQueue((q) => q.slice(1)); setChestOpened(false); };
          return (
            <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" dir="rtl" role="dialog" aria-modal="true" aria-label="תיבת פרס">
              <style>{`
                @keyframes chestShake { 0%,100% { transform: rotate(0deg); } 20% { transform: rotate(-8deg); } 40% { transform: rotate(8deg); } 60% { transform: rotate(-6deg); } 80% { transform: rotate(6deg); } }
                @keyframes chestBurst { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
                .chest-shake { animation: chestShake 1.2s ease-in-out infinite; }
                .chest-burst { animation: chestBurst 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
                @media (prefers-reduced-motion: reduce) { .chest-shake, .chest-burst { animation: none; } }
              `}</style>
              <div className="w-full max-w-sm rounded-[2rem] border border-white/15 bg-slate-900 p-6 text-center" style={{ boxShadow: `0 0 70px ${tier.glow}` }}>
                <p className="text-slate-300 text-sm font-bold mb-1">עלית ל{BASICS_LEVEL_LABELS[chest.tier]} ב{BASICS_TOPIC_NAMES[chest.topic]}!</p>
                <p className={`text-lg font-black mb-4 ${tier.text}`}>{tier.medal} {tier.name}</p>
                {!chestOpened ? (
                  <>
                    <div className="my-4 flex justify-center"><TreasureChest tier={(['bronze', 'silver', 'gold'] as ChestTier[])[chest.tier]} state="shaking" size={170} /></div>
                    <button
                      type="button"
                      onClick={() => setChestOpened(true)}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-lg cursor-pointer hover:from-cyan-400 hover:to-blue-500 active:scale-[0.99] transition-all"
                    >
                      פתח את התיבה
                    </button>
                  </>
                ) : (
                  <>
                    <div className="my-2 flex flex-col items-center">
                      <TreasureChest tier={(['bronze', 'silver', 'gold'] as ChestTier[])[chest.tier]} state="open" size={190} />
                      <div className={`chest-burst text-5xl font-black mt-2 ${tier.text}`}>+{chest.amount} <CoinIcon size={40} /></div>
                    </div>
                    <button
                      type="button"
                      onClick={closeChest}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 text-white font-black text-lg cursor-pointer hover:from-emerald-400 hover:to-green-500 active:scale-[0.99] transition-all"
                    >
                      {chestQueue.length > 1 ? `מעולה, עוד ${chestQueue.length - 1} תיבות` : 'מעולה!'}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })()}

        {(currentView === 'home' || currentView === 'exam_summary') && mentorVisit && (
          <MentorVisitCard
            message={mentorVisit.message}
            gift={mentorVisit.gift}
            compact={mentorVisit.compact}
            quest={mentorVisit.quest}
            onOpenGift={mentorVisit.src ? () => openMentorSourceChest(mentorVisit.src as ChestQueueItem) : mentorVisit.quest === 'reward' ? openMentorReward : openMentorGift}
            onAccept={acceptMentorQuest}
            onClose={() => setMentorVisit(null)}
          />
        )}

        {milestoneNotices.length > 0 && !practiceBonusCelebrationOpen && supabaseUser && (() => {
          const r = milestoneNotices[0] as CollectionRarity;
          const st = COLLECTION_RARITY_STYLE[r];
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl" role="dialog" aria-modal="true" aria-label="השלמת רמה באוסף">
              <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />
              <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black rounded-[2rem] p-7 text-center" style={{ border: `1px solid ${st.color}`, boxShadow: `0 0 70px ${st.glow}` }}>
                <h2 className="text-2xl font-black mb-1" style={{ color: '#ffffff' }}>השלמת רמה באוסף!</h2>
                <p className="text-sm font-bold mb-4" style={{ color: st.color }}>כל הסמלים ברמה "{st.label}" אצלך</p>
                <div dir="ltr" className="flex justify-center gap-2 mb-4">
                  {COLLECTION_SYMBOLS.filter((x) => x.rarity === r).map((x) => <span key={x.id} className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-black" style={{ color: st.color, border: `2px solid ${st.color}`, background: 'rgba(15,23,42,0.9)', boxShadow: `0 0 24px ${st.glow}` }}>{x.glyph}</span>)}
                </div>
                <div className="text-3xl font-black mb-2" style={{ color: '#fde68a' }}>+{COLLECTION_RARITY_BONUS.toLocaleString('en-US')} <CoinIcon size={32} /></div>
                <p className="text-slate-300 text-xs font-bold mb-4">המטבעות כבר נוספו לארנק שלך</p>
                <button
                  type="button"
                  onClick={() => setMilestoneNotices((prev) => prev.slice(1))}
                  className="w-full py-3 rounded-xl font-black text-slate-900 cursor-pointer"
                  style={{ background: 'linear-gradient(90deg,#fde68a,#f59e0b)', boxShadow: '0 0 22px rgba(251,191,36,0.5)' }}
                >
                  מעולה!
                </button>
              </div>
            </div>
          );
        })()}

        {(prizeCelebrating || (collectionComplete && !collectionPrizeClaimed && !pendingMilestone && milestoneNotices.length === 0 && !practiceBonusCelebrationOpen)) && supabaseUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl" role="dialog" aria-modal="true" aria-label="השלמת האוסף">
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />
            <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-amber-300/40 rounded-[2rem] p-7 text-center" style={{ boxShadow: '0 0 80px rgba(251,191,36,0.4)' }}>
              <div className="text-5xl mb-2">🏆</div>
              {prizeCelebrating ? (
                <>
                  <h2 className="text-2xl font-black mb-1" style={{ color: '#ffffff' }}>מזל טוב, אלוף!</h2>
                  <p className="text-slate-300 text-sm font-bold mb-3">הפרס על השלמת האוסף נכנס לארנק שלך:</p>
                  <div dir="ltr" className="flex items-center justify-center gap-2 text-5xl font-black mb-1" style={{ color: '#fde68a', textShadow: '0 0 22px rgba(251,191,36,0.7)' }}>
                    +<CountUp value={COLLECTION_PRIZE_COINS} fromZero commas sound="always" /> <CoinIcon size={46} />
                  </div>
                  <p className="text-slate-400 text-xs font-bold mb-5">המטבעות כבר אצלך. תשתמש בהם בחוכמה!</p>
                  <button
                    type="button"
                    onClick={() => setPrizeCelebrating(false)}
                    className="w-full py-3 rounded-xl font-black text-slate-900 cursor-pointer"
                    style={{ background: 'linear-gradient(90deg,#fde68a,#f59e0b)', boxShadow: '0 0 22px rgba(251,191,36,0.5)' }}
                  >
                    מעולה!
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-2xl font-black mb-1" style={{ color: '#ffffff' }}>השלמת את האוסף!</h2>
                  <p className="text-slate-300 text-sm font-bold mb-4">כל פעולות החשבון אצלך. זה הישג של מי שבאמת משקיע.</p>
                  <div dir="ltr" className="flex justify-center gap-2 flex-wrap mb-4">
                    {COLLECTION_SYMBOLS.map((x) => <span key={x.id} className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black" style={{ color: COLLECTION_RARITY_STYLE[x.rarity].color, border: `1.5px solid ${COLLECTION_RARITY_STYLE[x.rarity].color}`, background: 'rgba(15,23,42,0.9)' }}>{x.glyph}</span>)}
                  </div>
                  <button
                    type="button"
                    onClick={claimCollectionPrize}
                    className="w-full py-3 rounded-xl font-black text-slate-900 cursor-pointer"
                    style={{ background: 'linear-gradient(90deg,#fde68a,#f59e0b)', boxShadow: '0 0 22px rgba(251,191,36,0.5)' }}
                  >
                    קבל/י {COLLECTION_PRIZE_COINS.toLocaleString('en-US')} מטבעות
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {tourOpen && supabaseUser && (tourStep < tourSteps.length ? (
          <TourOverlay
            step={tourSteps[tourStep]}
            index={tourStep}
            total={tourSteps.length}
            onNext={() => setTourStep(i => i + 1)}
            onPrev={() => setTourStep(i => Math.max(0, i - 1))}
            onSkip={() => (tourReplay ? finishTour() : setTourStep(tourSteps.length))}
          />
        ) : (
          <TourFinale replay={tourReplay} name={(profile.firstName || '').trim()} onDone={finishTour} />
        ))}

        {/* כפתור בדיקה (זמני) */}
        {streakRushOpen && (
          <StreakRushModal
            streakDays={dayStreak}
            onStart={() => saveStreakBonusMarker(dayStreak)}
            onFinish={(clicks) => { if (clicks > 0) addCoins(clicks * STREAK_RUSH_COINS_PER_CLICK); }}
            onClose={() => setStreakRushOpen(false)}
            onSnooze={() => { setStreakRushSnoozed(true); setStreakRushOpen(false); }}
          />
        )}

        {badgeChestQueue.length > 0 && (() => {
          const item = badgeChestQueue[0];
          const closeBadge = () => { setBadgeChestQueue((q) => q.slice(1)); setBadgeChestOpened(false); };
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl" role="dialog" aria-modal="true" aria-label="תיבה מיוחדת">
              <style>{`
                @keyframes bcBurst { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
                .bc-burst { animation: bcBurst 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
                @media (prefers-reduced-motion: reduce) { .bc-burst { animation: none; } }
              `}</style>
              <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={badgeChestOpened ? closeBadge : undefined} />
              <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-fuchsia-400/30 rounded-[2rem] p-6 md:p-8 text-center" style={{ boxShadow: '0 0 70px rgba(232,121,249,0.5)' }}>
                <h2 className="text-2xl font-black mb-1" style={{ color: '#ffffff' }}>
                  כל <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">הכבוד!</span>
                </h2>
                <p className="text-cyan-300 font-bold text-sm">השגת תג חדש:</p>
                <p className="text-white font-black text-lg mb-2">{item.title}</p>
                <p className="text-fuchsia-300 font-black text-lg">קיבלת תיבה מיוחדת!</p>

                {!badgeChestOpened ? (
                  <>
                    <div className="my-3 flex justify-center"><TreasureChest tier="special" state="shaking" size={170} /></div>
                    <button
                      type="button"
                      onClick={() => setBadgeChestOpened(true)}
                      className="w-full bg-gradient-to-r from-fuchsia-500 to-purple-600 hover:from-fuchsia-400 hover:to-purple-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                    >
                      פתח את התיבה המיוחדת
                    </button>
                  </>
                ) : (
                  <>
                    <div className="my-2 flex flex-col items-center">
                      <TreasureChest tier="special" state="open" size={190} />
                      <div className="bc-burst text-5xl font-black mt-2 text-fuchsia-300">+{item.amount} <CoinIcon size={40} /></div>
                    </div>
                    <button
                      onClick={closeBadge}
                      className="w-full mt-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                    >
                      {badgeChestQueue.length > 1 ? `מדהים! עוד ${badgeChestQueue.length - 1} תיבות` : 'מדהים! ממשיכ/ה 🚀'}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })()}

        {/* ======================================================== */}
        {/* מסך חגיגה - נפתח כל 10 תרגילים שנפתרו נכון בתרגול הרגיל */}
        {/* ======================================================== */}
        {practiceBonusCelebrationOpen && practiceChest && (() => {
          const info = PRACTICE_CHEST_TIERS.find((c) => c.tier === practiceChest.tier) ?? PRACTICE_CHEST_TIERS[0];
          const closeIt = () => { setPracticeBonusCelebrationOpen(false); setPracticeChestOpened(false); setPracticeChestCharging(false); setPracticeChestFromMentor(false); setPracticeChestFromDaily(false); setPracticeChestLabel(null); };
          const symMeta = practiceChest.symbol ? COLLECTION_SYMBOLS.find((x) => x.id === practiceChest.symbol) : null;
          const symStyle = symMeta ? COLLECTION_RARITY_STYLE[symMeta.rarity] : null;
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl" role="dialog" aria-modal="true" aria-label="תיבת פרס">
              <style>{`
                @keyframes pcBurst { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
                .pc-burst { animation: pcBurst 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
                @keyframes pcCharge {
                  0% { transform: translate(0,0) rotate(0) scale(1); } 10% { transform: translate(-1px,0) rotate(-1deg) scale(1.02); }
                  20% { transform: translate(2px,1px) rotate(2deg) scale(1.04); } 30% { transform: translate(-3px,-1px) rotate(-3deg) scale(1.07); }
                  40% { transform: translate(4px,2px) rotate(4deg) scale(1.10); } 50% { transform: translate(-5px,-2px) rotate(-5deg) scale(1.13); }
                  60% { transform: translate(6px,2px) rotate(6deg) scale(1.16); } 70% { transform: translate(-7px,-3px) rotate(-7deg) scale(1.18); }
                  80% { transform: translate(8px,3px) rotate(8deg) scale(1.20); } 90% { transform: translate(-9px,-3px) rotate(-9deg) scale(1.22); }
                  100% { transform: translate(0,0) rotate(0) scale(1.26); }
                }
                .pc-charge { animation: pcCharge 1.9s linear forwards; }
                @keyframes pcAura { 0% { opacity: 0.15; transform: scale(0.5); } 100% { opacity: 1; transform: scale(1.7); } }
                .pc-aura { animation: pcAura 1.9s ease-in forwards; }
                @keyframes pcFlash { 0% { opacity: 0.95; } 100% { opacity: 0; } }
                .pc-flash { animation: pcFlash 0.8s ease-out forwards; }
                @keyframes pcRing { 0% { opacity: 0.9; transform: translate(-50%,-50%) scale(0.2); } 100% { opacity: 0; transform: translate(-50%,-50%) scale(3.2); } }
                .pc-ring { animation: pcRing 0.9s ease-out forwards; }
                @keyframes pcSpark { 0% { opacity: 1; transform: rotate(var(--a)) translateX(10px) scale(1); } 100% { opacity: 0; transform: rotate(var(--a)) translateX(130px) scale(0.2); } }
                .pc-spark { animation: pcSpark 0.95s cubic-bezier(0.2, 0.8, 0.3, 1) forwards; }
                @media (prefers-reduced-motion: reduce) { .pc-burst, .pc-charge, .pc-aura, .pc-flash, .pc-ring, .pc-spark { animation: none; } }
              `}</style>
              <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={practiceChestOpened ? closeIt : undefined} />
              <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-white/15 rounded-[2rem] p-6 md:p-8 text-center" style={{ boxShadow: `0 0 70px ${info.glow}` }}>
                {practiceChestOpened && symStyle && <div className="pc-flash absolute inset-0 rounded-[2rem] bg-white pointer-events-none z-10" />}
                <h2 className="text-2xl font-black mb-1" style={{ color: '#ffffff' }}>
                  {practiceChestLabel
                    ? <>{practiceChestLabel.title}</>
                    : practiceChestFromDaily
                    ? <>התיבה <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">היומית!</span></>
                    : practiceChestFromMentor
                    ? <>מתנה <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">בשבילך!</span></>
                    : <>איזה <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">קצב!</span></>}
                </h2>
                <p className="text-slate-300 font-bold text-sm mb-3">{practiceChestLabel ? practiceChestLabel.sub : practiceChestFromDaily ? 'מחכה לך תיבה חדשה בכל יום' : practiceChestFromMentor ? (practiceChestFromQuest ? 'הרווחת את זה בתיקון הטעויות שלך' : 'הפתעה קטנה, כי אתה/את משקיע/ה') : `כבר פתרת ${practiceBonusMilestone} תרגילים נכון`}</p>
                <p className={`text-xl font-black ${info.text}`}>קיבלת {info.name}!</p>
                {info.note && <p className="text-slate-400 text-xs font-bold mt-0.5">{info.note}</p>}

                {!practiceChestOpened ? (
                  <>
                    <div className="my-3 flex justify-center relative">
                      {practiceChestCharging && <div className="pc-aura absolute inset-0 m-auto w-48 h-48 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(251,191,36,0.55) 38%, transparent 70%)' }} />}
                      <div className={`relative ${practiceChestCharging ? 'pc-charge' : ''}`}><TreasureChest tier={practiceChest.tier} state="shaking" size={170} /></div>
                    </div>
                    {practiceChestCharging ? (
                      <p className="text-amber-300 font-black text-base animate-pulse py-3">משהו מיוחד בפנים...</p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!practiceChest.symbol) { setPracticeChestOpened(true); return; }
                          // תיבה עם סמל: הרעדה שהולכת וגדלה, ואז פיצוץ
                          setPracticeChestCharging(true);
                          if (chestChargeTimerRef.current) clearTimeout(chestChargeTimerRef.current);
                          chestChargeTimerRef.current = setTimeout(() => { setPracticeChestCharging(false); setPracticeChestOpened(true); }, 1900);
                        }}
                        className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                      >
                        פתח את התיבה
                      </button>
                    )}
                    {collectionOwned.length < COLLECTION_SYMBOLS.length && (
                      <p className="text-cyan-300/80 text-[11px] mt-3 font-bold">בתיבה כזו יש סיכוי של {COLLECTION_CHANCE_BY_TIER[practiceChest.tier] ?? 0}% למצוא סמל לאוסף</p>
                    )}
                    <p className="text-slate-500 text-[11px] mt-1">
                      {practiceChestLabel ? practiceChestLabel.note : practiceChestFromDaily ? 'התיבה היומית יכולה להיות ארד, כסף או זהב' : `הסיכויים לכל תיבה: ${PRACTICE_CHEST_TIERS.map((c) => `${c.name.replace('תיבת ', '')} ${c.weight}%`).join(' · ')}`}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="my-2 flex flex-col items-center relative">
                      {symStyle && (
                        <div className="absolute left-1/2 top-[45%] w-0 h-0 pointer-events-none" aria-hidden="true">
                          <span className="pc-ring absolute w-40 h-40 rounded-full" style={{ left: 0, top: 0, border: `3px solid ${symStyle.color}`, boxShadow: `0 0 30px ${symStyle.glow}` }} />
                          <span className="pc-ring absolute w-40 h-40 rounded-full" style={{ left: 0, top: 0, border: '2px solid #fff', animationDelay: '0.12s' }} />
                          {Array.from({ length: 16 }).map((_, i) => (
                            <span key={i} className="pc-spark absolute w-2 h-2 rounded-full" style={{ left: -4, top: -4, background: i % 2 ? '#fff' : symStyle.color, boxShadow: `0 0 10px ${symStyle.color}`, ['--a' as any]: `${(i * 360) / 16}deg` }} />
                          ))}
                        </div>
                      )}
                      <TreasureChest tier={practiceChest.tier} state="open" size={190} />
                      {(() => {
                        const sym = practiceChest.symbol ? COLLECTION_SYMBOLS.find((x) => x.id === practiceChest.symbol) : null;
                        if (!sym) return <div className={`pc-burst text-5xl font-black mt-2 ${info.text}`}>+{practiceChest.amount} <CoinIcon size={40} /></div>;
                        const st = COLLECTION_RARITY_STYLE[sym.rarity];
                        return (
                          <div className="pc-burst mt-3 flex flex-col items-center">
                            <div className="text-xs font-black mb-2" style={{ color: st.color }}>סמל חדש לאוסף! ({st.label})</div>
                            <div dir="ltr" className="w-28 h-28 rounded-3xl flex items-center justify-center text-5xl font-black" style={{ color: st.color, background: 'rgba(15,23,42,0.9)', border: `2px solid ${st.color}`, boxShadow: `0 0 36px ${st.glow}` }}>{sym.glyph}</div>
                            <div className="text-xl font-black mt-2" style={{ color: '#fff' }}>{sym.name}</div>
                            <div className={`text-base font-black mt-1 ${info.text}`}>+{practiceChest.amount} <CoinIcon size={20} /></div>
                          </div>
                        );
                      })()}
                    </div>
                    <button
                      onClick={closeIt}
                      className="w-full mt-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                    >
                      תודה! ממשיכ/ה לתרגל 🚀
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })()}

        {/* ======================================================== */}
        {/* מודאל בחירת קלף: נפתח כשמד כרטיס הפרס מתמלא */}
        {/* ======================================================== */}
        {cardRevealOpen && (() => {
          const wonValue = cardPickedIndex !== null ? cardPrizes[cardPickedIndex] : 0;
          const wonGrand = wonValue >= GRAND_PRIZE_VALUE;
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
              <div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                onClick={() => { if (cardRevealStage === 'done') setCardRevealOpen(false); }}
              />
              <div
                className={`relative w-full max-w-lg bg-gradient-to-b from-slate-800 to-black border rounded-[2rem] p-6 md:p-8 text-center animate-fadeIn overflow-hidden ${
                  cardRevealStage === 'done' && wonGrand
                    ? 'border-amber-300/60 gold-pulse'
                    : 'border-amber-400/30 shadow-[0_0_60px_rgba(251,191,36,0.15)]'
                }`}
              >
                {/* ניצוצות זהב - רק כשזוכים בפרס הענק */}
                {cardRevealStage === 'done' && wonGrand && (
                  <>
                    {['12%', '28%', '45%', '62%', '78%', '90%'].map((left, i) => (
                      <span
                        key={i}
                        className="sparkle-float text-2xl"
                        style={{ left, bottom: '10%', animationDelay: `${i * 0.25}s` }}
                      >
                        ✨
                      </span>
                    ))}
                  </>
                )}

                <div className="text-5xl mb-2">{cardRevealStage === 'done' && wonGrand ? '👑' : '🎲'}</div>
                <h2 className="text-2xl font-black mb-2" style={{ color: '#ffffff' }}>
                  {cardRevealStage === 'choosing'
                    ? <>המד <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">התמלא!</span> בחר/י קלף</>
                    : wonGrand
                    ? <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-100">פרס ענק!! 🎉</span>
                    : <>קיבלת <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">פרס!</span></>
                  }
                </h2>
                <p className="text-slate-400 text-sm mb-8">
                  {cardRevealStage === 'choosing' ? 'שלושה קלפים סגורים - בחר/י אחד מהם' : 'הנה מה שהיה מתחת לכל קלף:'}
                </p>

                <div className="flex justify-center gap-4 md:gap-6 mb-6">
                  {[0, 1, 2].map((idx) => {
                    const value = cardPrizes[idx];
                    const isGrandCard = value >= GRAND_PRIZE_VALUE;
                    const flipped = cardsFlipped[idx];
                    const isPicked = cardPickedIndex === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={cardRevealStage !== 'choosing'}
                        onClick={() => handleCardPick(idx)}
                        className="relative w-24 h-32 md:w-28 md:h-36 disabled:cursor-default"
                        style={{ perspective: '1000px' }}
                      >
                        <div
                          className={`w-full h-full relative transition-transform duration-700 ease-out ${
                            cardRevealStage === 'choosing' ? 'hover:-translate-y-1 cursor-pointer' : ''
                          }`}
                          style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                        >
                          {/* גב הקלף */}
                          <div
                            className="absolute inset-0 rounded-2xl bg-gradient-to-br from-slate-700 to-black border-2 border-cyan-400/40 flex items-center justify-center text-3xl shadow-lg"
                            style={{ backfaceVisibility: 'hidden' }}
                          >
                           💎
                          </div>
                          {/* פנים הקלף - הפרס */}
                          <div
                            className={`absolute inset-0 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 shadow-lg ${
                              isGrandCard
                                ? 'bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 border-amber-100'
                                : isPicked
                                ? 'bg-gradient-to-br from-cyan-500/30 to-slate-800 border-cyan-300'
                                : 'bg-gradient-to-br from-slate-700/60 to-black border-white/10'
                            }`}
                            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                          >
                            <span className="text-2xl">{isGrandCard ? '👑' : <MoneyBag />}</span>
                            <span className={`font-black text-sm ${isGrandCard ? 'text-black' : 'text-white'}`}>{value}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {cardRevealStage === 'done' && (
                  <>
                    <div className={`rounded-2xl p-5 mb-6 border ${wonGrand ? 'bg-amber-400/10 border-amber-400/40' : 'bg-cyan-500/10 border-cyan-400/25'}`}>
                      <p className="font-black text-xl text-white"><MoneyBag /> קיבלת {wonValue} מטבעות!</p>
                    </div>
                    <button
                      onClick={() => setCardRevealOpen(false)}
                      className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                    >
                      מעולה! ממשיכ/ה 🚀
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })()}

        {/* ======================================================== */}
        {/* ======================================================== */}
        {/* מודאל עזרת AI - רמז מנחה, לא תשובה */}
        {/* ======================================================== */}
        {aiHelpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setAiHelpModalOpen(false)} />
            <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-violet-400/30 rounded-[2rem] p-6 md:p-8 text-center shadow-[0_0_60px_rgba(167,139,250,0.15)] animate-fadeIn">
              <div className="text-4xl mb-3">🤖</div>
              <h2 className="text-xl font-black mb-1" style={{ color: '#ffffff' }}>
                עזרת <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-300 to-slate-100">AI</span>
              </h2>
              <p className="text-slate-500 text-xs mb-5">
                {AI_HELP_DAILY_LIMIT - (aiHelpDate === new Date().toISOString().slice(0, 10) ? aiHelpUsedToday : 0)} עזרות נותרו להיום
              </p>

              {aiHelpLoading && (
                <div className="py-6 flex flex-col items-center gap-3">
                  <div className="w-8 h-8 rounded-full border-2 border-white/15 border-t-violet-400 animate-spin" />
                  <p className="text-slate-400 text-sm">חושב על רמז טוב בשבילך...</p>
                </div>
              )}

              {!aiHelpLoading && aiHelpError && (
                <p className="text-amber-300 text-sm bg-amber-500/10 border border-amber-400/30 rounded-xl p-4">{aiHelpError}</p>
              )}

              {!aiHelpLoading && aiHelpHintText && (
                <p className="text-slate-200 text-sm leading-relaxed bg-violet-500/10 border border-violet-400/25 rounded-2xl p-4 text-right">{aiHelpHintText}</p>
              )}

              <button
                onClick={() => setAiHelpModalOpen(false)}
                className="w-full mt-6 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-400 hover:to-purple-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
              >
                סגירה, ממשיכ/ה לבד
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* מודאל AI - הסבר מפורט יותר, מתייחס גם לתשובת התלמיד */}
        {/* ======================================================== */}
        {aiExplainModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setAiExplainModalOpen(false)} />
            <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-violet-400/30 rounded-[2rem] p-6 md:p-8 text-center shadow-[0_0_60px_rgba(167,139,250,0.15)] animate-fadeIn">
              <div className="text-4xl mb-3">🤖</div>
              <h2 className="text-xl font-black mb-1" style={{ color: '#ffffff' }}>
                הסבר <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-300 to-slate-100">מורחב</span>
              </h2>
             

              {aiExplainLoading && (
                <div className="py-6 flex flex-col items-center gap-3">
                  <div className="w-8 h-8 rounded-full border-2 border-white/15 border-t-violet-400 animate-spin" />
                  <p className="text-slate-400 text-sm">כותב לך הסבר יותר מפורט...</p>
                </div>
              )}

              {!aiExplainLoading && aiExplainError && (
                <p className="text-amber-300 text-sm bg-amber-500/10 border border-amber-400/30 rounded-xl p-4">{aiExplainError}</p>
              )}

              {!aiExplainLoading && aiExplainText && (
                <p className="text-slate-200 text-sm leading-relaxed bg-violet-500/10 border border-violet-400/25 rounded-2xl p-4 text-right">{aiExplainText}</p>
              )}

              <button
                onClick={() => setAiExplainModalOpen(false)}
                className="w-full mt-6 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-400 hover:to-purple-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
              >
                סגירה, הבנתי עכשיו
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* הבס את הבוט - דו-קרב מדומה */}
        {/* ======================================================== */}
        {botBattleOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
            <div
              className="absolute inset-0 bg-black/85 backdrop-blur-sm"
              onClick={() => { if (botBattleStage !== 'playing' && botBattleStage !== 'bot_turn' && botBattleStage !== 'bot_defeated' && botBattleStage !== 'box_opening') setBotBattleOpen(false); }}
            />
            <div className="relative w-full max-w-lg bg-gradient-to-b from-slate-900 to-black border border-red-500/30 rounded-[2rem] p-6 md:p-8 text-center shadow-[0_0_60px_rgba(239,68,68,0.15)]">

              {botBattleStage === 'select' && (
                <>
                  <div className="text-5xl mb-3">🤖</div>
                  <h2 className="text-2xl font-black mb-1" style={{ color: '#ffffff' }}>הבס את הבוט</h2>
                  <p className="text-slate-400 text-sm mb-6">כל תשובה נכונה תזכה אותך ב10 מטבעות, אם תביס את הבוט תזכה בבונוס! זהירות: טעות אחת מסיימת את הקרב.</p>

                  {!selectedGrade && (
                    <div className="text-right mb-5">
                      <label className="block text-xs uppercase text-slate-500 font-black mb-2">בחר כיתה</label>
                      <select
                        value={selectedGrade}
                        onChange={(e) => { handleGradeChange(e.target.value); setBotBattleTopic(''); }}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-400/50"
                      >
                        <option value="">-- בחר כיתה --</option>
                        {Array.from(new Set(QUESTIONS_DATA.map(q => q.grade))).map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="text-right mb-5">
                    <label className="block text-xs uppercase text-slate-500 font-black mb-2">בחר נושא</label>
                    <select
                      value={botBattleTopic}
                      onChange={(e) => setBotBattleTopic(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-400/50"
                    >
                      <option value="">-- בחר נושא --</option>
                      {topics.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>

                  <div className="text-right mb-6">
                    <label className="block text-xs uppercase text-slate-500 font-black mb-2">בחר רמת קושי</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['easy', 'medium', 'hard'] as const).map(lvl => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setBotBattleLevel(lvl)}
                          className={`rounded-xl py-3 text-sm font-black transition-all cursor-pointer border ${
                            botBattleLevel === lvl
                              ? 'bg-red-500/20 border-red-400/60 text-red-300'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                          }`}
                        >
                          {BOT_BATTLE_LEVELS[lvl].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-xl p-3 mb-6 text-xs text-slate-400">
                    {BOT_BATTLE_LEVELS[botBattleLevel].boxEmoji} פרס ניצחון: <span className="text-amber-300 font-black">{BOT_BATTLE_LEVELS[botBattleLevel].boxName}</span> ({BOT_BATTLE_LEVELS[botBattleLevel].boxMin}-{BOT_BATTLE_LEVELS[botBattleLevel].boxMax} מטבעות)
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setBotBattleOpen(false)}
                      className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl transition-all cursor-pointer"
                    >
                      ביטול
                    </button>
                    <button
                      onClick={startBotBattle}
                      disabled={!botBattleTopic}
                      className="flex-1 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-400 hover:to-orange-400 text-white font-black py-3 rounded-xl transition-all cursor-pointer disabled:opacity-40"
                    >
                      התחל קרב! ⚔️
                    </button>
                  </div>
                </>
              )}

              {(botBattleStage === 'playing' || botBattleStage === 'bot_turn') && botBattleQuestion && (
                <>
                  <div className="flex items-center justify-between mb-5 text-sm font-bold">
                    <span className="text-red-300">🤖 בריאות הבוט</span>
                    <div className="flex items-center gap-3">
                      <span className="text-amber-300"><MoneyBag /> {botBattleCoinsEarned}</span>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-black/50 border border-white/10 overflow-hidden mb-6">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-red-500 to-orange-400 transition-all duration-500"
                      style={{ width: `${100 - (botBattleRound / BOT_BATTLE_LEVELS[botBattleLevel].rounds) * 100}%` }}
                    />
                  </div>

                  {botBattleStage === 'bot_turn' ? (
                    <div className="py-6">
                      <div className="text-3xl mb-3 animate-pulse">🤖</div>
                      {!botTurnAnswered && (
                        <div className="w-6 h-6 mx-auto mb-3 rounded-full border-2 border-white/15 border-t-cyan-400 animate-spin" />
                      )}
                      <div className="bg-black/60 border border-white/10 rounded-2xl p-5 mb-4 text-white font-bold">
                        {botTurnQuestion ? (
                          botTurnQuestion.question.includes('$')
                            ? <AutoFitMath text={`$${botTurnQuestion.question.split('$')[1]}$`} />
                            : botTurnQuestion.question
                        ) : (
                          <span className="text-slate-500 text-sm">טוען תרגיל...</span>
                        )}
                      </div>
                      {botTurnQuestion && (
                        <div
                          className={`inline-block px-5 py-2 rounded-xl font-black text-sm border transition-all duration-500 ${
                            botTurnAnswered
                              ? botTurnWrong
                                ? 'bg-red-500/20 border-red-400/50 text-red-300 scale-100 opacity-100'
                                : 'bg-green-500/20 border-green-400/50 text-green-300 scale-100 opacity-100'
                              : 'bg-white/5 border-white/10 text-slate-500 scale-90 opacity-40'
                          }`}
                        >
                                                    {botTurnAnswered ? (botTurnWrong ? '❌ טעות!' : <>✅ <MathText text={botTurnQuestion.correctAnswer} /></>) : '...'}
                        </div>
                      )}
                      <p className="text-slate-400 text-sm mt-3">{botTurnWrong ? 'תור הבוט - הוא טועה!' : 'תור הבוט -'}</p>
                    </div>
                  ) : (
                    <>
                                           <div className="bg-black/60 border border-white/10 rounded-2xl p-5 mb-5 text-white font-bold">
                        {botBattleQuestion.question.split('$')[0] && (
                          <div className="mb-3 text-base leading-relaxed">
                            <MathText text={botBattleQuestion.question.split('$')[0]} />
                          </div>
                        )}
                        {botBattleQuestion.question.includes('$') && (
                          <AutoFitMath text={`$${botBattleQuestion.question.split('$')[1]}$`} />
                        )}
                      </div>

                      {botBattleQuestion.options && botBattleQuestion.options.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2">
                          {botBattleQuestion.options.map((opt, idx) => (
                            <button
                              key={idx}
                              onClick={() => submitBotBattleAnswer(opt)}
                              className="w-full bg-white/5 hover:bg-red-500/15 border border-white/10 hover:border-red-400/40 text-white text-sm font-bold py-3 rounded-xl transition-all cursor-pointer"
                            >
                              <MathText text={opt} />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <form
                          onSubmit={(e) => { e.preventDefault(); submitBotBattleAnswer(botBattleAnswer); }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={botBattleAnswer}
                            onChange={(e) => setBotBattleAnswer(e.target.value)}
                            placeholder="התשובה שלך..."
                            autoFocus
                            className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-center focus:outline-none focus:ring-2 focus:ring-red-400/50"
                          />
                          <button
                            type="submit"
                            className="bg-gradient-to-r from-red-500 to-orange-500 text-white font-black px-5 rounded-xl cursor-pointer"
                          >
                            שלח
                          </button>
                        </form>
                      )}
                    </>
                  )}
                </>
              )}

              {botBattleStage === 'bot_defeated' && (
                <div className="py-10 animate-fadeIn">
                  <div className="text-7xl mb-4 animate-bounce">💥</div>
                  <div className="text-5xl mb-4 grayscale opacity-60">🤖</div>
                  <h2 className="text-2xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-orange-300 to-amber-200">
                    הבוט הובס!
                  </h2>
                  <p className="text-slate-400 text-sm">הוא טעה בשאלה האחרונה... ניצחת!</p>
                </div>
              )}

              {botBattleStage === 'box_opening' && (
                <div className="py-10 relative overflow-hidden">
                  {botBattleBoxStage === 'ready' ? (
                    <button
                      type="button"
                      onClick={handleOpenBotBattleBox}
                      className="cursor-pointer group"
                    >
                      <div className="mb-5 flex justify-center transition-transform group-hover:scale-110 group-active:scale-95"><TreasureChest tier={BOT_CHEST_TIER[botBattleLevel]} state="closed" size={170} /></div>
                      <p className="text-amber-300 font-bold">{BOT_BATTLE_LEVELS[botBattleLevel].boxName} מחכה לך - לחצ/י כדי לפתוח!</p>
                    </button>
                  ) : botBattleBoxStage === 'shaking' ? (
                    <>
                      <div className="mb-5 flex justify-center"><TreasureChest tier={BOT_CHEST_TIER[botBattleLevel]} state="shaking" size={170} /></div>
                      <p className="text-slate-300 font-bold">התיבה נפתחת...</p>
                    </>
                  ) : (
                    <>
                      <div className="mb-3 flex justify-center"><TreasureChest tier={BOT_CHEST_TIER[botBattleLevel]} state="open" size={190} /></div>
                      <div className="reward-pop-in">
                        <p className="text-slate-300 font-bold text-sm mb-1">{BOT_BATTLE_LEVELS[botBattleLevel].boxName} נפתחה!</p>
                        <p className="text-4xl font-black text-amber-300"><CoinIcon size={34} /> {botBattleBoxReward}</p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {botBattleStage === 'won' && (
                <>
                  <div className="text-5xl mb-3">🏆</div>
                  <h2 className="text-2xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-100">
                    ניצחת את הבוט!
                  </h2>
                  <p className="text-slate-400 text-sm mb-6">{BOT_BATTLE_LEVELS[botBattleLevel].rounds} תשובות נכונות ברצף - הרשמה!</p>
                  <div className="bg-amber-400/10 border border-amber-400/40 rounded-2xl p-5 mb-6">
                    <p className="font-black text-2xl text-amber-300"><MoneyBag /> {botBattleCoinsEarned} מטבעות</p>
                    <p className="text-slate-400 text-xs mt-1">כולל {botBattleBoxReward} מ{BOT_BATTLE_LEVELS[botBattleLevel].boxName}</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setBotBattleOpen(false)}
                      className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl transition-all cursor-pointer"
                    >
                      סגירה
                    </button>
                    <button
                      onClick={openBotBattle}
                      className="flex-1 bg-gradient-to-r from-red-500 to-orange-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                    >
                      קרב נוסף
                    </button>
                  </div>
                </>
              )}

              {botBattleStage === 'lost' && (
                <>
                  <div className="text-5xl mb-3">🤖</div>
                  <h2 className="text-2xl font-black mb-2 text-slate-300">הבוט ניצח הפעם</h2>
                  <p className="text-slate-400 text-sm mb-6">ענית נכון על {botBattleRound} שאלות ברצף. תנסה שוב!</p>
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-6">
                    <p className="font-black text-xl text-white"><MoneyBag /> {botBattleCoinsEarned} מטבעות</p>
                    <p className="text-slate-400 text-xs mt-1">מה שצברת נשאר אצלך</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setBotBattleOpen(false)}
                      className="flex-1 bg-white/10 hover:bg-white/15 text-white font-bold py-3 rounded-xl transition-all cursor-pointer"
                    >
                      סגירה
                    </button>
                    <button
                      onClick={openBotBattle}
                      className="flex-1 bg-gradient-to-r from-red-500 to-orange-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                    >
                      נסה שוב
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* מודאל הודעה מהמנהל (עם מטבעות בונוס אם ניתנו) */}
        {/* ======================================================== */}
        {messageModalOpen && pendingMessage && (() => {
          const hasGift = pendingMessageCoins > 0;
          const showChest = hasGift && !giftChestOpened;
          const giftTier = BASICS_CHEST_TIERS[giftChestTier(pendingMessageCoins)];
          return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
            <style>{`
              @keyframes chestShake { 0%,100% { transform: rotate(0deg); } 20% { transform: rotate(-8deg); } 40% { transform: rotate(8deg); } 60% { transform: rotate(-6deg); } 80% { transform: rotate(6deg); } }
              @keyframes chestBurst { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
              .chest-shake { animation: chestShake 1.2s ease-in-out infinite; }
              .chest-burst { animation: chestBurst 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
              @media (prefers-reduced-motion: reduce) { .chest-shake, .chest-burst { animation: none; } }
            `}</style>
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={showChest ? undefined : handleDismissMessage} />
            <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-amber-400/30 rounded-[2rem] p-6 md:p-8 text-center shadow-[0_0_60px_rgba(251,191,36,0.15)] animate-fadeIn" style={showChest ? { boxShadow: `0 0 70px ${giftTier.glow}` } : undefined}>
              <div className="text-4xl mb-3">🔔</div>
              <h2 className="text-xl font-black mb-4" style={{ color: '#ffffff' }}>
                הודעה <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">מהמורה</span>
              </h2>

              {showChest ? (
                <>
                  <p className="text-slate-300 text-sm font-bold mb-1">יש לך מתנה מהמורה!</p>
                  <p className={`text-lg font-black mb-2 ${giftTier.text}`}>{giftTier.medal} {giftTier.name}</p>
                  <div className="my-4 flex justify-center"><TreasureChest tier={(['bronze', 'silver', 'gold'] as ChestTier[])[giftChestTier(pendingMessageCoins)]} state="shaking" size={170} /></div>
                  <button
                    type="button"
                    onClick={() => setGiftChestOpened(true)}
                    className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                  >
                    פתח את התיבה
                  </button>
                </>
              ) : (
                <>
                  {hasGift && (
                    <div className="chest-burst bg-amber-400/10 border border-amber-400/40 rounded-2xl p-4 mb-4">
                      <div className="flex justify-center -mt-2"><TreasureChest tier={(['bronze', 'silver', 'gold'] as ChestTier[])[giftChestTier(pendingMessageCoins)]} state="open" size={150} /></div>
                      <p className="font-black text-lg text-amber-300">קיבלת {pendingMessageCoins} <CoinIcon size={22} /> מטבעות!</p>
                    </div>
                  )}

                  <p className="text-slate-200 text-sm leading-relaxed mb-6 whitespace-pre-wrap">{pendingMessage}</p>

                  <button
                    onClick={handleDismissMessage}
                    className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                  >
                    הבנתי, תודה!
                  </button>
                </>
              )}
            </div>
          </div>
          );
        })()}

        {/* ======================================================== */}
        {/* מודאל מידע: טבלת הסיכויים לזכייה בכל פרס (נפתח בלחיצה על "מד כרטיס הפרס") */}
        {/* ======================================================== */}
        {oddsInfoOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setOddsInfoOpen(false)} />
            <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-800 to-black border border-cyan-400/30 rounded-[2rem] p-6 md:p-8 text-center shadow-[0_0_60px_rgba(34,211,238,0.2)] animate-fadeIn">
              <div className="text-4xl mb-3">💎</div>
              <h2 className="text-xl font-black mb-1" style={{ color: '#ffffff' }}>
                הסיכויים <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">לזכייה</span>
              </h2>
              <p className="text-slate-400 text-xs mb-6">בכל קלף שנחשף, זה הסיכוי שהפרס שמתחתיו יהיה...</p>

              <div className="space-y-2 mb-6">
                {[...CARD_PRIZES].reverse().map((p) => {
                  const isGrand = p.value >= GRAND_PRIZE_VALUE;
                  return (
                    <div
                      key={p.value}
                      className={`flex items-center justify-between rounded-xl px-4 py-2.5 border ${
                        isGrand ? 'bg-amber-400/10 border-amber-400/40' : 'bg-black/40 border-white/10'
                      }`}
                    >
                      <span className={`font-black text-sm flex items-center gap-1.5 ${isGrand ? 'text-amber-300' : 'text-white'}`}>
                        {isGrand ? '👑' : <MoneyBag />} {p.value} מטבעות
                      </span>
                      <span className={`font-bold text-sm ${isGrand ? 'text-amber-300' : 'text-cyan-300'}`}>{p.weight}%</span>
                    </div>
                  );
                })}
              </div>

              <p className="text-slate-500 text-xs mb-6">
                המד מתמלא אחרי {cardMeterThreshold} תשובות נכונות (בכל הנושאים ביחד, טעויות לא מאפסות אותו) - ואז אפשר לפתוח קלף ולהגריל פרס.
              </p>

              <button
                onClick={() => setOddsInfoOpen(false)}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
              >
                הבנתי, סגור/י
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* ניווט תחתון קבוע: דף הבית | מבחנים | התקדמות | חשבון */}
        {/* ======================================================== */}
        {showTopBottomChrome && (
          <div className="fixed bottom-0 inset-x-0 z-30 max-w-[1600px] mx-auto px-4 md:px-8 pb-4">
            <div ref={bottomNavRef} className="w-full rounded-2xl border border-white/10 bg-gradient-to-b from-slate-800/95 to-slate-950/95 backdrop-blur-xl shadow-[0_0_30px_rgba(0,0,0,0.5)]">
              <div className="grid grid-cols-5">
                {[
                  {
                    key: 'home', label: 'דף הבית',
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 10.5 12 3l9 7.5" />
                        <path d="M5 9.5V21h14V9.5" />
                        <path d="M9.5 21v-6h5v6" />
                      </svg>
                    ),
                  },
                  {
                    key: 'games', label: 'משחקים',
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="8" width="18" height="10" rx="4" />
                        <path d="M8 11v4" />
                        <path d="M6 13h4" />
                        <circle cx="15.5" cy="12" r="0.8" />
                        <circle cx="18" cy="14.5" r="0.8" />
                      </svg>
                    ),
                  },
                  {
                    key: 'exam_landing', label: 'מבחנים',
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" />
                        <path d="M7 5H4a2 2 0 0 0 2 4" />
                        <path d="M17 5h3a2 2 0 0 1-2 4" />
                        <path d="M12 13v4" />
                        <path d="M8.5 21h7" />
                        <path d="M10 17h4l.5 4h-5l.5-4Z" />
                      </svg>
                    ),
                  },
                  {
                    key: 'progress', label: 'התקדמות',
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 19V5" />
                        <path d="M4 19h16" />
                        <path d="M7 16l4-5 3 3 5-7" />
                      </svg>
                    ),
                  },
                  {
                    key: 'account', label: 'חשבון',
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="8" r="3.5" />
                        <path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" />
                      </svg>
                    ),
                  },
                ].map((tab) => {
                  const isActive = currentView === tab.key || (tab.key === 'exam_landing' && (currentView === 'exam_landing' || currentView === 'exam_summary'));
                  return (
                    <button
                      key={tab.key}
                      data-tour={`nav-${tab.key}`}
                      onClick={() => setCurrentView(tab.key as typeof currentView)}
                      className={`flex flex-col items-center justify-center gap-1 py-3 cursor-pointer transition-all duration-150 rounded-2xl ${
                        isActive ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className={`w-6 h-6 ${isActive ? 'drop-shadow-[0_0_6px_rgba(34,211,238,0.6)]' : ''}`}>{tab.icon}</span>
                      <span className="text-[11px] font-bold">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* מסך 1: דף נחיתה / לובי של המבחנים */}
        {/* ======================================================== */}
        {currentView === 'exam_landing' && (
          <div className="animate-fadeIn pt-12 md:pt-4">
            <div className="flex justify-between items-center mb-6">
              <button
                onMouseDown={handleWarningPressStart}
                onMouseUp={handleWarningPressEnd}
                onMouseLeave={handleWarningPressEnd}
                onTouchStart={handleWarningPressStart}
                onTouchEnd={handleWarningPressEnd}
                data-tour="warning-btn"
                className={`relative w-11 h-11 rounded-full border flex items-center justify-center text-xs cursor-pointer select-none transition-all duration-[1400ms] ease-out ${
                  warningPressed
                    ? 'bg-red-500/20 border-red-500/50 text-red-400'
                    : 'bg-gradient-to-br from-slate-200/20 to-slate-400/20 border-cyan-400/40 text-slate-300'
                }`}
                style={{ transform: warningPressed ? 'scale(1.8)' : 'scale(1)' }}
                title="?"
              >
                ⚠
              </button>

              <button 
                onClick={() => setCurrentView('home')}
                className="text-slate-400 hover:text-white transition-all text-sm font-bold flex items-center gap-1 cursor-pointer bg-slate-900/60 border border-white/10 px-4 py-2 rounded-xl hover:bg-slate-800"
              >
                ← חזרה לתרגול הרגיל
              </button>
            </div>

            <div data-tour="exam-intro" className="bg-gradient-to-br from-amber-500/10 via-orange-600/5 to-transparent border border-amber-500/20 rounded-3xl p-8 mb-8 relative overflow-hidden shadow-[0_0_30px_rgba(245,158,11,0.05)]">
              <div className="flex items-start justify-between gap-4 flex-wrap mb-1">
                <span className="bg-amber-500/20 text-amber-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">אלפא אקסטרים</span>
                {bestExamScorePercent > 0 && (
                  <div className="bg-black/30 border border-amber-400/30 rounded-2xl px-4 py-2 text-center shrink-0">
                    <p className="text-amber-300 text-[10px] font-bold uppercase tracking-wide">🏆 המבחן הכי טוב שלך</p>
                    <p className="text-white font-black text-xl">{bestExamScorePercent}%</p>
                  </div>
                )}
              </div>
              <h1 className="text-3xl md:text-4xl font-black mt-3 mb-4 text-white drop-shadow-[0_2px_10px_rgba(251,191,36,0.4)]" style={{ color: '#ffffff' }}>
                מבחני אלפא: תענה על מבחנים ותזכה בפרסים שווים!
              </h1>
              <p className="w-full text-center text-slate-300 leading-relaxed font-light mx-auto px-4" style={{ textAlign: 'center' }}>
  ברוכה הבאה למערכת המבחנים הרשמית של אלפא. כאן אתה לא סתם מתרגל – אתה נבחן על זמן!
  <br />
  כל מבחן שתסיים בהצלחה יעניק לך מדליות ונקודות מיוחדות, שאותן תוכל להמיר בפרסים בחנות של אלפא. בחר את ההגדרות שלך למטה וצא לדרך!
</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
              <h2 className="text-xl font-bold !text-white mb-4 flex items-center justify-center gap-2 text-center">
  <span className="text-amber-400">1.</span> בחר רמת קושי למבחן:
</h2>
                <div className="space-y-3">
                  {[
                    { id: 'easy', name: 'מבחן קל', desc: 'שאלות ברמות קל ובינוני (15 מטבעות לכל תשובה נכונה)' },
                    { id: 'hard', name: 'מבחן קשה (אלפא)', desc: 'שאלות ברמות בינוני וקשה (25 מטבעות לכל תשובה נכונה)' }
                  ].map((level) => (
                    <div 
                      key={level.id}
                      onClick={() => setExamDifficulty(level.id as any)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${
                        examDifficulty === level.id 
                          ? 'bg-amber-500/10 border-amber-500 text-white shadow-[0_0_15px_rgba(245,158,11,0.1)]' 
                          : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-white">{level.name}</div>
                      <div className="text-xs text-slate-400 mt-1">{level.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                <h2 className="text-xl font-bold !text-white mb-2 flex items-center justify-center gap-2 text-center">
  <span className="text-amber-400">2.</span> אילו נושאים למדת וברצונך לבחון?
</h2>
                  <p className="text-xs text-slate-400 mb-4">יש לבחור <span className="text-cyan-300 font-bold">לפחות 3 נושאים</span> כדי להתחיל במבחן. השאלות יתחלקו בין הנושאים שתבחר בצורה מאוזנת.</p>
                  
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pl-2">
                    {allAvailableTopics.length > 0 ? (
                      allAvailableTopics.map((topicName) => {
                        const isSelected = examSelectedTopics.includes(topicName);
                        return (
                          <div 
                            key={topicName}
                            onClick={() => toggleTopicSelection(topicName)}
                            className={`p-3 rounded-lg border text-sm font-medium transition-all cursor-pointer flex items-center justify-between ${
                              isSelected 
                                ? 'bg-cyan-500/10 border-cyan-500 text-cyan-300' 
                                : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            <span>{topicName}</span>
                            <input type="checkbox" checked={isSelected} onChange={() => {}} className="accent-cyan-500" />
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-slate-500 italic">לא נמצאו נושאים במאגר כרגע</p>
                    )}
                  </div>
                </div>

                <div className="mt-6">
                  {examSelectedTopics.length < 3 && (
                    <p className="text-center text-xs text-amber-400 font-bold mb-2">
                      בחרת {examSelectedTopics.length} מתוך 3 נושאים נדרשים
                    </p>
                  )}
                  <button
                    onClick={startExam}
                    disabled={examSelectedTopics.length < 3}
                    className={`w-full font-black py-4 rounded-xl transition-all text-center text-md ${
                      examSelectedTopics.length < 3
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-[0_0_20px_rgba(245,158,11,0.2)] cursor-pointer'
                    }`}
                  >
                    🚀 צא למבחן אלפא ואסוף פרסים!
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* מסך 2: מבחן פעיל (בנק שאלות רץ בתוך המבחן) */}
        {/* ======================================================== */}
        {currentView === 'exam_active' && activeQuestion && (
          <div className="animate-fadeIn pt-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6 flex flex-wrap justify-between items-center gap-3">
              <span className="text-slate-400 font-medium">
                שאלה <span className="text-white font-bold">{examCurrentIndex + 1}</span> מתוך <span className="text-white font-bold">{examPool.length}</span>
              </span>
              <div className="flex items-center gap-3">
                <div className={`border font-black px-4 py-1.5 rounded-full flex items-center gap-1.5 transition-colors ${
                  examTimeLeft <= 60
                    ? 'bg-red-500/10 border-red-500/40 text-red-400 animate-pulse'
                    : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                }`}>
                  <span>⏱️</span>
                  <span className="text-white text-lg font-mono tracking-wider">{formatExamTime(examTimeLeft)}</span>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 font-black px-4 py-1.5 rounded-full flex items-center gap-1.5">
                  <span><MoneyBag /> ארנק מטבעות מבחן:</span>
                  <span className="text-white text-lg"><CountUp value={coins} animate={profileHydrated} /></span>
                </div>
              </div>
            </div>

            <div className="bg-white/[0.03] border border-white/10 rounded-[2rem] p-8 shadow-2xl">
              <h3 className="text-xl md:text-2xl font-bold text-slate-100 mb-6 leading-relaxed text-center">
                <MathText text={activeQuestion.question.split('$')[0]} />
              </h3>

              {(activeQuestion.topic === 'מערכת צירים' || activeQuestion.topic === 'פונקציה קווית') && (
                <CoordinateGrid
                  points={activeQuestion.points}
                  lines={(activeQuestion as any).graphLines}
                />
              )}
              

              {activeQuestion.question.includes('$') && (
                <div className="my-10 p-6 md:p-8 bg-black/60 border border-cyan-500/40 rounded-2xl text-center shadow-[0_0_40px_-5px_rgba(79,70,229,0.3)]" dir="ltr">
                  <div className="text-2xl sm:text-3xl md:text-5xl text-cyan-300">
                    <AutoFitMath text={`$${activeQuestion.question.split('$')[1]}$`} />
                  </div>
                </div>
              )}

              <div className="flex justify-center mb-2">
                <button
                  type="button"
                  onClick={handleAiHelp}
                  disabled={isAnswerSubmitted}
                  className="flex items-center gap-2 bg-violet-500/15 border border-violet-400/40 text-violet-200 font-bold text-sm px-4 py-2 rounded-full hover:bg-violet-500/25 transition-all cursor-pointer disabled:opacity-40"
                >
                  🤖 עזרת AI
                </button>
              </div>

              {activeQuestion.options && activeQuestion.options.length > 0 ? (
                <div className="mt-10 space-y-3 max-w-md mx-auto border-t border-white/5 pt-8">
                  <label className="block text-sm text-slate-400 text-right mr-1 mb-2">בחר/י תשובה:</label>
                  {activeQuestion.options.map((opt, optIdx) => (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleOptionSelect(opt)}
                      disabled={isAnswerSubmitted}
                      className={`w-full text-right px-5 py-3.5 rounded-xl border transition-all disabled:opacity-50 cursor-pointer ${
                        userAnswer === opt
                          ? 'bg-amber-600 border-amber-500 text-white'
                          : 'bg-black/60 border-white/10 text-white hover:border-amber-500/50'
                      }`}
                    >
                      <MathText text={opt} />
                    </button>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleCheckAnswer} className="mt-10 space-y-4 max-w-md mx-auto text-center border-t border-white/5 pt-8">
                  <label className="block text-sm text-slate-400 text-right mr-1">הקלד תשובה סופית למבחן:</label>
                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-center text-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50"
                      value={userAnswer}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      placeholder="הקלד תשובה..."
                      disabled={isAnswerSubmitted}
                    />
                    <button type="submit" className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-6 rounded-xl transition-all disabled:opacity-50 cursor-pointer" disabled={isAnswerSubmitted || !userAnswer}>הגש תשובה</button>
                  </div>
                </form>
              )}

              {feedback.message && (
                <div className={`mt-6 p-4 rounded-xl text-center border text-md font-medium ${
                  feedback.status === 'correct' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
                }`}>
                  {feedback.message}
                </div>
              )}

              {showSolution && (
                <div className="mt-8 p-6 bg-cyan-500/5 border border-cyan-500/20 rounded-2xl text-slate-300">
                  <div className="text-cyan-400 text-xs font-black mb-3 tracking-widest">פתרון המערכת:</div>
                  <MathText text={activeQuestion.solution} />
                  <div className="mt-6 text-left">
                    <button onClick={handleNextQuestion} className="bg-gradient-to-r from-amber-500 to-orange-600 font-black px-8 py-3 rounded-xl cursor-pointer text-sm">
                      {examCurrentIndex + 1 === examPool.length ? 'סיים מבחן וצפה בסיכום ←' : 'המשך לשאלה הבאה ←'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* מסך 3: דף סיכום מבחן מפורט וצבירת מטבעות */}
        {/* ======================================================== */}
        {currentView === 'exam_summary' && (
          <div className="animate-fadeIn pt-6">
            <div className="bg-gradient-to-br from-green-500/10 via-emerald-600/5 to-transparent border border-green-500/20 rounded-3xl p-8 mb-8 text-center relative overflow-hidden shadow-[0_0_30px_rgba(16,185,129,0.05)]">
              <div className="text-5xl mb-3">🎉</div>
              <h1 className="text-3xl font-black text-white mb-2" style={{ color: '#ffffff' }}>המבחן הושלם בהצלחה!</h1>
              <p className="text-slate-400 font-light text-sm mb-6">ריכזנו עבורך את כל התוצאות והתשובות שלך לעיונך והפקת לקחים</p>
              
              <div className="inline-flex bg-slate-950/80 border border-amber-500/30 px-6 py-3 rounded-2xl items-center gap-3 shadow-lg">
                <span className="text-amber-400 font-bold text-md"><MoneyBag /> מטבעות שצברת במבחן הזה:</span>
                <span className="text-white text-2xl font-black">{examCoinsEarned}</span>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-extrabold !text-white" style={{ textShadow: 'none' }}>
סיכום שאלות:</h2>
              
              <div className="space-y-4">
                {examHistory.map((item, idx) => (
                  <div key={idx} className={`p-4 rounded-xl border flex flex-col md:flex-row justify-between gap-4 items-start md:items-center ${
                    item.isCorrect ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'
                  }`}>
                    <div className="space-y-1 flex-1">
                      <div className="text-sm font-bold text-slate-300 flex items-center gap-2">
                        <span>{item.isCorrect ? '✅' : '❌'}</span>
                        <span>שאלה {idx + 1}:</span>
                        <span className="font-normal text-slate-400 truncate max-w-[400px] inline-block">{item.question.split('$')[0]}</span>
                      </div>
                      <div className="text-xs text-slate-400 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 pt-1">
                      <div>התשובה שלך: <span className={`font-bold ${item.isCorrect ? 'text-green-400' : 'text-red-400'}`}><MathText text={item.userAnswer} /></span></div>
                        <div>התשובה הנכונה: <span className="text-green-400 font-bold"><MathText text={item.correctAnswer} /></span></div>
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded text-xs font-bold whitespace-nowrap ${
                      item.isCorrect ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                    }`}>
                      {item.isCorrect ? 'תשובה נכונה' : 'טעות'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-center">
              <button 
                onClick={() => setCurrentView('home')} 
                className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-8 py-3.5 rounded-xl transition-all cursor-pointer shadow-md"
              >
                חזרה למסך הבית הראשי 🏠
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* מסך 4: מסך הבית - תרגול רגיל ואדפטיבי */}
        {/* ======================================================== */}
        {currentView === 'home' && (
          <div>
            <header className="text-center mb-12">
              <h1 className="text-6xl md:text-6xl font-black mb-2 italic" style={{ color: '#ffffff' }}>
                אלפא <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">מתמטיקה</span>
              </h1>
              <p className="text-slate-400 text-lg font-light">מערכת למידה אדפטיבית-בחר נושא וכיתה והמערכת תתאים לך שאלות ברמות קושי משתנות על פי התשובות שלך, בהצלחה!</p>
            </header>

            {mentorQuest?.status === 'active' && mentorQuest.date === todayStr() && !selectedTopic && (
              <MentorQuestMeter fixed={mentorQuest.fixed} target={mentorQuest.target} showButton onGo={() => { setSelectedSubTopics([]); setSelectedTopic(FOCUS_MISTAKES_TOPIC); setTimeout(() => document.getElementById('practice-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150); }} />
            )}
            <section id="home-selectors" data-tour="selectors" className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
              <div className="p-5 rounded-[1.75rem] bg-gradient-to-b from-slate-300 via-slate-400 to-slate-500 border border-white/40 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
                <label className="block text-xs uppercase text-slate-800 font-black mb-2 mr-2">בחר שכבת גיל</label>
                <div className="relative" ref={gradeDropdownRef}>
                  <button
                    type="button"
                    onClick={() => { setGradeDropdownOpen(!gradeDropdownOpen); setTopicDropdownOpen(false); }}
                    className="w-full bg-black/70 border border-white/10 rounded-2xl px-5 py-4 text-white flex items-center justify-between focus:ring-2 focus:ring-cyan-400/60 cursor-pointer"
                  >
                    <span className={selectedGrade ? 'text-white font-bold' : 'text-slate-400'}>{selectedGrade || '-- בחר כיתה --'}</span>
                    <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  {gradeDropdownOpen && (
                    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4" dir="rtl">
                      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setGradeDropdownOpen(false)} />
                      <div className="relative w-full md:max-w-sm bg-slate-900 border border-cyan-400/30 rounded-t-[2rem] md:rounded-[2rem] shadow-[0_10px_50px_rgba(0,0,0,0.7)] max-h-[70vh] flex flex-col">
                        <div className="flex items-center justify-between p-5 border-b border-white/10">
                          <span className="font-black" style={{ color: '#ffffff' }}>בחר שכבת גיל</span>
                          <button onClick={() => setGradeDropdownOpen(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer">✕</button>
                        </div>
                        <div className="overflow-y-auto p-2">
                          {grades.map(g => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => { handleGradeChange(g); setGradeDropdownOpen(false); }}
                              className={`w-full text-right px-5 py-3.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                                selectedGrade === g ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-200 hover:bg-white/5'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="p-5 rounded-[1.75rem] bg-gradient-to-b from-slate-300 via-slate-400 to-slate-500 border border-white/40 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
                <label className="block text-xs uppercase text-slate-800 font-black mb-2 mr-2">בחר נושא לתרגול</label>
                <div className="relative" ref={topicDropdownRef}>
                  <button
                    type="button"
                    disabled={!selectedGrade}
                    onClick={() => { setTopicDropdownOpen(!topicDropdownOpen); setGradeDropdownOpen(false); }}
                    className="w-full bg-black/70 border border-white/10 rounded-2xl px-5 py-4 text-white flex items-center justify-between focus:ring-2 focus:ring-cyan-400/60 disabled:opacity-30 cursor-pointer"
                  >
                    <span className={selectedTopic ? 'text-white font-bold' : 'text-slate-400'}>{selectedTopic || '-- בחר נושא --'}</span>
                    <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  {topicDropdownOpen && (
                    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4" dir="rtl">
                      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setTopicDropdownOpen(false)} />
                      <div className="relative w-full md:max-w-sm bg-slate-900 border border-cyan-400/30 rounded-t-[2rem] md:rounded-[2rem] shadow-[0_10px_50px_rgba(0,0,0,0.7)] max-h-[70vh] flex flex-col">
                        <div className="flex items-center justify-between p-5 border-b border-white/10">
                          <span className="font-black" style={{ color: '#ffffff' }}>בחר נושא לתרגול</span>
                          <button onClick={() => setTopicDropdownOpen(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer">✕</button>
                        </div>
                        <div className="overflow-y-auto p-2">
                          {topics.map(t => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => { setSelectedTopic(t); setTopicDropdownOpen(false); }}
                              className={`w-full text-right px-5 py-3.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                                selectedTopic === t ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-200 hover:bg-white/5'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                {selectedTopic && (
  <div className="mt-4 mr-2 flex flex-col gap-2">
    {[...new Set(QUESTIONS_DATA.filter(q => q.topic === selectedTopic).map(q => q.subTopic))].filter(Boolean).map((sub) => {
      const subStr = sub as string;
      const isChecked = selectedSubTopics.includes(subStr);
      
      return (
        <label key={subStr} className="flex items-center gap-2 text-white text-sm cursor-pointer hover:text-cyan-300 transition-colors">
          <input 
            type="checkbox" 
            value={subStr}
            checked={isChecked}
            onChange={(e) => {
              if (e.target.checked) {
                setSelectedSubTopics([...selectedSubTopics, subStr]);
              } else {
                setSelectedSubTopics(selectedSubTopics.filter(t => t !== subStr));
              }
            }}
            className="rounded border-white/20 bg-black/40 text-cyan-500 focus:ring-cyan-500/50"
          />
          <span>{subStr}</span>
        </label>
      );
    })}
  </div>
)}
              </div>
            </section>

            {selectedTopic && (
              <div id="practice-area" className="bg-white/[0.03] border border-white/10 rounded-[2rem] p-8 relative shadow-2xl">
                {mentorQuest?.status === 'active' && mentorQuest.date === todayStr() && (
                  <MentorQuestMeter fixed={mentorQuest.fixed} target={mentorQuest.target} showButton={selectedTopic !== FOCUS_MISTAKES_TOPIC} onGo={() => { setSelectedSubTopics([]); setSelectedTopic(FOCUS_MISTAKES_TOPIC); setTimeout(() => document.getElementById('practice-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150); }} />
                )}
                {selectedTopic === FOCUS_WEAKNESS_TOPIC && (
                  <div className="bg-rose-500/10 border border-rose-400/30 text-rose-200 text-sm font-bold text-center py-2.5 rounded-xl mb-6">
                    🎯 תרגול ממוקד חולשות - שאלות מעורבות מהנושאים שהכי כדאי לך לחזק
                  </div>
                )}
                {selectedTopic === FOCUS_MISTAKES_TOPIC && (
                  <div className="bg-orange-500/10 border border-orange-400/30 text-orange-200 text-sm font-bold text-center py-2.5 rounded-xl mb-6">
                    🎯 תרגול ממוקד טעויות - רק שאלות שטעית בהן, יורדות מהרשימה אחרי שתענה עליהן נכון
                  </div>
                )}
                {/* מד כרטיס-פרס: מתמלא עם כל תשובה נכונה (בכל הנושאים), ובסופו נפתח קלף בונוס */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setOddsInfoOpen(true)}
                      className="text-slate-400 hover:text-cyan-300 underline decoration-dotted underline-offset-4 transition-colors cursor-pointer"
                    >
                      מד כרטיס הפרס 🃏
                    </button>
                    <span className="text-cyan-300">{Math.min(cardMeterProgress, cardMeterThreshold)}/{cardMeterThreshold} שאלות</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-3 rounded-full bg-black/50 border border-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-slate-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition-all duration-500 ease-out"
                        style={{ width: `${Math.min(100, (cardMeterProgress / cardMeterThreshold) * 100)}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={openCardReveal}
                      disabled={!cardMeterReady}
                      title={cardMeterReady ? 'המד מלא - לחצ/י לפתיחת קלף!' : 'ממשיכים לתרגל כדי למלא את המד'}
                      className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-xl border transition-all duration-300 ${
                        cardMeterReady
                          ? 'bg-gradient-to-br from-amber-400 to-orange-500 border-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.65)] animate-pulse cursor-pointer scale-105'
                          : 'bg-black/40 border-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      🃏
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-8 border-b border-white/5 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-sm">קושי נוכחי:</span>
                    <span className={`px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
                      currentDifficulty === 'easy' ? 'bg-green-500/20 text-green-400' :
                      currentDifficulty === 'medium' ? 'bg-orange-500/20 text-orange-400' : 'bg-red-500/20 text-red-400'
                    }`}>{currentDifficulty === 'easy' ? 'קל' : currentDifficulty === 'medium' ? 'בינוני' : 'קשה'}</span>
                  </div>
                  <div className="flex gap-4 text-sm font-bold">
                    <div className="text-green-400">רצף הצלחות: {streak}/3 🔥</div>
                    <div className="text-red-400">רצף טעויות: {wrongStreak}/2 ⚠️</div>
                  </div>
                </div>

                {activeQuestion ? (
                  <div>
                    <h3 className="text-xl md:text-2xl font-bold text-slate-100 mb-6 leading-relaxed text-center">
                      <MathText text={activeQuestion.question.split('$')[0]} />
                    </h3>
                    {activeQuestion && (activeQuestion.topic === 'מערכת צירים' || activeQuestion.topic === 'פונקציה קווית') && (
  <CoordinateGrid 
    points={activeQuestion.points} 
    lines={(activeQuestion as any).graphLines}
  />
)}

                    {activeQuestion.question.includes('$') && (
                      <div className="my-10 p-6 md:p-8 bg-black/60 border border-cyan-500/40 rounded-2xl text-center shadow-[0_0_40px_-5px_rgba(79,70,229,0.3)]" dir="ltr">
                        <div className="text-2xl sm:text-3xl md:text-5xl text-cyan-300">
                          <AutoFitMath text={`$${activeQuestion.question.split('$')[1]}$`} />
                        </div>
                      </div>
                    )}

                    <div className="flex justify-center mb-2">
                      <button
                        type="button"
                        onClick={handleAiHelp}
                        disabled={isAnswerSubmitted}
                        className="flex items-center gap-2 bg-violet-500/15 border border-violet-400/40 text-violet-200 font-bold text-sm px-4 py-2 rounded-full hover:bg-violet-500/25 transition-all cursor-pointer disabled:opacity-40"
                      >
                        🤖 עזרת AI
                      </button>
                    </div>

                    {activeQuestion.options && activeQuestion.options.length > 0 ? (
                      <div className="mt-10 space-y-3 max-w-md mx-auto border-t border-white/5 pt-8">
                        <label className="block text-sm text-slate-400 text-right mr-1 mb-2">בחר/י תשובה:</label>
                        {activeQuestion.options.map((opt, optIdx) => (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleOptionSelect(opt)}
                            disabled={isAnswerSubmitted}
                            className={`w-full text-right px-5 py-3.5 rounded-xl border transition-all disabled:opacity-50 cursor-pointer ${
                              userAnswer === opt
                                ? 'bg-cyan-600 border-cyan-500 text-white'
                                : 'bg-black/60 border-white/10 text-white hover:border-cyan-500/50'
                            }`}
                          >
                            <MathText text={opt} />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <form onSubmit={handleCheckAnswer} className="mt-10 space-y-4 max-w-md mx-auto text-center border-t border-white/5 pt-8">
                        <label className="block text-sm text-slate-400 text-right mr-1">הקלד תשובה סופית:</label>
                        <div className="flex gap-3">
                          <input 
                            type="text" 
                            className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-center text-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50"
                            value={userAnswer}
                            onChange={(e) => setUserAnswer(e.target.value)}
                          placeholder="למשל: 3/4"
                          disabled={isAnswerSubmitted}
                        />
                          <button type="submit" className="bg-cyan-600 hover:bg-cyan-500 font-bold px-6 rounded-xl transition-all disabled:opacity-50 cursor-pointer" disabled={isAnswerSubmitted || !userAnswer}>בדוק</button>
                        </div>
                      </form>
                    )}

                    {feedback.message && (
                      <div className={`mt-6 p-4 rounded-xl text-center border text-md font-medium ${
                        feedback.status === 'correct' ? 'bg-green-500/10 border-green-500/20 text-green-400' :
                        feedback.status === 'wrong' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300'
                      }`}>
                        {feedback.message}
                      </div>
                    )}

                    {showSolution && (
                      <div className="mt-8 p-6 bg-cyan-500/5 border border-cyan-500/20 rounded-2xl text-slate-300 leading-loose">
                        <div className="flex items-center justify-between mb-3">
                          <div className="text-cyan-400 text-xs font-black tracking-widest">SOLUTION MATRIX (הסבר מלא):</div>
                          <button
                            onClick={handleAiExplain}
                            className="text-xs font-black bg-violet-500/15 border border-violet-400/30 text-violet-300 px-3 py-1.5 rounded-lg hover:bg-violet-500/25 transition-all cursor-pointer whitespace-nowrap"
                          >
                            🤖 לא הבנתי, תסביר לי יותר
                          </button>
                        </div>
                        <MathText text={activeQuestion.solution} />
                        
                        <div className="mt-6 text-left">
                          <button 
                            onClick={handleNextQuestion}
                            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black px-8 py-3 rounded-xl transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer text-sm"
                          >
                            המשך לשאלה הבאה ←
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    מעבד נתונים... אלוף, הגעת לסוף בנק השאלות המוגדר בנושא זה!
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* מסך 5: התקדמות - יוצג עם נתונים אמיתיים אחרי חיבור למסד נתונים */}
        {/* ======================================================== */}
        {currentView === 'games' && (
          <GamesView
            stats={gameStats}
            capLeft={gameCapLeft}
            selectedGrade={selectedGrade}
            showBasics={true}
            openBasics={() => setBasicsOpen(true)}
            onFinish={recordGameResult}
            openChest={openMentorSourceChest}
            openBotBattle={openBotBattle}
          />
        )}

        {currentView === 'progress' && (
          <div data-tour="progress-main" className="animate-fadeIn pt-2">
            <header className="text-center mb-10">
              <h1 className="text-3xl md:text-4xl font-black mb-2" style={{ color: '#ffffff' }}>
                ה<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">התקדמות</span> שלך
              </h1>
              <p className="text-slate-400 text-sm font-light">מעקב לפי נושא, על סמך התרגולים שביצעת</p>
            </header>

            {selectedGrade && (() => {
              const gradeTopicsForInsights = [...new Set(QUESTIONS_DATA.filter(q => q.grade === selectedGrade).map(q => q.topic))];
              // topicCoverage: כמה מתוך בנק השאלות בנושא כבר נענה נכון בעבר (משמש רק ל"כמעט גמור")
              const topicCoverage = gradeTopicsForInsights.map((t) => {
                const qs = QUESTIONS_DATA.filter(q => q.grade === selectedGrade && q.topic === t);
                const total = qs.length;
                const correct = qs.filter(q => answeredIds.includes(q.id)).length;
                const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
                return { topic: t, total, correct, percent };
              }).filter(s => s.total > 0);
              const almostDone = topicCoverage.find(s => s.percent >= 85 && s.percent < 100);

              // WEAK_TOPIC_THRESHOLD: נושא נחשב "חלש" כשאחוז ההצלחה המצטבר בו (מתוך השאלות שבאמת נוסו) נמוך מהסף הזה
              const WEAK_TOPIC_THRESHOLD = 45;
              // successStats: אחוז הצלחה אמיתי לפי נושא = נכונות מצטברות מתוך נסיונות מצטברים (topicStats נשמר ב-Supabase ולא מתאפס)
              const successStats = gradeTopicsForInsights
                .map((t) => {
                  const stats = topicStats[t] || { attempted: 0, correct: 0 };
                  const percent = stats.attempted > 0 ? Math.round((stats.correct / stats.attempted) * 100) : 0;
                  return { topic: t, attempted: stats.attempted, correct: stats.correct, percent };
                })
                .filter(s => s.attempted > 0);

              const weakest = successStats.length > 0
                ? successStats.reduce((min, s) => (s.percent < min.percent ? s : min), successStats[0])
                : null;
              const allWeakTopics = successStats.filter(s => s.percent < WEAK_TOPIC_THRESHOLD);

              const hasWeakest = weakest && weakest.percent < WEAK_TOPIC_THRESHOLD;

              return (
                <div className="space-y-4 mb-6">
                  <div className="bg-gradient-to-b from-rose-500/10 to-transparent border border-rose-400/20 rounded-2xl p-5">
                    {hasWeakest ? (
                      <>
                        <div className="flex items-center justify-between gap-4 flex-wrap">
                          <div>
                            <div className="text-rose-300 text-xs font-bold uppercase mb-1">המלצת תרגול על פי ה-AI</div>
                            <div className="font-black text-lg" style={{ color: "#ffffff" }}>{weakest.topic} · {weakest.percent}%</div>
                          </div>
                          <button
                            onClick={() => { setSelectedTopic(weakest.topic); setCurrentView('home'); }}
                            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-sm px-5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap"
                          >
                            תרגל/י את זה עכשיו →
                          </button>
                        </div>

                        {allWeakTopics.length >= 2 ? (
                          <button
                            onClick={() => {
                              setFocusTopicsList(allWeakTopics.map(s => s.topic));
                              setSelectedSubTopics([]);
                              setSelectedTopic(FOCUS_WEAKNESS_TOPIC);
                              setCurrentView('home');
                            }}
                            className="w-full mt-3 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-200 font-bold text-sm py-2.5 rounded-xl transition-all cursor-pointer"
                          >
                            🎯 תרגל/י את כל הנושאים החלשים ביחד ({allWeakTopics.length})
                          </button>
                        ) : (
                          <div className="w-full mt-3 bg-black/20 border border-white/5 text-slate-500 text-xs text-center py-2.5 rounded-xl">
                            עדיין לא נמצאו מספיק נושאים חלשים לתרגול משולב - תמשיך/י לתרגל כדי לגלות עוד 💪
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center py-2">
                        <div className="text-rose-300 text-xs font-bold uppercase mb-1">המלצת תרגול על פי ה-AI</div>
                        <div className="text-slate-400 text-sm">
                          המערכת עדיין לא מצאה נושא חלש - כל הכבוד, תמשיך/י לתרגל! 💪
                        </div>
                      </div>
                    )}
                  </div>

                  {almostDone && (
                    <div className="bg-gradient-to-b from-emerald-500/10 to-transparent border border-emerald-400/20 rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
                      <div>
                        <div className="text-emerald-300 text-xs font-bold uppercase mb-1">כמעט שם! 🎯</div>
                        <div className="font-black text-lg" style={{ color: "#ffffff" }}>
                          עוד {almostDone.total - almostDone.correct} שאלות ותסיים/י את "{almostDone.topic}"
                        </div>
                      </div>
                      <button
                        onClick={() => { setSelectedTopic(almostDone.topic); setCurrentView('home'); }}
                        className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-sm px-5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap"
                      >
                        סיים/י את הנושא →
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 rounded-[2rem] p-6 md:p-8 shadow-2xl space-y-6">

              {!selectedGrade ? (
                <div className="text-center text-sm text-slate-400 py-6">
                  קודם תבחר/י כיתה במסך "דף הבית", ואז אפשר יהיה לבחור נושאים להצגה כאן.
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowTopicPicker(!showTopicPicker)}
                    className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-bold py-3 rounded-xl transition-all cursor-pointer text-sm"
                  >
                    {showTopicPicker ? 'סגירת בחירת נושאים ✓' : '📊 בחירת נושאים להצגה'}
                  </button>

                  {showTopicPicker && (
                    <div className="flex flex-col gap-2 border border-white/10 rounded-2xl p-4 bg-black/30 max-h-56 overflow-y-auto">
                      {topics.length === 0 && (
                        <div className="text-xs text-slate-500 text-center py-2">לא נמצאו נושאים במאגר עבור הכיתה שנבחרה.</div>
                      )}
                      {topics.map((t) => {
                        const isChecked = progressSelectedTopics.includes(t);
                        return (
                          <label key={t} className="flex items-center gap-2 text-white text-sm cursor-pointer hover:text-cyan-300 transition-colors">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setProgressSelectedTopics([...progressSelectedTopics, t]);
                                } else {
                                  setProgressSelectedTopics(progressSelectedTopics.filter(x => x !== t));
                                }
                              }}
                              className="rounded border-white/20 bg-black/40 text-cyan-500 focus:ring-cyan-500/50"
                            />
                            <span>{t}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {progressSelectedTopics.length === 0 ? (
                    <div className="text-center text-sm text-slate-500 py-6">
                      עדיין לא נבחרו נושאים להצגה. לחצ/י על "בחירת נושאים להצגה" למעלה.
                    </div>
                  ) : (
                    progressSelectedTopics.map((topicName) => {
                      const topicQuestions = QUESTIONS_DATA.filter(q => q.grade === selectedGrade && q.topic === topicName);
                      const totalCount = topicQuestions.length;
                      const correctCount = topicQuestions.filter(q => answeredIds.includes(q.id)).length;
                      const percent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
                      return (
                        <div key={topicName}>
                          <div className="flex justify-between text-sm font-bold mb-2">
                            <span className="text-slate-200">{topicName}</span>
                            <span className="text-cyan-300">{correctCount}/{totalCount} ({percent}%)</span>
                          </div>
                          <div className="w-full h-3 rounded-full bg-black/50 border border-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-slate-300 via-slate-400 to-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.4)]"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </>
              )}

              <div className="pt-4 border-t border-white/5 text-center text-xs text-slate-500">
                ההתקדמות מחושבת לפי מספר השאלות שענית עליהן נכון בתרגול מתוך סך כל השאלות בנושא, עבור הכיתה הנבחרת.
              </div>
            </div>

            {/* תרגול ממוקד טעויות - רק שאלות שטעית בהן ועדיין לא תיקנת */}
            <div className="mt-4 bg-gradient-to-b from-orange-500/10 to-transparent border border-orange-400/20 rounded-2xl p-5">
              {wrongQuestionIds.length > 0 ? (
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-orange-300 text-xs font-bold uppercase mb-1">תרגול ממוקד טעויות</div>
                    <div className="font-black text-lg" style={{ color: '#ffffff' }}>
                      {wrongQuestionIds.length} שאלות שטעית בהן מחכות לתיקון
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedSubTopics([]);
                      setSelectedTopic(FOCUS_MISTAKES_TOPIC);
                      setCurrentView('home');
                    }}
                    className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white font-black text-sm px-5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap"
                  >
                    🎯 תרגל/י את הטעויות →
                  </button>
                </div>
              ) : (
                <div className="text-center py-2">
                  <div className="text-orange-300 text-xs font-bold uppercase mb-1">תרגול ממוקד טעויות</div>
                  <div className="text-slate-400 text-sm">
                    אין כרגע שאלות שטעית בהן ועדיין לא תיקנת - כל הכבוד! 🎉
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* מסך 6: חשבון - יוצג עם פרטים אמיתיים אחרי חיבור למערכת התחברות */}
        {/* ======================================================== */}
        {currentView === 'account' && (
          <div className="animate-fadeIn pt-2">
            <header className="text-center mb-8">
              <h1 className="text-3xl md:text-4xl font-black mb-2" style={{ color: '#ffffff' }}>
                ה<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-100">חשבון</span> שלי
              </h1>
              <p className="text-slate-400 text-sm font-light">פרטים אישיים, כיתה ומטבעות שנצברו</p>
            </header>

            <div className="space-y-5">

              {/* ================================================ */}
              {/* כרטיס ראשי: אווטאר + שם + מטבעות/שאלות */}
              {/* ================================================ */}
              <div data-tour="account-main" className="bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 rounded-[2rem] p-6 md:p-8 shadow-2xl">
                <div className="flex flex-col items-center gap-3 mb-8">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-slate-200 to-slate-400 border-2 border-cyan-400/60 flex items-center justify-center text-3xl shadow-lg">
                    👤
                  </div>
                  <div className="text-slate-200 font-bold text-lg">
                    {profileSaved ? `${profile.firstName} ${profile.lastName}` : 'תלמיד/ה באלפא'}
                  </div>
                  <div className="text-slate-500 text-xs">כיתה: {profileSaved && profile.grade ? profile.grade : (selectedGrade || 'טרם נבחרה')}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/40 border border-white/10 rounded-2xl p-4 text-center">
                    <div className="text-2xl font-black text-amber-400"><MoneyBag /> <CountUp value={coins} animate={profileHydrated} /></div>
                    <div className="text-xs text-slate-400 mt-1">מטבעות שנצברו</div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-2xl p-4 text-center">
                    <div className="text-2xl font-black text-cyan-300">{answeredIds.length}</div>
                    <div className="text-xs text-slate-400 mt-1">שאלות שנענו</div>
                  </div>
                </div>
              </div>

              {/* ================================================ */}
              {/* סקשן: פרטים אישיים */}
              {/* ================================================ */}
              <div className="bg-white/[0.03] border border-white/10 rounded-[1.75rem] p-5 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-5 h-5 text-cyan-400">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="8" r="3.5" /><path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" />
                    </svg>
                  </span>
                  <span className="text-xs uppercase text-cyan-400 font-bold tracking-wide">פרטים אישיים</span>
                </div>

                {!showProfileForm && (
                  <>
                    {profileSaved ? (
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-400">כיתה</span>
                          <span className="text-slate-200 font-bold">{profile.grade || '-'}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-400">בית ספר</span>
                          <span className="text-slate-200 font-bold">{profile.school || '-'}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-400">ציון אחרון במבחן</span>
                          <span className="text-slate-200 font-bold">{profile.lastExamGrade || '-'}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-400">אהבה למתמטיקה</span>
                          <span className="text-cyan-300 font-bold">{'⭐'.repeat(profile.mathLove)}</span>
                        </div>
                        <div className="text-sm">
                          <span className="text-slate-400">נושאים חלשים: </span>
                          <span className="text-slate-200 font-bold">
                            {profile.weakTopics.trim() ? profile.weakTopics : 'לא צוינו'}
                          </span>
                        </div>
                        <button
                          onClick={() => { setProfileDraft(profile); setShowProfileForm(true); }}
                          className="w-full mt-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-bold py-2.5 rounded-xl transition-all cursor-pointer text-sm"
                        >
                          ✏️ עריכת פרטים
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setProfileDraft(profile); setShowProfileForm(true); }}
                        className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3.5 rounded-xl transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer"
                      >
                        📝 מילוי פרטים אישיים
                      </button>
                    )}
                  </>
                )}

                {showProfileForm && (
                  <div className="space-y-5">
                    <div>
                      <label className="block text-xs uppercase text-cyan-400 font-bold mb-2">שם פרטי</label>
                      <input
                        type="text"
                        value={profileDraft.firstName}
                        onChange={(e) => setProfileDraft({ ...profileDraft, firstName: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                        placeholder="לדוגמה: נועם"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase text-cyan-400 font-bold mb-2">שם משפחה</label>
                      <input
                        type="text"
                        value={profileDraft.lastName}
                        onChange={(e) => setProfileDraft({ ...profileDraft, lastName: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                        placeholder="לדוגמה: כהן"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase text-cyan-400 font-bold mb-2">כיתה</label>
                      <input
                        type="text"
                        value={profileDraft.grade}
                        onChange={(e) => setProfileDraft({ ...profileDraft, grade: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                        placeholder="לדוגמה: י'2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase text-cyan-400 font-bold mb-2">בית ספר</label>
                      <input
                        type="text"
                        value={profileDraft.school}
                        onChange={(e) => setProfileDraft({ ...profileDraft, school: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                        placeholder="לדוגמה: תיכון גדרה"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase text-cyan-400 font-bold mb-2">ציון אחרון במבחן</label>
                      <input
                        type="text"
                        value={profileDraft.lastExamGrade}
                        onChange={(e) => setProfileDraft({ ...profileDraft, lastExamGrade: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                        placeholder="לדוגמה: 87"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase text-cyan-400 font-bold mb-2">כמה אתה/את אוהב/ת מתמטיקה?</label>
                      <div className="flex justify-center gap-2">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setProfileDraft({ ...profileDraft, mathLove: n })}
                            className={`text-2xl transition-transform cursor-pointer ${n <= profileDraft.mathLove ? 'scale-110' : 'opacity-30'}`}
                          >
                            ⭐
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs uppercase text-cyan-400 font-bold mb-2">נושאים שאני מרגיש/ה חלש/ה בהם</label>
                      <textarea
                        value={profileDraft.weakTopics}
                        onChange={(e) => setProfileDraft({ ...profileDraft, weakTopics: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none"
                        rows={3}
                        placeholder="לדוגמה: שברים, מערכת צירים"
                      />
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button
                        onClick={saveProfile}
                        className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black py-3 rounded-xl transition-all cursor-pointer"
                      >
                        💾 שמירה
                      </button>
                      <button
                        onClick={() => setShowProfileForm(false)}
                        className="px-6 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-bold py-3 rounded-xl transition-all cursor-pointer"
                      >
                        ביטול
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ================================================ */}
              {/* סקשן: רצף ימים */}
              {/* ================================================ */}
              <div className="bg-white/[0.03] border border-orange-500/20 rounded-[1.75rem] p-5 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-base flame-flicker">🔥</span>
                  <span className="text-xs uppercase text-orange-300 font-bold tracking-wide">רצף ימים</span>
                </div>
                {(() => {
                  // מד מסתורי: לא חושף את מספר הימים, רק מתמלא ככל שמתקרבים לבונוס
                  // אחרי שהבונוס נוצל (בכפולה של 7) המד מתאפס מיד, ולא רק למחרת. למחרת הוא מתחיל להתמלא שוב
                  const bonusClaimedNow = dayStreak > 0 && dayStreak % STREAK_BONUS_EVERY === 0 && streakBonusMarker === dayStreak;
                  const prog = dayStreak <= 0 || bonusClaimedNow ? 0 : (((dayStreak - 1) % STREAK_BONUS_EVERY) + 1) / STREAK_BONUS_EVERY;
                  const len = Math.PI * 54;
                  const arc = 'M124 70 A54 54 0 0 0 16 70';
                  return (
                    <div className="flex items-center justify-between gap-4">
                      <style>{`
                        @keyframes mysGlow { 0%,100% { opacity: 0.75; text-shadow: 0 0 8px rgba(168,85,247,0.6); } 50% { opacity: 1; text-shadow: 0 0 18px rgba(249,115,22,0.95); } }
                        .mys-q { animation: mysGlow 2.2s ease-in-out infinite; }
                        @media (prefers-reduced-motion: reduce) { .mys-q { animation: none; } }
                      `}</style>
                      <div data-tour="streak-gauge" className="relative shrink-0" style={{ width: 150, height: 88 }}>
                        <svg viewBox="0 0 140 80" className="w-full h-full overflow-visible" aria-hidden="true">
                          <defs>
                            <linearGradient id="mysGrad" x1="1" y1="0" x2="0" y2="0">
                              <stop offset="0%" stopColor="#f97316" />
                              <stop offset="100%" stopColor="#a855f7" />
                            </linearGradient>
                          </defs>
                          <path d={arc} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" strokeLinecap="round" />
                          <path d={arc} fill="none" stroke="url(#mysGrad)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${len * prog} ${len}`} style={{ filter: 'drop-shadow(0 0 6px rgba(249,115,22,0.7))', transition: 'stroke-dasharray 0.8s ease' }} />
                        </svg>
                        <div className="mys-q absolute inset-x-0 bottom-0 text-center font-black text-3xl tracking-widest" style={{ color: '#fff' }}>???</div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-black text-lg" style={{ color: "#ffffff" }}>המד המסתורי</div>
                        <div className="text-slate-400 text-xs mt-0.5">משהו מיוחד מחכה כשהמד יתמלא... 👀</div>
                        <div className="text-slate-500 text-xs mt-1">תרגל/י בכל יום כדי להמשיך להתקדם</div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* ================================================ */}
              {/* סקשן: תגים / הישגים */}
              {/* ================================================ */}
              <div className="bg-white/[0.03] border border-white/10 rounded-[1.75rem] p-5 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-5 h-5 text-cyan-400">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" /><path d="M12 13v4" /><path d="M8.5 21h7" /><path d="M10 17h4l.5 4h-5l.5-4Z" />
                    </svg>
                  </span>
                  <span className="text-xs uppercase text-cyan-400 font-bold tracking-wide">תגים והישגים (כל תג = תיבה מיוחדת: 900 עד 1,100 מטבעות)</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {BADGES.map((badge) => {
                    const isUnlocked = badge.isUnlocked;
                    return (
                      <div
                        key={badge.id}
                        title={badge.description}
                        className={`rounded-2xl p-3 text-center border transition-all ${
                          isUnlocked
                            ? 'bg-gradient-to-b from-slate-200/20 to-slate-400/10 border-cyan-400/40 shadow-[0_0_15px_rgba(34,211,238,0.15)]'
                            : 'bg-black/30 border-white/5 opacity-40 grayscale'
                        }`}
                      >
                        <div className={`w-7 h-7 mx-auto mb-1 ${isUnlocked ? 'text-cyan-300' : 'text-slate-500'}`}>{badge.icon}</div>
                        <div className="text-[11px] font-bold text-slate-200 leading-tight">{badge.title}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ================================================ */}
              {/* סקשן: קוד הזמנה לחברים */}
              {/* ================================================ */}
              <div className="bg-white/[0.03] border border-white/10 rounded-[1.75rem] p-5 md:p-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-base">🎁</span>
                  <span className="text-xs uppercase text-cyan-400 font-bold tracking-wide">קוד הזמנה לחברים</span>
                </div>
                <p className="text-slate-400 text-xs mb-4">שתפ/י עם חברים - כשהם נרשמים דרך הקוד שלך, שניכם מקבלים מטבעות בונוס!</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-center text-cyan-300 font-black tracking-widest text-sm">
                    {referralCode}
                  </div>
                  <button
                    onClick={copyReferralLink}
                    className="px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl transition-all cursor-pointer text-sm whitespace-nowrap"
                  >
                    {referralCopied ? '✓ הועתק!' : '📋 העתק קישור'}
                  </button>
                </div>
              </div>

              <div data-tour="collection" className="bg-gradient-to-b from-white/[0.05] to-transparent border border-white/10 rounded-[2rem] p-6 md:p-8">
                <div className="flex items-center justify-between gap-3 mb-1">
                  <h2 className="text-xl font-black" style={{ color: '#ffffff' }}>האוסף שלי</h2>
                  <span dir="ltr" className="text-cyan-300 font-black text-lg">{collectionOwned.length}/{COLLECTION_SYMBOLS.length}</span>
                </div>
                <p className="text-slate-400 text-xs leading-relaxed mb-3">
                  אספו את כל פעולות החשבון מתוך התיבות. ככל שהפעולה קודמת יותר בסדר פעולות החשבון, כך היא נדירה יותר. {collectionPrizeClaimed ? 'השלמתם את האוסף וקיבלתם את הפרס. 🏆' : `השלמת האוסף מזכה ב-${COLLECTION_PRIZE_COINS.toLocaleString('en-US')} מטבעות!`}
                </p>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-4">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all duration-700" style={{ width: `${(collectionOwned.length / COLLECTION_SYMBOLS.length) * 100}%` }} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {COLLECTION_SYMBOLS.map((sym) => {
                    const owned = collectionOwned.includes(sym.id);
                    const st = COLLECTION_RARITY_STYLE[sym.rarity];
                    return (
                      <div
                        key={sym.id}
                        className="rounded-2xl p-3 text-center border transition-all"
                        style={owned
                          ? { background: 'rgba(15,23,42,0.85)', borderColor: st.color, boxShadow: `0 0 22px ${st.glow}` }
                          : { background: 'rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.08)' }}
                      >
                        <div dir="ltr" className="text-3xl font-black h-10 flex items-center justify-center" style={{ color: owned ? st.color : '#334155' }}>{owned ? sym.glyph : '?'}</div>
                        <div className="text-xs font-black mt-1" style={{ color: owned ? '#fff' : '#64748b' }}>{owned ? sym.name : '???'}</div>
                        <div className="text-[10px] font-bold mt-0.5" style={{ color: owned ? st.color : '#475569' }}>{st.label}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-center gap-2 flex-wrap mt-4">
                  {COLLECTION_MILESTONES.map((r) => {
                    const done = collectionMilestones.includes(r);
                    const st = COLLECTION_RARITY_STYLE[r];
                    return (
                      <span key={r} className="text-[11px] font-black rounded-full px-3 py-1" style={{ color: done ? '#0f172a' : st.color, background: done ? st.color : 'transparent', border: `1px solid ${st.color}` }}>
                        {done ? '✓ ' : ''}{st.label}: {COLLECTION_RARITY_BONUS.toLocaleString('en-US')} מטבעות
                      </span>
                    );
                  })}
                </div>
                <p className="text-slate-500 text-[11px] mt-3 text-center">
                  סיכוי למצוא סמל בתיבה: ארד {COLLECTION_CHANCE_BY_TIER.bronze}% · כסף {COLLECTION_CHANCE_BY_TIER.silver}% · זהב {COLLECTION_CHANCE_BY_TIER.gold}% · יהלום {COLLECTION_CHANCE_BY_TIER.diamond}%
                </p>
              </div>

              <div className="bg-gradient-to-b from-white/[0.05] to-transparent border border-white/10 rounded-[2rem] p-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-white">צלילי האתר</h3>
                  <p className="text-slate-400 text-xs">צליל קטן בכל לחיצה על כפתור</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    TourAudio.unlock();
                    const next = !siteSoundOn;
                    TourAudio.setMuted(!next);
                    setSiteSoundOn(next);
                    if (next) TourAudio.pling();
                  }}
                  className={`shrink-0 px-4 py-2 rounded-xl border font-black text-sm cursor-pointer ${siteSoundOn ? 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-400/40 text-cyan-100' : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-300'}`}
                >
                  {siteSoundOn ? '🔊 פועל' : '🔇 כבוי'}
                </button>
              </div>

              {Haptics.supported() && (
                <div className="bg-gradient-to-b from-white/[0.05] to-transparent border border-white/10 rounded-[2rem] p-5 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-white">רטט בטלפון</h3>
                    <p className="text-slate-400 text-xs">רטט קצר בתשובה נכונה, בטעות ובפתיחת תיבות</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !hapticOn;
                      Haptics.setOn(next);
                      setHapticOn(next);
                      if (next) Haptics.buzz([30, 40, 30]);
                    }}
                    className={`shrink-0 px-4 py-2 rounded-xl border font-black text-sm cursor-pointer ${hapticOn ? 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-400/40 text-cyan-100' : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-300'}`}
                  >
                    {hapticOn ? '📳 פועל' : '📴 כבוי'}
                  </button>
                </div>
              )}

              <div className="bg-gradient-to-b from-white/[0.05] to-transparent border border-white/10 rounded-[2rem] p-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-white">סיור באתר</h3>
                  <p className="text-slate-400 text-xs">הרובוט מסביר שוב על כל חלקי האתר (בלי מטבעות)</p>
                </div>
                <button
                  type="button"
                  onClick={startTourReplay}
                  className="shrink-0 px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-100 font-black text-sm cursor-pointer"
                >
                  🤖 הצג שוב
                </button>
              </div>

              <div className="text-center pt-2">
                <p className="text-slate-500 text-xs mb-3">מחובר/ת כ-{supabaseUser?.email}</p>
                <button
                  onClick={() => supabase.auth.signOut()}
                  className="text-red-400 text-xs font-bold hover:underline cursor-pointer"
                >
                  התנתקות
                </button>
                <div className="mt-4 pt-3 border-t border-white/5">
                  <button
                    onClick={() => setCurrentView('legal')}
                    className="text-slate-500 text-xs hover:text-slate-300 hover:underline cursor-pointer"
                  >
                    מדיניות פרטיות ותנאי שימוש
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}