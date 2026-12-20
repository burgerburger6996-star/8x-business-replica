import { useEffect, useRef, useState } from 'react';
import { CREATORS, FAQS, TOOLS, FAN, byId } from './data.js';
import Scene, { T } from './scene.jsx';
import CreatorPage from './creator.jsx';
import { SnapChart, MorphDots, MorphBars } from './widgets.jsx';

/* ---------- shared bits ---------- */
export function Img({ c, className, alt }) {
  return <img className={className} src={c.src} alt={alt ?? c.name} loading="lazy"
    onError={(e) => { if (!e.currentTarget.src.endsWith(c.fallback)) e.currentTarget.src = c.fallback; }} />;
}
/* Dashboard images come from the live site. Offline, the gradient under
   them stays visible instead of a broken image. */
export function DashImg({ name, className = '' }) {
  return <span className={`dash-img ${className}`}>
    <img src={`https://8x.business/orchid/dash2/${name}.webp`} alt="" loading="lazy"
      onError={(e) => { e.currentTarget.style.display = 'none'; }} />
  </span>;
}
export function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.classList.add('in'); io.disconnect();
      /* The stagger delay is for the reveal only. Left in place it also
         delays every hover transition on the card, which reads as lag. */
      setTimeout(() => { el.style.transitionDelay = '0ms'; }, delay + 850);
    }, { threshold: 0.12, rootMargin: '0px 0px -12% 0px' });
    io.observe(el); return () => io.disconnect();
  }, [delay]);
  return <Tag ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>;
}
export const In = ({ s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="4.5" fill="#0A66C2"/><path fill="#fff" d="M6.9 9.6H4.2V19h2.7V9.6zM5.5 8.2a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM19.8 13.7c0-2.6-1.4-4.3-3.8-4.3-1.4 0-2.2.7-2.7 1.3V9.6H10.6V19h2.7v-5c0-1.2.6-2 1.7-2 1 0 1.6.7 1.6 2v5h2.7l.5-5.3z"/></svg>
);
export const Xg = ({ s = 15, dark = true }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">{dark && <rect width="24" height="24" rx="5" fill="#111"/>}<path fill={dark ? '#fff' : 'currentColor'} d="M17.2 4h2.5l-5.5 6.3L20.7 20h-5l-4-5.2L7.2 20H4.6l5.9-6.8L4 4h5.2l3.6 4.7L17.2 4zm-.9 14.4h1.4L8.4 5.5H6.9l9.4 12.9z"/></svg>
);
export const Plat = ({ p, s = 17 }) => p === 'X' ? <Xg s={s} /> : <In s={s} />;
export const Check = ({ s = 18 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#fff"/><path d="m8 12.5 2.6 2.6L16.2 9.4" stroke="#8B5CF6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
export const Logo = ({ mini }) => mini
  ? <span className="logo mini">8x</span>
  : <span className="logo" aria-label="8x Business"><span className="logo-8">8x</span><span className="logo-b">BUSINESS</span></span>;
export const CTAs = ({ className = '', variant = 'dark' }) => (
  <div className={`ctas ${className}`}>
    <a className={`btn ${variant === 'final' ? 'white' : 'dark'}`} href="#voices">Start a campaign</a>
    <a className={`btn ${variant === 'dark' ? 'white' : 'glass-btn'}`} href="#run">Book a call</a>
  </div>
);
export const Avatars = ({ ids, sm }) => (
  <span className="stack">{ids.map(id => <Img key={id} c={byId[id]} className={`avatar ${sm ? 'sm' : ''}`} />)}</span>
);

/* Dotted charts. The original draws its lines and areas as dots rather
   than strokes, so every chart on the page goes through here. */
function curveAt(pts, t) {
  const x = Math.min(0.9999, Math.max(0, t)) * (pts.length - 1);
  const i = Math.floor(x), f = x - i;
  const s = (1 - Math.cos(f * Math.PI)) / 2;
  return pts[i] + (pts[Math.min(pts.length - 1, i + 1)] - pts[i]) * s;
}
export function DottedChart({ w = 340, h = 110, pts, area = true, colour = '#8B5CF6', peak, className = '' }) {
  const dots = [];
  const step = w / Math.round(w / 10);
  for (let x = 4; x <= w - 4; x += step) {
    const y = curveAt(pts, x / w) * h;
    if (area) for (let yy = y + 13; yy < h - 2; yy += 12)
      dots.push(<circle key={`a${x}-${yy}`} cx={x} cy={yy} r="2.1" fill={colour} opacity={Math.max(0.08, 0.42 - (yy - y) / h * 0.5)} />);
    dots.push(<circle key={`l${x}`} cx={x} cy={y} r="3" fill={colour} />);
  }
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`dotted ${className}`} aria-hidden="true">
      {dots}
      {peak && <circle cx={peak[0] * w} cy={curveAt(pts, peak[0]) * h} r="7.5" fill={colour} stroke="#fff" strokeWidth="3.5" />}
    </svg>
  );
}
export const CLICK_PTS = [0.86, 0.82, 0.76, 0.79, 0.62, 0.38, 0.18, 0.27, 0.22, 0.14, 0.10];

/* ---------- header ---------- */
const ICONS = [
  'M4 12h16M13 5l7 7-7 7', 'M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z',
  'M6 3h9l4 4v14H6zM15 3v4h4', 'M4 20V10M10 20V4M16 20v-8M21 20H3',
  'M4 20V8l8-5 8 5v12M9 20v-6h6v6', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  'M12 3v18M6 8c0-2 3-3 6-3s6 1 6 3-2 3-6 4-6 2-6 4 3 3 6 3 6-1 6-3',
];
const FOR_BRANDS = [
  ['LinkedIn influencer marketing', 'How to choose creators and what a post costs'],
  ['B2B influencer marketing', 'Why B2B buyers trust creators'],
  ['LinkedIn creator marketplace', 'How brands and creators meet on 8x'],
  ['SaaS influencer marketing', 'Launches and founder posts, tracked to signups'],
  ['X influencer marketing', 'Sponsored posts from people your buyers follow'],
  ['B2B LinkedIn marketing', 'The four ways to reach buyers on LinkedIn'],
];
const TOOL_DESC = ['Bold, italic and lists for your posts', 'A rough idea in, one strong post out', 'By impressions and by followers', 'Likes, replies, reposts and views', 'The best-known accounts following you on X', 'Your year on X, added up', "A creator's rate as cost per thousand views", 'Your company page beside three rivals', 'Your profile, minus the flattery', 'Your year on LinkedIn as a deck of cards'];
function MenuRow({ t, d, i = 0 }) {
  return <a className="menu-row" href="#steps"><span className="menu-ico"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d={ICONS[i % ICONS.length]} stroke="#8B5CF6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span><b>{t}</b><small>{d}</small></span></a>;
}
export function Header({ page = 'brands' }) {
  const [open, setOpen] = useState(null);
  return (
    <header className="header">
      <a href="/" className="h-logo"><Logo /></a>
      <nav className="glass switch" aria-label="Switch side">
        <a className={page === 'brands' ? 'on' : ''} href="/">For brands</a>
        <a className={page === 'creator' ? 'on' : ''} href="/creator">For creators</a>
      </nav>
      <nav className="glass main-nav" aria-label="Main" onMouseLeave={() => setOpen(null)}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(null); }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null); }}>
        {['Platform', 'Resources'].map(m => (
          <button key={m} className={open === m ? 'on' : ''} aria-expanded={open === m} aria-haspopup="true"
            onMouseEnter={() => setOpen(m)} onFocus={() => setOpen(m)} onClick={() => setOpen(open === m ? null : m)}>
            {m}<svg className="chev" width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/></svg>
          </button>
        ))}
        {open === 'Platform' && (
          <div className="dropdown wide">
            <p className="menu-label">For brands</p>
            <div className="menu-grid">{FOR_BRANDS.map(([t, d], i) => <MenuRow key={t} t={t} d={d} i={i} />)}</div>
            <p className="menu-label">For creators</p>
            <div className="menu-grid"><MenuRow t="Get paid to post on X" d="Land B2B deals and get paid from escrow" i={6} /></div>
          </div>
        )}
        {open === 'Resources' && (
          <div className="dropdown wide tall">
            <p className="menu-label">Free tools</p>
            <div className="menu-grid">{TOOLS.map((t, i) => <MenuRow key={t} t={t} d={TOOL_DESC[i]} i={i} />)}</div>
            <p className="menu-label">Compare</p>
            <div className="menu-grid"><MenuRow t="8x vs Naano" d="Two B2B creator marketplaces side by side" i={1} /></div>
            <p className="menu-label">Read</p>
            <div className="menu-grid">
              <MenuRow t="Blog" d="What works on LinkedIn, from 8.3M posts" i={2} />
              <MenuRow t="Case studies" d="Creator campaigns, with what each one did" i={3} />
            </div>
          </div>
        )}
      </nav>
      <div className="h-right">
        <a className="login" href="#top">Log in</a>
        {page === 'brands'
          ? <><a className="btn white sm" href="#run">Book a call</a>
              <a className="btn dark sm" href="#voices">Start a campaign</a></>
          : <a className="btn dark sm" href="#rate">Join as a creator</a>}
      </div>
    </header>
  );
}

