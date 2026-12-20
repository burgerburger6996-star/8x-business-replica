import { useState } from 'react';
import Scene, { T } from './scene.jsx';
import { Header, Footer, Sides, Final, Reveal, Img, DashImg, In, Xg, Plat, Avatars, Logo, FaqVisual, DottedChart } from './App.jsx';
import { SnapChart, MorphDots, MorphBars } from './widgets.jsx';
import { byId } from './data.js';

/* /creator, a real separate page. Same scene, same ring, same dashboard
   widgets, with Karan in the hero and his side of the story. */
const KARAN = { name: 'Karan Mehta', src: 'https://8x.business/orchid/voices/karan-v4.webp',
  fallback: `${import.meta.env.BASE_URL}generated/hero-karan.webp` };
const KARAN_AV = { name: 'Karan Mehta', src: 'https://8x.business/orchid/three/a-karan.webp',
  fallback: `${import.meta.env.BASE_URL}generated/hero-karan.webp` };

function StepCardC({ n }) {
  if (n === 0) return (
    <div className="card step-card">
      <div className="person-row"><Img c={KARAN_AV} className="avatar lg" /><span className="grow"><b>Karan Mehta</b><small>Head of Finance, SaaS</small></span></div>
      <div className="kv"><span><In s={16} /> LinkedIn · <span className="mono">38K</span></span><span className="pill lime">Linked</span></div>
      <div className="kv"><span><Xg s={16} /> X · <span className="mono">21K</span></span><span className="pill lime">Linked</span></div>
      <div className="kv"><span>Reaches</span><b>Finance leads, founders</b></div>
      <div className="kv"><span>Rate per post</span><b className="mono">$480</b></div>
    </div>);
  if (n === 1) return (
    <div className="card step-card">
      <div className="sc-head"><span><small>New brief</small><b>Northwind Analytics</b></span><span className="chips"><i><In s={15} /> LinkedIn</i></span></div>
      <div className="kv"><span>Product</span><b>Board-ready reports in one click</b></div>
      <div className="kv"><span>Goes live</span><b className="mono">Tue 12 May</b></div>
      <div className="kv"><span>You earn</span><b className="mono">$480</b></div>
      <div className="sc-actions" style={{ marginTop: 18 }}><span className="btn outline sm">Pass</span><span className="btn dark sm">Accept</span><span className="approved"><i>✓</i> Accepted</span></div>
    </div>);
  if (n === 2) return (
    <div className="card step-card">
      <div className="person-row"><Img c={KARAN_AV} className="avatar lg" /><span className="grow"><b>Karan Mehta</b><small>Draft for Northwind · LinkedIn</small></span><In /></div>
      <p className="draft">I used to lose the last three days of every quarter to board slides. This time I did not, and I got my weekend back. Here is how.</p>
      <div className="sc-actions"><span className="btn outline sm">Sent to Northwind</span><span className="approved"><i>✓</i> Approved</span></div>
    </div>);
  if (n === 3) return (
    <div className="card step-card">
      <div className="person-row"><Img c={KARAN_AV} className="avatar lg" /><span className="grow"><b>Karan Mehta</b><small>Head of Finance, SaaS · <span className="mono">9:00</span></small></span><In /></div>
      <p className="draft">I used to lose the last three days of every quarter to board slides. This time I did not, and I got my weekend back.</p>
      <div className="post-meta"><span>Paid partnership</span><span className="mono">1,620 reactions · 94 comments</span></div>
    </div>);
  return (
    <><div className="stat-cards">
      {[['Earned this month', '$1,920', '+$480', [0.88, 0.84, 0.7, 0.72, 0.52, 0.4, 0.24, 0.12]], ['People reached', '32,760', '+14%', [0.8, 0.72, 0.66, 0.58, 0.44, 0.34, 0.24, 0.16]], ['Link clicks', '412', '+22%', [0.84, 0.7, 0.78, 0.55, 0.62, 0.4, 0.3, 0.12]]].map(([k, v, d, pts]) => (
        <div className="card stat-card" key={k}><small>{k}</small><b>{v}</b><span className="delta mono">{d}</span><DottedChart w={150} h={52} pts={pts} /></div>))}
    </div>
    <div className="ctas step-ctas"><a className="btn dark" href="#rate">Join as a creator</a></div></>
  );
}

