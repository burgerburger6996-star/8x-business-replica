// Isolated mappings, corrected 2026-12-20. Eight creators, not sixteen.
// Swap fonts in styles.css :root and the people here, in one place.
const V = 'https://8x.business/orchid/voices/';
const live = (n) => ({ src: `${V}${n}-v4.webp`, fallback: `${import.meta.env.BASE_URL}generated/${n}-fallback.webp` });

// Platforms for Sofia onward follow the earlier reading (LinkedIn for
// Sofia, Amara and Priya, X for Tomasz). The second pass didn't verify
// those four, so they're flagged in DIFFERENCES.md.
export const CREATORS = [
  { id:'riya', name:'Riya Menon', role:'Founder, fintech', loc:'India', reach:'Reaches finance leads', platform:'LinkedIn', followers:'41K', price:'~$480', cat:'Founders', ...live('riya') },
  { id:'daniel', name:'Daniel Okafor', role:'Head of RevOps', loc:'UK', reach:'Reaches RevOps teams', platform:'LinkedIn', followers:'28K', price:'~$360', cat:'Operators', ...live('daniel') },
  { id:'helen', name:'Helen Park', role:'Data lead', loc:'US', reach:'Reaches data teams', platform:'X', followers:'63K', price:'~$420', cat:'Experts', ...live('helen') },
  { id:'marcus', name:'Marcus Lee', role:'Founder, devtools', loc:'Singapore', reach:'Reaches CTOs', platform:'X', followers:'22K', price:'~$300', cat:'Founders', ...live('marcus') },
  { id:'sofia', name:'Sofia Alvarez', role:'VP Marketing', loc:'Spain', reach:'Reaches B2B marketers', platform:'LinkedIn', followers:'35K', price:'~$410', cat:'Operators', ...live('sofia') },
  { id:'tomasz', name:'Tomasz Nowak', role:'Security researcher', loc:'Poland', reach:'Reaches security chiefs', platform:'X', followers:'48K', price:'~$390', cat:'Experts', ...live('tomasz') },
  { id:'amara', name:'Amara Mensah', role:'Founder, HR tech', loc:'Ghana', reach:'Reaches people leaders', platform:'LinkedIn', followers:'19K', price:'~$260', cat:'Founders', ...live('amara') },
  { id:'priya', name:'Priya Raman', role:'CFO advisor', loc:'India', reach:'Reaches CFOs', platform:'LinkedIn', followers:'52K', price:'~$520', cat:'Experts', ...live('priya') },
];
export const byId = Object.fromEntries(CREATORS.map(c => [c.id, c]));

export const FAQS = [
  { q:'How do you choose your creators?', a:'We vet every creator and check their audience before they reach you. You see who they are, who they reach and what a post costs before you book anyone.' },
  { q:'Will it read like an ad?', a:'No. Creators write in their own words, and every post is labelled as a paid partnership, so it reads like their post because it is.' },
  { q:'Can I change a post before it goes out?', a:'Yes. You approve every draft before it goes live, and you can ask for a change or sign it off as it is.' },
  { q:'What does a post cost?', a:'It depends on the creator and who they reach. Prices on this page run from around $260 to $620 a post, and you see the price before you book.' },
  { q:'What do you need from me to start?', a:'One brief: what you sell, who it is for and what you want the post to do. We turn that into a brief each creator writes from.' },
  { q:'Should I run it myself or have you run it?', a:'Run it yourself if you want to pick creators and approve drafts directly. Have us run it if you would rather we shortlist, brief and schedule, with you still signing off every post.' },
];

export const TOOLS = ['LinkedIn text formatter','LinkedIn post generator','LinkedIn engagement rate calculator','X engagement rate calculator','Big names behind your followers','X Wrapped','Sponsored post rate calculator','LinkedIn competitor analysis','Roast my LinkedIn','LinkedIn Wrapped'];
export const FAN = CREATORS.map(c => c.id);