/* ---------- the glass ring, shared by the hero and the steps ---------- */
const SLAB_ICONS = {
  calendar: <><rect x="4" y="6" width="16" height="15" rx="3"/><path d="M4 11h16M8.5 3.5V7M15.5 3.5V7M8.5 15.5l2.4 2.4L15.5 13"/></>,
  people: <><circle cx="9" cy="8.5" r="3.6"/><path d="M3 20c.8-3.6 3.2-5.4 6-5.4s5.2 1.8 6 5.4M16 5.6a3.6 3.6 0 0 1 0 5.8M18.4 15c1.5.8 2.5 2.4 2.9 5"/></>,
  doc: <><path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14.5 3v4.5H19M9 12.5h6.5M9 16.5h6.5"/></>,
  plane: <><path d="M21 3 10.2 13.8M21 3l-6.8 18-3.9-7.2L3 9.8z"/></>,
  bars: <><path d="M4 20h16M7 20v-6M12 20V9M17 20v-9"/></>,
};
export function SlabIcon({ kind }) {
  if (kind === 'x') return <span className="slab-ico black"><Xg s={20} dark={false} /></span>;
  if (kind === 'tick') return <span className="slab-ico lime"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="m5 13 4.5 4.5L19 7.5" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg></span>;
  return (
    <span className={`slab-ico ${kind === 'plane' ? 'orange' : 'violet'}`}>
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{SLAB_ICONS[kind]}</svg>
    </span>
  );
}
/* ---------- steps ---------- */
export function StepCard({ n }) {
  if (n === 0) return (
    <div className="card step-card">
      <div className="sc-head"><span><small>Brief</small><b>Northwind Analytics</b></span><span className="chips"><i><In s={15} /> LinkedIn</i><i><Xg s={15} /> X</i></span></div>
      {[['Product', 'Board-ready reports in one click'], ['For', 'Finance leads at Series B to D companies'], ['Goal', 'Demo requests'], ['Goes live', 'Tue 12 May']].map(([k, v]) => <div className="kv" key={k}><span>{k}</span><b className={k === 'Goes live' ? 'mono' : ''}>{v}</b></div>)}
      <div className="sc-foot"><Avatars ids={['riya', 'daniel', 'helen']} /> Sent to 3 creators</div>
    </div>);
  if (n === 1) return (
    <div className="card step-card rows">
      {[['riya', '41K', '$480', true], ['daniel', '28K', '$360', false], ['helen', '63K', '$420', false]].map(([id, f, p, b]) => { const c = byId[id]; return (
        <div className="person-row" key={id}><Img c={c} className="avatar lg" /><span className="grow"><b>{c.name}</b><small>{c.role}</small></span><Plat p={c.platform} /><span className="num mono">{f}</span><span className="num mono">{p}</span><span className={b ? 'pill lime' : 'pill dark'}>{b ? 'Booked' : 'Book'}</span></div>); })}
    </div>);
  if (n === 2) return (
    <div className="card step-card">
      <div className="person-row"><Img c={byId.riya} className="avatar lg" /><span className="grow"><b>Riya Menon</b><small>Draft for Northwind · LinkedIn</small></span><In /></div>
      <p className="draft">Board meetings used to cost me a weekend of spreadsheets. Last quarter the whole pack came out of one export, and finance finally left on time.</p>
      <div className="sc-actions"><span className="btn outline sm">Ask for a change</span><span className="btn dark sm">Approve</span><span className="approved"><i>✓</i> Approved</span></div>
    </div>);
  if (n === 3) return (
    <div className="stack-cards">
      <div className="card step-card"><div className="person-row"><Img c={byId.riya} className="avatar lg" /><span className="grow"><b>Riya Menon</b><small>Founder, fintech · <span className="mono">9:00</span></small></span><In /></div><p className="draft">Board meetings used to cost me a weekend of spreadsheets. Here is what changed.</p><div className="post-meta"><span>Paid partnership</span><span className="mono">2,140 reactions · 186 comments</span></div></div>
      <div className="card step-card"><div className="person-row"><Img c={byId.helen} className="avatar lg" /><span className="grow"><b>Helen Park</b><small>@helenpark · <span className="mono">12:30</span></small></span><Xg /></div><p className="draft">Our finance team stopped building board decks by hand. What replaced them:</p><div className="post-meta"><span>Paid partnership</span></div></div>
    </div>);
  return (
    <><div className="stat-cards">
      {[['Link clicks', '1,284', '+18%', CLICK_PTS], ['People reached', '48,210', '+12%', [0.8, 0.72, 0.66, 0.58, 0.44, 0.34, 0.24, 0.16]], ['Demo requests', '37', '+9', [0.84, 0.7, 0.78, 0.55, 0.62, 0.4, 0.3, 0.12]]].map(([k, v, d, pts]) => (
        <div className="card stat-card" key={k}>
          <small>{k}</small><b>{v}</b><span className="delta mono">{d}</span>
          <DottedChart w={150} h={52} pts={pts} />
        </div>))}
    </div><CTAs className="step-ctas" /></>
  );
}
export const STEPS = [
  ['Brief', 'Send one brief.', 'Say what you sell and who it is for. Each creator writes the post in their own words.'],
  ['Pick', 'Pick the voices.', 'Founders, operators and experts, sorted by the buyers they reach. Book the ones your customers already follow.'],
  ['Approve', 'Approve every draft.', 'You read every post before it goes out. Ask for a change, or sign it off.'],
  ['Live', 'Live on LinkedIn and X.', 'Posted from their own account, to their own audience, at the time you agreed.'],
  ['Results', 'See what it did.', 'Clicks, reach and demo requests, counted for every creator and every post.'],
];
/* Eight slabs, 45 degrees apart. The original ring also carries two
   tall creator photos and a city tile; the user asked for that kind of
   photo gone, since the tall shape breaks the wide glass rhythm, and
   one text tag takes their place. Five of the slabs carry a step, the
   rest sweep past the camera during the dolly. */