const STEPS_C = [
  ['Join', 'Link your accounts.', 'Add LinkedIn and X and set your rate per post. We check your audience, so brands see who you reach.'],
  ['Briefs', 'Get the brief.', 'A brand books you and says what it sells and who it is for. Take the ones you would stand behind.'],
  ['Draft', 'Write it your way.', 'Your words, your story. The brand reads your draft and signs it off before anything goes out.'],
  ['Live', 'Post from your account.', 'It goes out on your own LinkedIn or X, to your own audience, at the time you agreed.'],
  ['Paid', 'Get paid.', 'What you earned and what each post did, all in one place.'],
];
const CREATOR_SCENE = {
  badge: 'For B2B creators on LinkedIn and X',
  headline: 'Get paid to post.',
  brands: false,
  /* Minus 18 degrees, matching brands: $480 paid and Accounts linked
     flank the front low, the earnings chart sits on his right at cheek
     height, and nothing parks centre front across his face. The
     portrait is sized so its bottom runs past the viewport, since this
     page has no brands bar to cut it. */
  offset: -18 * Math.PI / 180,
  /* Centred on his face, which sits larger and lower than Riya's: nose
     about x990, cheeks y560, chin y730, hair top y240. Slightly wider
     and taller orbit to match his head and shoulders. */
  orbit: { cx: 990, cy: 565, rx: 485, ry: 232, rz: 110, mobileCy: 0.640 },
  portrait: { src: `${import.meta.env.BASE_URL}generated/hero-karan.webp`, x: 668, y: 236, w: 648 },
  /* Phone frame: wider and lower than brands, since this cut-out is
     shorter and there is no brands bar to run it under. */
  mobilePortrait: { w: 1.24, top: 0.30 },
  ctas: [['Join as a creator', '#rate'], ['See how it works', '#steps']],
  railTitle: 'How you get paid',
  sample: 'Sample creator',
  slabs: [
    T('paid', 'tick', '$480 paid', 'Northwind Analytics'),
    T('linked', 'people', 'Accounts linked', 'LinkedIn and X', { step: 0 }),
    { id: 'earned', kind: 'chart', w: 382, h: 262, step: 4, label: 'Earned, this month', big: '$1,920', delta: '+$480',
      foot: ['1 May', 'Tue 12 May · $480', '30 May'],
      stats: [['People reached', '32,760'], ['Link clicks', '412'], ['Posts live', '4']] },
    T('liveX', 'x', 'Live on X', 'Posted at 12:30'),
    T('live', 'plane', 'Your post is live', 'Posted at 9:00', { step: 3 }),
    T('briefs', 'bars', '30 briefs received', 'Last 7 weeks'),
    T('approved', 'tick', 'Draft approved', 'Signed off by the brand', { step: 2 }),
    T('brief', 'doc', 'New brief', 'Northwind Analytics · $480', { step: 1 }),
  ],
  steps: STEPS_C.map(([rail, h, intro], i) => ({ rail, h, intro, card: <StepCardC n={i} /> })),
};

