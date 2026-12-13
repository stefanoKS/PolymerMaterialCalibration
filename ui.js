'use strict';
// Load preferences before first paint. Only presentation preferences are stored.
const UI=(()=>{
 const root=document.documentElement, params=new URLSearchParams(location.search);
 const read=key=>{try{return localStorage.getItem('rc.'+key)}catch{return null}};
 const write=(key,value)=>{try{localStorage.setItem('rc.'+key,value)}catch{}};
 root.lang=(params.get('lang')||read('lang'))==='ja'?'ja':'en';
 root.dataset.theme=(params.get('theme')||read('theme'))==='dark'?'dark':'light';
 const t=text=>root.lang==='ja'&&typeof text==='string'?Japanese.text(text):text;
 const colors=()=>{
   const style=getComputedStyle(root);
   return Object.fromEntries(['paper','ink','muted','grid','primary','plot','observed','line','tip','positive'].map(k=>[k,style.getPropertyValue('--'+k).trim()]));
 };
 const paths={
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
 panel:'M3 4h18v16H3zM9 4v16',
 layers:'M12 3 2 8l10 5 10-5L12 3ZM2 12l10 5 10-5M2 16l10 5 10-5',
 brush:'M14 14 21 5a2 2 0 0 0-3-3l-9 9m5 3-5-3M3 21q3-2 3-5a4 4 0 1 1 7 3q-2 3-10 2Z',
 axis:'M4 3v17h17M9 17v3m5-3v3m5-3v3M4 5h3m-3 5h3m-3 5h3',
 menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5 5 19',
 rubber:'M4 18C4 13 20 11 20 6M4 6c0 5 16 7 16 12M4 6c0-4 16-4 16 0M4 18c0 4 16 4 16 0',
 history:'M2 12h4l3-9 5 18 3-9h5',
 metal:'M4 3h16v4H4zM4 17h16v4H4zM9 7v10m6-10v10',
 volume:'M12 2 3 7v10l9 5 9-5V7L12 2zm0 10 9-5m-9 5L3 7m9 5v10',
 correlate:'M3 3v18h18M6 15l5-6 4 3 6-8M7 20v-1m5 1v-6m5 6v-4',
 forces:'M3 3h18M3 21h18M12 6v4m-3-3 3 3 3-3M12 18v-4m-3 3 3-3 3 3',
 prepare:'M3 6h8m5 0h5M3 12h2m5 0h11M3 18h10m5 0h3M16 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M10 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 records:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 9h18m-18 6h18M10 9v12',
 lab:'M8 3h8M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10',
 materials:'M4 6c0-5 16-5 16 0S4 11 4 6v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0',
 coverage:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 guide:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 folder:'M2.5 7V5q0-2 2-2H9l3 3h7.5q2 0 2 2v10q0 2-2 2h-15q-2 0-2-2V7zm0 2h19',
 down:'m6 9 6 6 6-6',next:'m9 5 7 7-7 7',moon:'M20.8 14.5A9.2 9.2 0 0 1 9.5 3.2a9.2 9.2 0 1 0 11.3 11.3Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 upload:'M12 21V9m-4 4 4-4 4 4M6 17a5 5 0 0 1-.5-10 7 7 0 0 1 13 2A4 4 0 0 1 18 17',
 refresh:'M3 11a9 9 0 1 1 2 7m-2-7V4m0 7h7',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
 back:'M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5',
 edit:'m15 5 4 4M4 20l4-1L21 6l-4-4L4 15l-1 6Z',
 check:'m4 12 5 5 11-11',play:'M6 4v16l13-8z',plus:'M12 5v14m-7-7h14',
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
 tension:'M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4',
 compression:'M2 12h8m-4-4 4 4-4 4m16-4h-8m4-4-4 4 4 4',
 shear:'M3 6h18l-4-4m4 16H3l4 4',planar:'M4 4h16M4 20h16M12 7v10m-3-7 3-3 3 3m-6 4 3 3 3-3',
 biaxial:'M3 12h18m-3-3 3 3-3 3M6 9l-3 3 3 3M12 3v18m-3-3 3 3 3-3M9 6l3-3 3 3',
 file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.25q-2 1.1-2 2.75M12 17h.01',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7h.01',
 chart:'M3 20V4M3 20h18M6 16q9-1 14-12', fit:'M4 18l4-5 4 3 8-11M4 6h4M6 4v4m10 10h5m-2.5-2.5v5'
 };
 function icon(name){
   const el=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(el.namespaceURI,'path');
   el.setAttribute('viewBox','0 0 24 24');el.setAttribute('aria-hidden','true');el.setAttribute('class','icon');
   p.setAttribute('d',paths[name]||paths.file);el.append(p);return el;
 }
 function set(pref,value){
   if(pref==='theme')root.dataset.theme=value;else root.lang=value;
   write(pref,value);
   if(params.has(pref)){
     try{const u=new URL(location.href);u.searchParams.set(pref,value);history.replaceState(null,'',u)}catch{}
   }
   window.dispatchEvent(new Event('rc-display'));
 }
 return {t,icon,colors,set};
})();