const BRAND_SCENE = {
  badge: 'B2B creators on LinkedIn and X',
  headline: 'The voices buyers trust.',
  brands: true,
  /* Minus 18 degrees: Booked and +48K reach flank the front low, below
     her chin, the chart sits out on her right at cheek height, and
     nothing parks centre front across her face at load. */
  offset: -18 * Math.PI / 180,
  /* Centred on her face: nose about x1000, cheeks y545, chin y715,
     hair top y255. The front card crosses below her chin and the back
     cards pass behind her hair. */
  orbit: { cx: 1000, cy: 552, rx: 470, ry: 225, rz: 110, mobileCy: 0.610 },
  portrait: { src: `${import.meta.env.BASE_URL}generated/hero.webp`, x: 712, y: 252, w: 562 },
  /* Phone frame: width x viewport width, top x viewport height. */
  mobilePortrait: { w: 1.10, top: 0.29 },
  ctas: [['Start a campaign', '#voices'], ['Book a call', '#run']],
  railTitle: 'How a campaign runs',
  sample: 'Sample campaign',
  slabs: [
    T('booked', 'calendar', 'Booked', 'Creator confirmed', { step: 1 }),
    T('reach', 'people', '+48K reach', 'This week'),
    { id: 'chart', kind: 'chart', w: 382, h: 262, step: 4, label: 'Link clicks, this week', big: '1,284', delta: '+18%',
      foot: ['12 May', 'Thu 14 May · 312 clicks', '18 May'],
      stats: [['People reached', '48,210'], ['Demo requests', '37'], ['Posts live', '3']] },
    T('liveX', 'x', 'Live on X', 'Posted at 12:30'),
    T('liveLI', 'plane', 'Live on LinkedIn', 'Posted at 9:00', { step: 3 }),
    T('demos', 'bars', '37 demo requests', 'From 3 posts live'),
    T('approved', 'tick', 'Approved', 'Draft signed off', { step: 2 }),
    T('brief', 'doc', 'Brief sent', 'One product, their words', { step: 0 }),
  ],
  steps: STEPS.map(([rail, h, intro], i) => ({ rail, h, intro, card: <StepCard n={i} /> })),
};