const BRANDS = [
  ['Northwind Analytics', 'launch', 'Board-ready reports', '$480', 'LinkedIn', 'Wants finance voices'],
  ['Halden Bank', 'roundtable', 'Business banking', '$520', 'LinkedIn', 'Wants founders'],
  ['Kestwick Labs', 'benchmark', 'Data pipelines', '$390', 'X', 'Wants data leads'],
  ['Pellion Cloud', 'pellion', 'Cloud cost tools', '$420', 'X', 'Wants engineers'],
  ['Ombra Health', 'ombra', 'Staff scheduling', '$360', 'LinkedIn', 'Wants people leaders'],
  ['Merrow Freight', 'merrow', 'Freight tracking', '$340', 'LinkedIn', 'Wants operators'],
  ['Corvane Legal', 'corvane', 'Contract review', '$450', 'LinkedIn', 'Wants legal voices'],
  ['Tallis Foods', 'tallis', 'Supplier software', '$300', 'X', 'Wants operators'],
];
function WhoBooks() {
  return (
    <section className="section voices" id="voices">
      <div className="section-head">
        <Reveal><h2 className="display h2">Who books you.</h2></Reveal>
        <Reveal delay={100}><p className="intro right-intro">B2B companies that want their buyers to hear it from someone they already read. Every brief says what it pays before you say yes.</p></Reveal>
      </div>
      <div className="voices-grid">
        {BRANDS.map(([name, img, what, pay, plat, wants], i) => (
          <Reveal as="article" key={name} className="voice-card brand-card" delay={(i % 4) * 80}>
            <DashImg name={img} className="voice-photo brand-photo" />
            <span className="reach">{wants}</span>
            <div className="voice-info">
              <h3>{name}</h3><p>{what}</p>
              <div className="voice-foot">
                <span><b className="mono">{pay}</b><small>Per post</small></span>
                <span className="plat-stat"><Plat p={plat} s={17} /><small>{plat}</small></span>
                <span className="voice-actions"><a className="book" href="#rate">Join</a></span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <a className="btn white centre-btn" href="#rate">Join as a creator</a>
      <p className="sample">Sample brands and rates</p>
    </section>
  );
}

function Earnings() {
  const posts = [['Cloud bill breakdown', 'Pellion Cloud', 'X'], ['Q3 data benchmark', 'Kestwick Labs', 'X'], ['Board reports launch', 'Northwind', 'LinkedIn']];
  return (
    <section className="section" id="counted">
      <div className="section-head">
        <Reveal><h2 className="display h2 big">Every post, paid.</h2></Reveal>
        <Reveal delay={100}><p className="intro right-intro">What each post earned, who read it and what it did.</p></Reveal>
      </div>
      <Reveal className="dash">
        <div className="dash-top">
          <Logo mini /><span className="dash-pill">Your dashboard</span>
          <span className="dash-date mono" style={{ marginLeft: 'auto' }}>Mon 18 May</span>
          <Img c={KARAN_AV} className="avatar" />
        </div>
        <div className="dash-grid">
          <div className="dash-card chart-card">
            <div className="dc-head"><span><small className="dc-eyebrow">Earnings</small><b>Earned, this month</b></span><b className="big-num">$1,920 <span className="delta mono">+$480</span></b></div>
            <SnapChart def={3} unit="" days={[
              { label: '1 May', v: 0, text: '$0' }, { label: '6 May', v: 480, text: '$480' },
              { label: '12 May', v: 960, text: '$960', note: 'Northwind paid' },
              { label: '15 May', v: 1440, text: '$1,440' }, { label: '21 May', v: 1440, text: '$1,440' },
              { label: '26 May', v: 1920, text: '$1,920' }, { label: '30 May', v: 1920, text: '$1,920' },
            ]} />
          </div>
          <div className="dash-side">
            <div className="dash-card karan-card">
              <Img c={KARAN} className="karan-photo" />
              <span className="reach">Reaches finance leads</span>
              <div className="karan-info">
                <b>Karan Mehta</b><small>Head of Finance, SaaS</small>
                <span><span className="mono">38K</span> followers · <span className="mono">$480</span> per post</span>
              </div>
            </div>
            <div className="kpis creator-kpis">
              {[['People reached', '32,760', '+14%'], ['Link clicks', '412', '+22%'], ['Posts live', '4', 'On time'], ['Brands', '4', '']].map(([k, v, d]) => (
                <div key={k}><small>{k}</small><span><b>{v}</b><span className="delta mono">{d}</span></span></div>))}
            </div>
          </div>
          <div className="dash-card">
            <div className="dc-head"><b>Who read you</b><span className="mono">1 dot ≈ 70 people</span></div>
            <div className="reached">
              <MorphDots tip={['Finance leads', '16,400 people']} avatars={['sofia', 'priya', 'marcus']} />
              <ul>
                {[['Finance leads', '16,400', '#8B5CF6'], ['Founders', '9,800', '#B49CF5'], ['Operators', '6,560', '#D8C9FA']].map(([k, v, c]) => (
                  <li key={k}><i style={{ background: c }} /><span>{k}</span><b className="mono">{v}</b></li>))}
              </ul>
            </div>
          </div>
          <div className="dash-card">
            <div className="dc-head"><span><b>Briefs received</b><small>Last 7 weeks</small></span><b className="big-num">30 <span className="delta mono">+8</span></b></div>
            <MorphBars values={[2, 3, 2, 4, 5, 6, 8]} />
            <div className="wave-labels mono">
              {[2, 3, 2, 4, 5, 6, 8].map((v, i) => <span key={i}><b>{v}</b><small>W{i + 1}</small></span>)}
            </div>
          </div>
          <div className="dash-card clicks-post">
            <div className="dc-head"><b>Clicks by post</b><span className="mono">Total 412</span></div>
            <div className="bar-list">
              {[['Northwind', 148], ['Halden', 112], ['Kestwick', 84], ['Pellion', 68]].map(([k, v]) => (
                <div className="bar-row" key={k}>
                  <span><span>{k}</span><b className="mono">{v}</b></span>
                  <i><em style={{ width: `${v / 148 * 100}%` }} /></i>
                </div>))}
            </div>
          </div>
          {/* Same three-column rhythm as the brands dashboard: the wide
              column belongs to the chart alone, the dot cards stay
              roughly square, and the latest posts run full width as
              tiles instead of leaving a half-empty row. */}
          <div className="dash-card latest-card">
            <div className="dc-head"><b>Latest posts</b><span className="mono">4 posts live · On time</span></div>
            <div className="post-tiles">
              {posts.map(([t, b, pl]) => (
                <div className="post-tile" key={t}>
                  <span className="post-top"><Plat p={pl} s={18} /><span className="pill lime">Paid</span></span>
                  <b>{t}</b><small>{b} · {pl}</small>
                  <span className="post-pay"><b className="mono">$480</b><small>Per post</small></span>
                </div>))}
            </div>
          </div>
        </div>
      </Reveal>
      <p className="sample">Sample creator, brands and figures</p>
    </section>
  );
}

function Rate() {
  const [rate, setRate] = useState(480);
  const [posts, setPosts] = useState(4);
  const total = rate * posts;
  const lit = Math.round(total / 100);
  const COLS = 30, ROWS = 6;
  return (
    <section className="section rate" id="rate">
      <Reveal><h2 className="display h2 big">Your rate. Your call.</h2></Reveal>
      <Reveal className="rate-card" delay={100}>
        <div className="rate-controls">
          <label>
            <span>Rate per post <b className="mono">${rate.toLocaleString()}</b></span>
            <input type="range" min="100" max="1500" step="10" value={rate} style={{ '--fill': `${(rate - 100) / 14}%` }}
              onChange={e => setRate(+e.target.value)} aria-label="Rate per post in dollars" />
            <small className="mono"><span>$100</span><span>$1,500</span></small>
          </label>
          <label>
            <span>Posts a month <b className="mono">{posts}</b></span>
            <input type="range" min="1" max="12" step="1" value={posts} style={{ '--fill': `${(posts - 1) / 11 * 100}%` }}
              onChange={e => setPosts(+e.target.value)} aria-label="Posts a month" />
            <small className="mono"><span>1</span><span>12</span></small>
          </label>
          <a className="btn dark" href="#rate">Join as a creator</a>
        </div>
        <div className="rate-out">
          <small>A month like that</small>
          <b className="rate-total">${total.toLocaleString()}</b>
          <div className="dot-matrix" aria-hidden="true">
            {Array.from({ length: COLS * ROWS }).map((_, i) => {
              const col = i % COLS, row = Math.floor(i / COLS);
              const order = col * ROWS + (ROWS - 1 - row);
              return <i key={i} className={order < lit ? 'lit' : ''} />;
            })}
          </div>
          <small className="mono">1 dot = $100</small>
        </div>
      </Reveal>
      <p className="sample">An example only. What you earn depends on your rate and who books you.</p>
    </section>
  );
}

const FAQS_C = [
  ['Who can join?', 'Founders, operators and experts with an audience on LinkedIn or X. We check every audience before a brand sees it.'],
  ['Can I say no to a brief?', 'Yes. Every brief shows what it pays and who it is for before you accept. Pass on anything you would not stand behind.'],
  ["Do I have to use the brand's words?", 'No. You write the post in your own words and share it from your own account. It is marked as a paid partnership, so your audience knows.'],
  ['Who reads my draft?', 'The brand. It can ask for a change or sign it off, and nothing goes live until it does.'],
  ['Who sets my rate?', 'You do. Set your rate per post, and brands see it before they book you.'],
  ['Where do I see what I earned?', 'In your dashboard, with every post, what it paid, who read it and what it did.'],
];
function FaqC() {
  const [open, setOpen] = useState(0);
  return (
    <section className="section faq" id="faq">
      <Reveal><h2 className="display h2">Before you join.</h2></Reveal>
      <div className="faq-grid">
        <Reveal className="faq-card">
          {FAQS_C.map((f, i) => (
            <div key={f[0]} className={`faq-face ${open === i ? 'on' : ''}`}><FaqVisual n={i} /></div>))}
        </Reveal>
        <div className="accordion">
          {FAQS_C.map(([q, a], i) => (
            <div key={q} className={`acc ${open === i ? 'open' : ''}`}>
              <button aria-expanded={open === i} onClick={() => setOpen(i)}>{q}
                <span className="acc-icon" aria-hidden="true">{open === i ? '×' : '+'}</span>
              </button>
              <div className="acc-body"><p>{a}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CreatorPage() {
  return (
    <>
      <Header page="creator" />
      <main>
        <Scene cfg={CREATOR_SCENE} />
        <WhoBooks />
        <Earnings />
        <Rate />
        <FaqC />
        <Sides />
        <Final h={<>Your next post<br/>could pay.</>}
          sub="Link your accounts, set your rate and let the briefs come to you."
          cta={<div className="ctas centre-ctas"><a className="btn white" href="#rate">Join as a creator</a><a className="btn glass-btn" href="#steps">See how it works</a></div>} />
      </main>
      <Footer />
    </>
  );
}
