/* Devin's Dating Wrapped 2026 — the data.
   Everything here comes from Devin's "Date Data" sheet (2026 Dates tab).
   To swap a photo, set `p` to a file in img/men/ (e.g. 'img/men/carl.jpg'). `p: null` shows a monogram. */
window.MEN = [
  { k:'carter',  n:'Carter',  p:'img/men/carter.jpg',                       d:'2026-02-03', w:'Storyville',            hs:`6'0"`, h:72, r:8.0, nd:3, from:'Vancouver/Portland', mw:false },
  { k:'jarred',  n:'Jarred',  p:'img/men/jarred.jpg',       d:'2026-02-10', w:'Bellevue',              hs:`6'0"`, h:72, r:8.3, nd:2, from:'Milwaukee, WI',      mw:true  },
  { k:'mitch',   n:'Mitch',   p:'img/men/mitch.jpg',        d:'2026-02-17', w:'Kerryman',              hs:`5'11"`,h:71, r:6.4, nd:1, from:'Minneapolis, MN',    mw:true  },
  { k:'matt1',   n:'Matt',    tag:'#1', p:'img/men/matt-osu.jpg', d:'2026-02-20', w:'Point & Feather',  hs:`6'0"`, h:72, r:5.2, nd:1, from:'Ohio',               mw:true  },
  { k:'bobby',   n:'Bobby',   p:'img/men/bobby.jpg',        d:'2026-03-03', w:'Arbella',               hs:`6'2"`, h:74, r:4.8, nd:1, from:'Grand Rapids, MI',   mw:true  },
  { k:'conor',   n:'Conor',   p:'img/men/conor.jpg',        d:'2026-03-07', w:'The Rag Trader',        hs:`6'3"`, h:75, r:8.7, nd:1, from:'Kildare, Ireland',   mw:false },
  { k:'michael', n:'Michael', p:'img/men/michael.jpg',      d:'2026-04-21', w:'Kerryman',              hs:`5'11"`,h:71, r:3.9, nd:1, from:'Omaha, NE',          mw:true  },
  { k:'matt2',   n:'Matt',    tag:'#2', p:'img/men/matt-slu.jpg', d:'2026-04-29', w:"Rossi's",          hs:`5'11"`,h:71, r:7.1, nd:1, from:'Agoura Hills, CA',   mw:false },
  { k:'connor',  n:'Connor',  p:'img/men/connor.jpg',                       d:'2026-05-13', w:'Kerryman',              hs:`6'5"`, h:77, r:6.2, nd:4, from:'Newport, RI',        mw:false },
  { k:'moritz',  n:'Moritz',  p:'img/men/moritz.jpg',       d:'2026-05-25', w:'Lil Ba Ba Reeba',       hs:`6'0"`, h:72, r:8.4, nd:2, from:'Germany',            mw:false },
  { k:'brian',   n:'Brian',   p:null, note:'So irrelevant he didn\'t need a photo.',                       d:'2026-07-12', w:"Gus' Sip & Dip",        hs:`6'5"`, h:77, r:6.6, nd:1, from:'San Diego, CA',      mw:false },
  { k:'evan',    n:'Evan',    p:'img/men/evan.jpg',         d:'2026-07-21', w:'At the lake',           hs:`6'2"`, h:74, r:8.7, nd:2, from:'Wichita, KS',        mw:true  },
  { k:'carl',    n:'Carl',    p:'img/men/carl.jpg',                       d:'2026-07-28', w:'Kerryman',              hs:`6'5"`, h:77, r:8.1, nd:3, from:'New Jersey',         mw:false },
  { k:'tanner',  n:'Tanner',  p:'img/men/tanner.jpg',       d:'2026-07-29', w:'3 Dots & a Dash',       hs:`6'1"`, h:73, r:2.2, nd:1, from:'Normal, IL',         mw:true  },
  { k:'matt3',   n:'Matt',    tag:'#3', p:'img/men/matt-cornell.jpg', d:'2026-09-04', w:'Bar Siena',   hs:`6'0"`, h:72, r:6.4, nd:1, from:'Lake Forest, IL',    mw:true  },
  { k:'pierce',  n:'Pierce',  p:'img/men/pierce.jpg',       d:'2026-09-25', w:"Bernard's",             hs:`6'1"`, h:73, r:5.2, nd:1, from:'Denver, CO',         mw:false },
  { k:'brent',   n:'Brent',   p:'img/men/brent.jpg',        d:'2026-10-14', w:'Dearly Beloved',        hs:`6'0"`, h:72, r:8.6, nd:4, from:'Grand Rapids, MI',   mw:true  },
  { k:'reid',    n:'Reid',    p:'img/men/reid.jpg',         d:'2026-10-15', w:'Kerryman',              hs:`6'0"`, h:72, r:6.0, nd:1, from:'Charleston, SC',     mw:false },
];
window.M = Object.fromEntries(window.MEN.map(m => [m.k, m]));

/* Every first-date spot, plus where the night went next. */
window.SPOTS = ['Storyville','Bellevue','Kerryman','Point & Feather','Siena Tavern','Arbella','The Rag Trader','Fade Street Social',"Rossi's",'Lil Ba Ba Reeba','3 Dots & a Dash',"Gus' Sip & Dip",'At the lake','Clark St Ale House','Bar Siena','Broken Hearts',"Bernard's",'Double Fun','Dearly Beloved'];
window.SECOND = [['Point & Feather','Siena Tavern'],['The Rag Trader','Fade Street Social'],["Rossi's",'Lil Ba Ba Reeba'],['Lil Ba Ba Reeba','3 Dots & a Dash'],['Kerryman','Clark St Ale House'],['Bar Siena','Broken Hearts'],["Bernard's",'Double Fun']];

/* First dates per month, Jan → Dec. */
window.MONTHS = [0,4,2,2,2,0,4,0,2,2,0,0];

/* The five whose listed height did not survive independent testing. */
window.LIARS = ['mitch','matt1','michael','brent','carter'];