/* ---------- voices ---------- */
function Voices() {
  const [filter, setFilter] = useState('All');
  const [saved, setSaved] = useState(new Set());
  /* The review found the filter reflowing instantly. The grid used to be
     keyed by filter, which remounted every card and replayed the 800ms
     reveal on each click. Cards reveal once on scroll, then filtering
     just reflows them. */
  const [touched, setTouched] = useState(false);
  const pick = (f) => { setTouched(true); setFilter(f); };
  const shown = CREATORS.filter(c => filter === 'All' || c.cat === filter || c.platform === filter);
  const toggle = (id) => setSaved(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <section className="section voices" id="voices">
      <div className="section-head">
        <Reveal><h2 className="display h2">Meet the voices.</h2>
          <div className="filters glass" role="group" aria-label="Filter creators">
            {['All', 'Founders', 'Operators', 'Experts', 'LinkedIn', 'X'].map(f => (
              <button key={f} aria-pressed={filter === f} className={filter === f ? 'on' : ''} onClick={() => pick(f)}>
                {f === 'LinkedIn' ? <><In s={16} /> LinkedIn</> : f === 'X' ? <><Xg s={16} /> X</> : f}
              </button>))}
          </div>
        </Reveal>
        <Reveal delay={100}><p className="intro right-intro">Founders, operators and experts your buyers already follow. We vet every one and check every audience.</p></Reveal>
      </div>
      <div className="voices-grid">
        {shown.map((c, i) => (
          <Reveal as="article" key={c.id} className={`voice-card ${touched ? 'in instant' : ''}`} delay={touched ? 0 : (i % 4) * 80}>
            <Img c={c} className="voice-photo" />
            <span className="reach">{c.reach}</span>
            <button className={`save ${saved.has(c.id) ? 'saved' : ''}`} aria-label={`Save ${c.name}`} aria-pressed={saved.has(c.id)} onClick={() => toggle(c.id)}>
              <svg width="17" height="17" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z" fill={saved.has(c.id) ? '#fff' : 'none'} stroke="#fff" strokeWidth="1.8" strokeLinejoin="round"/></svg>
            </button>
            <div className="voice-info">
              <h3>{c.name}</h3><p>{c.role} · {c.loc}</p>
              <div className="voice-foot">
                <span><b className="mono">{c.followers}</b> <Plat p={c.platform} s={15} /><small>followers</small></span>
                <span><b className="mono">{c.price}</b><small>Per post</small></span>
                <span className="voice-actions"><a className="book" href="#run">Book</a>
                <button className="add" aria-label={`Add ${c.name} to a list`}><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 6h11M4 12h11M4 18h7M18 15v6M15 18h6" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg></button></span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <a className="btn white centre-btn" href="#voices">Browse all creators</a>
      <p className="sample">Sample creators and figures</p>
    </section>
  );
}

/* ---------- dashboard ---------- */
export function DotCircle() {
  const dots = [], R = 96, step = 11.5;
  for (let y = -R; y <= R; y += step) for (let x = -R; x <= R; x += step) {
    const jx = x + ((Math.round(y / step) % 2) ? step / 2 : 0);
    const r = Math.hypot(jx, y);
    if (r > R) continue;
    const frac = (Math.atan2(y, jx) + Math.PI) / (Math.PI * 2);
    const colour = frac < 0.55 ? '#8B5CF6' : frac < 0.84 ? '#B49CF5' : '#D8C9FA';
    dots.push(<circle key={`${x}-${y}`} cx={105 + jx} cy={105 + y} r={2.4 + (1 - r / R) * 1.1} fill={colour} />);
  }
  return <svg viewBox="0 0 210 210" className="dot-circle" aria-hidden="true">{dots}</svg>;
}
function Dashboard() {
  const campaigns = [['Board reports launch', '3 creators', 'Live', 'lime', 'launch'], ['CFO roundtable', '2 creators', 'Approved', 'lav', 'roundtable'], ['Q3 benchmark', '4 creators', 'Briefed', 'grey', 'benchmark']];
  return (
    <section className="section" id="counted">
      <div className="section-head">
        <Reveal><h2 className="display h2 big">Every post, counted.</h2></Reveal>
        <Reveal delay={100}><p className="intro right-intro">Clicks, reach and demo requests, for every creator and every post, in one place.</p></Reveal>
      </div>
      <Reveal className="dash">
        <div className="dash-top">
          <Logo mini />
          <span className="dash-pill">Campaigns</span>
          <span className="dash-icons">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/><path d="m16.5 16.5 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6zM10 20a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          </span>
          <span className="dash-date mono">Mon 18 May</span>
          <Img c={byId.sofia} className="avatar" />
        </div>
        <div className="dash-hero">
          <DashImg name="launch" className="dash-hero-img" />
          <div className="dash-hero-in">
            <span className="pill lime">Live</span>
            <small>Northwind Analytics</small>
            <h3>Board reports launch</h3>
            <span className="dash-hero-people"><Avatars ids={['riya', 'daniel', 'helen']} /> 3 creators</span>
            <div className="kpis">
              {[['Link clicks', '1,284', '+18%'], ['People reached', '48,210', '+12%'], ['Demo requests', '37', '+9'], ['Posts live', '3', 'On time']].map(([k, v, d]) => (
                <div key={k}><small>{k}</small><span><b>{v}</b><span className="delta mono">{d}</span></span></div>))}
            </div>
          </div>
        </div>
        <div className="dash-grid">
          <div className="dash-card chart-card">
            <div className="dc-head"><span><small className="dc-eyebrow">Reports</small><b>Link clicks, this week</b></span><span className="chip">Weekly</span></div>
            <SnapChart def={2} days={[
              { label: 'Tue 12 May', short: '12 May', v: 142 },
              { label: 'Wed 13 May', short: '13 May', v: 186 },
              { label: 'Thu 14 May', short: '14 May', v: 312, note: "Riya's post took off" },
              { label: 'Fri 15 May', short: '15 May', v: 248 },
              { label: 'Sat 16 May', short: '16 May', v: 150 },
              { label: 'Sun 17 May', short: '17 May', v: 110 },
              { label: 'Mon 18 May', short: '18 May', v: 136 },
            ]} />
          </div>
          <div className="dash-card clicks-card">
            <div className="dc-head"><b>Clicks by creator</b><span className="mono">Total 1,284</span></div>
            <div className="tiles">
              {[['riya', 612], ['daniel', 384], ['helen', 288]].map(([id, v]) => (
                <div className="tile" key={id}>
                  <Img c={byId[id]} />
                  <span>{byId[id].name.split(' ')[0]}</span>
                  <b className="mono">{v}</b>
                  <i><em style={{ width: `${v / 612 * 100}%` }} /></i>
                </div>))}
            </div>
          </div>
          {/* The screenshot puts Who it reached, Demo requests and
              Campaigns across the bottom as three roughly square cards.
              Demo requests used to sit in the wide chart column, which
              stretched the dotted wave into a panorama the original
              never has. */}
          <div className="dash-card">
            <div className="dc-head"><b>Who it reached</b><span className="mono">1 dot ≈ 100 people</span></div>
            <div className="reached">
              <MorphDots tip={['Finance leads', '26,400 people']} />
              <ul>
                {[['Finance leads', '26,400', '#8B5CF6'], ['Founders', '14,210', '#B49CF5'], ['Operators', '7,600', '#D8C9FA']].map(([k, v, c]) => (
                  <li key={k}><i style={{ background: c }} /><span>{k}</span><b className="mono">{v}</b></li>))}
              </ul>
            </div>
          </div>
          <div className="dash-card demo">
            <div className="dc-head"><span><b>Demo requests</b><small>This week</small></span><b className="big-num">37 <span className="delta mono">+9</span></b></div>
            <MorphBars values={[3, 4, 5, 4, 6, 6, 9]} />
            <div className="wave-labels mono">
              {[3, 4, 5, 4, 6, 6, 9].map((v, i) => <span key={i}><b>{v}</b><small>{'TWT FSSM'.replace(' ', '')[i]}</small></span>)}
            </div>
          </div>
          <div className="dash-card camps-card">
            <div className="dc-head"><b>Campaigns</b></div>
            <div className="camp-list">
              {campaigns.map(([t, n, st, cls, img]) => (
                <div className="camp-tile" key={t}>
                  <DashImg name={img} className="camp-img" />
                  <span className={`pill ${cls}`}>{st}</span>
                  <span className="camp-in"><b>{t}</b><small>{n}</small></span>
                </div>))}
            </div>
          </div>
        </div>
      </Reveal>
      <p className="sample">Sample campaign, creators and figures</p>
    </section>
  );
}

/* ---------- run it ---------- */
function RunIt() {
  const card = (dark, eye, h, copy, items, cta, people) => (
    <Reveal className={`run-card ${dark ? 'indigo tilt-r' : 'lavender tilt-l'}`}>
      <div className="run-in">
        <div className="run-top">
          <span className={dark ? 'glass eye-pill' : 'lav eye-pill'}>{eye}</span>
          <Avatars ids={people} />
        </div>
        <h3 className="display card-h">{h}</h3><p>{copy}</p>
        <ul>{items.map(t => <li key={t}><Check />{t}</li>)}</ul>
        <a className={`btn ${dark ? 'white' : 'dark'}`} href="#voices">{cta}</a>
      </div>
    </Reveal>
  );
  return (
    <section className="section" id="run">
      <Reveal><h2 className="display h2">Run it yourself.<br/>Or let us.</h2></Reveal>
      <div className="run-grid">
        {card(false, 'Self serve', 'You run it.', 'Pick the creators, send the brief and sign off every post yourself.',
          ['Browse and book creators on LinkedIn and X', 'One brief, written once, sent to every creator', 'Approve every draft before it goes live', 'Clicks, reach and demo requests for every post'], 'Start a campaign', ['riya', 'daniel', 'helen'])}
        {card(true, 'Managed campaigns', 'We run it.', 'Tell us who you want to reach. We handle the rest, and you still sign off every post.',
          ['Everything in self serve', 'We shortlist the creators your buyers follow', 'We write the brief with you and work with every creator', 'We schedule the posts and report on what they did'], 'Book a call', ['riya', 'daniel', 'helen', 'sofia', 'amara'])}
      </div>
    </section>
  );
}

/* ---------- faq, with the six verified left visuals ---------- */
export function FaqVisual({ n }) {
  if (n === 0) return (
    <div className="faq-vis photo-vis">
      <Img c={byId.daniel} className="faq-photo" />
      <span className="reach faq-reach">Reaches RevOps teams</span>
      <div className="faq-glass-post">
        <div className="person-row light"><Img c={byId.daniel} className="avatar" /><span className="grow"><b>Daniel Okafor</b><small>Head of RevOps</small></span><In /></div>
        <p>RevOps shouldn't rebuild the board pack every quarter. Ours comes out of one export now.</p>
        <small>Paid partnership</small>
      </div>
    </div>);
  if (n === 1) return (
    <div className="faq-vis pale-vis">
      <div className="faq-post-card">
        <div className="person-row"><Img c={byId.riya} className="avatar" /><span className="grow"><b>Riya Menon</b><small>Founder, fintech · <span className="mono">9:00</span></small></span><In /></div>
        <p className="draft">Board meetings used to cost me a weekend of spreadsheets. Last quarter the whole pack came out of one export, and finance finally left on time. Here is what changed.</p>
        <div className="post-meta"><span>Paid partnership</span><span className="mono">2,140 reactions · 186 comments</span></div>
      </div>
    </div>);
  if (n === 2) return (
    <div className="faq-vis dark-vis">
      <div className="faq-draft-card">
        <div className="person-row light"><Img c={byId.riya} className="avatar" /><span className="grow"><b>Riya Menon</b><small>Draft for Northwind · LinkedIn</small></span><span className="pill lime">Draft</span></div>
        <p>Board meetings used to cost me <s>two days</s> <mark>a weekend</mark> of spreadsheets. Last quarter the whole pack came out of one export, and finance finally left on time.</p>
        <div className="sc-actions"><span className="btn glass-btn sm">Ask for a change</span><span className="approved"><i>✓</i> Approved</span></div>
      </div>
    </div>);
  if (n === 3) return (
    <div className="faq-vis photo-vis">
      <Img c={byId.helen} className="faq-photo" />
      <span className="reach faq-reach">Reaches data teams</span>
      <div className="faq-caption">
        <span><b>Helen Park</b><small>Data lead · US</small></span>
        <span className="price-chip"><b className="mono">~$420</b><small>Per post</small></span>
      </div>
    </div>);
  if (n === 4) return (
    <div className="faq-vis pale-vis">
      <div className="faq-post-card">
        <div className="sc-head"><span><small>Brief</small><b>Northwind Analytics</b></span><span className="chips"><i><In s={15} /> LinkedIn</i><i><Xg s={15} /> X</i></span></div>
        {[['Product', 'Board-ready reports in one click'], ['For', 'Finance leads at Series B to D companies'], ['Goal', 'Demo requests'], ['Goes live', 'Tue 12 May']].map(([k, v]) => <div className="kv" key={k}><span>{k}</span><b className={k === 'Goes live' ? 'mono' : ''}>{v}</b></div>)}
        <div className="sc-foot"><Avatars ids={['riya', 'daniel', 'helen']} sm /> Sent to 3 creators</div>
      </div>
    </div>);
  return (
    <div className="faq-vis split-vis">
      <div className="split-half pale">
        <span className="lav eye-pill">Self serve</span>
        <h4 className="display">You run it.</h4>
        <p>Pick the creators, send the brief and sign off every post yourself.</p>
        <Avatars ids={['riya', 'daniel', 'helen']} sm />
      </div>
      <div className="split-half indigo">
        <span className="glass eye-pill">Managed campaigns</span>
        <h4 className="display">We run it.</h4>
        <p>Tell us who you want to reach. We handle the rest, and you still sign off every post.</p>
        <Avatars ids={['riya', 'daniel', 'helen', 'sofia', 'amara']} sm />
      </div>
    </div>);
}
export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="section faq" id="faq">
      <Reveal><h2 className="display h2">Before you book.</h2></Reveal>
      <div className="faq-grid">
        <Reveal className="faq-card">
          {FAQS.map((f, i) => (
            <div key={f.q} className={`faq-face ${open === i ? 'on' : ''}`}><FaqVisual n={i} /></div>))}
        </Reveal>
        <div className="accordion">
          {FAQS.map((f, i) => (
            <div key={f.q} className={`acc ${open === i ? 'open' : ''}`}>
              <button aria-expanded={open === i} onClick={() => setOpen(i)}>{f.q}
                <span className="acc-icon" aria-hidden="true">{open === i ? '×' : '+'}</span>
              </button>
              <div className="acc-body"><p>{f.a}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- two sides, final, footer ---------- */
export function Sides() {
  return (
    <section className="section sides" id="sides">
      <Reveal><h2 className="display h2 big">Two sides. One post.</h2>
      <p className="intro">Join as a brand to book creators, or as a creator to get booked.</p></Reveal>
      <div className="sides-grid">
        <Reveal className="side dark-card tilt-l">
          <span className="glass eye-pill">For brands</span>
          <h3 className="display card-h">Book the voices.</h3>
          {['riya', 'daniel', 'helen'].map(id => { const c = byId[id]; return <div className="person-row light" key={id}><Img c={c} className="avatar lg" /><span className="grow"><b>{c.name}</b><small>{c.role}</small></span><span className="pill lime">Booked</span></div>; })}
          <p>Choose who your buyers already follow, and approve every post.</p>
          <a className="btn white" href="#voices">Start a campaign</a>
        </Reveal>
        <Reveal className="centre-post" delay={120}>
          <div className="person-row"><Img c={byId.riya} className="avatar lg" /><span className="grow"><b>Riya Menon</b><small>Founder, fintech</small></span><In /></div>
          <p className="draft">Board meetings used to cost me a weekend of spreadsheets. Here is what changed.</p>
          <small className="paid">Paid partnership</small>
          <div className="centre-metric">
            <span className="centre-num"><b>1,284</b><span>Link clicks</span></span>
            <DottedChart w={360} h={86} pts={CLICK_PTS} peak={[0.62]} />
          </div>
          <small className="mono centre-foot">2,140 reactions · 186 comments</small>
        </Reveal>
        <Reveal className="side photo tilt-r" delay={200}>
          <Img c={byId.amara} className="run-photo" alt="" />
          <div className="run-in bottom">
            <span className="glass eye-pill">For creators</span>
            <span className="booked-chip"><i>✓</i> Booked by Northwind</span>
            <h3 className="display card-h">Get paid to post.</h3>
            <p>Write in your own words and share it from your own account.</p>
            <a className="btn white" href="/creator">Join as a creator</a>
          </div>
        </Reveal>
      </div>
      <p className="sample">Sample creators and figures</p>
    </section>
  );
}
export function Final({ h, sub, cta }) {
  return (
    <section className="final">
      <Reveal>
        <h2 className="display final-h">{h || <>Your buyers are<br/>already reading.</>}</h2>
        <p className="intro centre">{sub || 'Pick the creators they follow, send one brief and approve every post.'}</p>
        {cta || <CTAs className="centre-ctas" variant="final" />}
      </Reveal>
      <div className="fan">
        {FAN.map((id, i) => { const c = byId[id]; const d = i - 3.5; return (
          <Reveal key={id} className="fan-card" delay={i * 70}>
            <div style={{ '--r': `${d * 2.7}deg`, '--y': `${d * d * 7.5}px` }}>
              <Img c={c} /><span>{c.name}</span>
            </div>
          </Reveal>); })}
      </div>
    </section>
  );
}
export function Footer() {
  const cols = [
    ['8x', ['For brands', 'For creators', 'Book a call']],
    ['Free tools', TOOLS],
    ['Guides', ['LinkedIn influencer marketing', 'B2B influencer marketing', 'LinkedIn creator marketplace', 'SaaS influencer marketing', 'X influencer marketing', 'B2B LinkedIn marketing', 'Get paid to post on X']],
    ['Resources', ['Blog', 'Case studies', '8x vs Naano']],
    ['Company', ['About', 'Careers', 'Contact', 'Terms', 'Privacy', 'Data handling']],
  ];
  return (
    <footer>
      <div className="footer-grid">
        <Logo />
        {cols.map(([h, links]) => <nav key={h} aria-label={h}><h4>{h}</h4>{links.map(l => <a key={l} href="#top">{l}</a>)}</nav>)}
      </div>
      <div className="footer-bottom"><button>Your privacy choices</button><span>Sample creators and figures</span></div>
    </footer>
  );
}
export function BrandsPage() {
  return <><Header page="brands" /><main><Scene cfg={BRAND_SCENE} /><Voices /><Dashboard /><RunIt /><Faq /><Sides /><Final /></main><Footer /></>;
}
export default function App() {
  const creator = location.pathname.replace(/\/+$/, '') === '/creator';
  useEffect(() => {
    document.title = creator
      ? '8x: Get Paid to Post on LinkedIn and X'
      : '8x: Sponsor B2B Creator Posts on LinkedIn and X';
  }, [creator]);
  return <><div className="grain" />{creator ? <CreatorPage /> : <BrandsPage />}</>;
}
