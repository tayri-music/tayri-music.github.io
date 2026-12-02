/* TAYRI — site behaviour */
{
  const root = document.documentElement;

  /* Local preview: folder links like "music/" don't open index.html when the
     site is opened from disk, so append it there. On the live site nothing changes. */
  const live = /(^|\.)tayri-music\.com$|\.github\.io$/.test(location.hostname);
  if (!live) {
    document.querySelectorAll('a[href]').forEach(a => {
      const h = a.getAttribute('href');
      if (!/^(https?:|mailto:|tel:|#)/.test(h) && h.endsWith('/')) a.setAttribute('href', h + 'index.html');
    });
  }

  /* Hamburger menu */
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('menu');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', !open);
    if (open) menu.querySelector('a').focus();
  };
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
  }

  /* Cork board layout: the original pins are split into columns top-to-bottom, exactly
     like the first version of the board; photos marked data-later are then added
     underneath, each to the shortest column. */
  const pins = document.querySelector('.pins');
  if (pins) {
    const items = [...pins.children];
    const base = items.filter(i => !i.hasAttribute('data-later'));
    const later = items.filter(i => i.hasAttribute('data-later'));
    let cols = 0;
    const lay = () => {
      const w = pins.clientWidth;
      const n = w < 560 ? 1 : w < 860 ? 2 : w < 1180 ? 3 : 4;
      if (n === cols) return;
      cols = n;
      pins.classList.add('masonry');
      pins.innerHTML = '';
      const cs = Array.from({ length: n }, () => { const c = document.createElement('div'); c.className = 'col'; pins.appendChild(c); return c; });
      /* desktop: keep each original pin in its original column */
      if (n === 4 && base.every(it => it.dataset.c4)) {
        base.forEach(it => cs[+it.dataset.c4].appendChild(it));
        later.forEach(it => cs.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a)).appendChild(it));
        return;
      }
      /* measure every base pin at column width */
      base.forEach(it => cs[0].appendChild(it));
      const gap = parseFloat(getComputedStyle(base[0] || pins).marginBottom) || 0;
      const hs = base.map(it => it.offsetHeight + gap);
      /* smallest column height that fits all base pins in n top-to-bottom runs */
      const fits = H => { let c = 1, s = 0; for (const h of hs) { if (s + h > H && s > 0) { c++; s = 0; } s += h; } return c <= n; };
      let lo = Math.max(...hs, 0), hi = hs.reduce((a, b) => a + b, 0);
      while (hi - lo > 1) { const m = (lo + hi) / 2; fits(m) ? hi = m : lo = m; }
      let c = 0, s = 0;
      base.forEach((it, i) => { if (s + hs[i] > hi && s > 0 && c < n - 1) { c++; s = 0; } s += hs[i]; cs[c].appendChild(it); });
      later.forEach(it => cs.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a)).appendChild(it));
    };
    lay();
    const pinsRO = new ResizeObserver(lay);
    pinsRO.observe(pins);
  }

  /* Cork board lightbox */
  const box = document.getElementById('lightbox');
  if (box) {
    const img = box.querySelector('img');
    document.querySelectorAll('.photo').forEach(p => p.addEventListener('click', () => {
      const i = p.querySelector('img');
      img.src = i.currentSrc || i.src; img.alt = i.alt;
      box.showModal();
    }));
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('button')) box.close(); });
  }

  /* Share button (fanlinks) */
  document.querySelectorAll('.share').forEach(b => b.addEventListener('click', async () => {
    const url = b.dataset.url || location.href;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; setTimeout(() => b.textContent = 'Share', 1800); }
    } catch (e) {}
  }));

  /* Shows — rendered from assets/js/shows.js */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const all = (window.TAYRI_SHOWS || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcoming = all.filter(s => new Date(s.date + 'T00:00:00') >= today);
  const past = all.filter(s => new Date(s.date + 'T00:00:00') < today).reverse();
  const row = s => {
    const d = new Date(s.date + 'T00:00:00');
    const mon = d.toLocaleString('en', { month: 'short' }), yr = d.getFullYear();
    const btn = s.tickets ? `<a class="btn" href="${esc(s.tickets)}" target="_blank" rel="noopener">Tickets</a>` : (s.soldout ? `<span class="btn ghost" aria-disabled="true">Sold out</span>` : '');
    return `<li class="show"><div class="d">${d.getDate()}<small>${mon} ${yr}</small></div><div><h3>${esc(s.city)}${s.country ? ', ' + esc(s.country) : ''}</h3><p>${esc(s.venue)}${s.event ? ' · ' + esc(s.event) : ''}</p></div>${btn}</li>`;
  };
  const up = document.getElementById('shows-upcoming');
  if (up) {
    if (upcoming.length) up.innerHTML = `<ul class="shows">${upcoming.map(row).join('')}</ul>`;
    const pe = document.getElementById('shows-past');
    if (pe && past.length) { pe.hidden = false; pe.querySelector('div').innerHTML = `<ul class="shows">${past.map(row).join('')}</ul>`; }
  }
  const next = document.getElementById('next-show');
  if (next && upcoming.length) {
    const s = upcoming[0], d = new Date(s.date + 'T00:00:00');
    next.innerHTML = `<p class="tag">Next show</p><h3>${d.getDate()} ${d.toLocaleString('en', { month: 'short' })} · ${esc(s.city)}</h3><p>${esc(s.venue)}</p>`;
  }
}

/* Motion: menu image swap + scroll reveal */
{
  const imgs=[...document.querySelectorAll('.mimg img')];
  document.querySelectorAll('.menu nav>a').forEach((a,k)=>{
    a.style.setProperty('--k',k);
    const show=()=>imgs.forEach(i=>i.classList.toggle('on',i.dataset.for===a.dataset.img));
    a.addEventListener('mouseenter',show);a.addEventListener('focus',show);
  });
  const cards=document.querySelectorAll('.cards .card');
  if(cards.length){
    cards.forEach((c,i)=>{c.classList.add('reveal');c.style.transitionDelay=(i%4)*90+'ms'});
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
    cards.forEach(c=>io.observe(c));
  }
}

/* Motion: board entrance (home page) */
{
  const b=document.querySelector('.board');
  if(b){b.classList.add('anim');
    requestAnimationFrame(()=>{const ps=[...b.querySelectorAll('.pin')].map(p=>[p,p.getBoundingClientRect()]);
      ps.sort((a,c)=>(a[1].top-c[1].top)||(a[1].left-c[1].left));ps.forEach(([p],i)=>p.style.setProperty('--i',i));
      setTimeout(()=>b.classList.add('go'),50);});}
}

/* More jungle: scatter extra leaves down both edges of the board */
{
  const b=document.querySelector('.board');
  if(b){
    const svgs=['tl','tr','bl','br'];
    const base=(document.querySelector('link[href$="site.css"]').getAttribute('href')||'').replace('css/site.css','brand/');
    const grow=()=>{
      b.querySelectorAll('.jv').forEach(n=>n.remove());
      const W=b.clientWidth,H=b.clientHeight,mob=W<600;
      const step=mob?230:260, size=mob?[44,60]:[18,27]; // size in vw
      let k=0;
      for(let y=mob?260:200;y<H-160;y+=step*(0.8+Math.random()*0.5)){
        for(const side of ['l','r']){
          const n=document.createElement('div');n.className='jv';n.setAttribute('aria-hidden','true');
          const s=size[0]+Math.random()*(size[1]-size[0]);
          const svg=svgs[(k++)%4];
          const rot=(side==='l'?-1:1)*(20+Math.random()*70);
          n.style.cssText=`width:${s}vw;top:${y+(side==='r'?step*0.45:0)}px;${side==='l'?'left':'right'}:-${s*(mob?0.36:0.36)}vw;`+
            `background-image:url(${base}jungle-${svg}.svg);transform:rotate(${rot}deg);transform-origin:${side==='l'?'0':'100%'} 50%;`+
            `--wd:${(9+Math.random()*5).toFixed(1)}s;--dl:-${(Math.random()*10).toFixed(1)}s`;
          b.appendChild(n);
        }
      }
    };
    let w=0;const ro=new ResizeObserver(()=>{if(Math.abs(b.clientWidth-w)>40){w=b.clientWidth;grow()}});
    setTimeout(()=>ro.observe(b),300);
  }
}

/* Analytics: which platform people click on each fanlink, plus social links */
{
  const send=(name,params)=>{try{if(window.gtag)gtag('event',name,params)}catch(e){}};
  const track=(document.querySelector('.fancard h1')||{}).textContent||'';
  document.querySelectorAll('.plat a').forEach(a=>a.addEventListener('click',()=>{
    const platform=(a.querySelector('.nm')||a).textContent.trim();
    const action=(a.querySelector('.go')||{}).textContent||'';
    send('platform_click',{track,platform,action:action.trim().toLowerCase()});
  }));
  document.querySelectorAll('.socials a').forEach(a=>a.addEventListener('click',()=>send('social_click',{platform:a.textContent.trim()})));
  document.querySelectorAll('.share').forEach(b=>b.addEventListener('click',()=>send('share',{track})));
}

/* Meta Pixel, loaded only after the visitor accepts cookies */
{
  const PIXEL='728865751415287', KEY='tayri-consent';
  const get=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}};
  const set=v=>{try{localStorage.setItem(KEY,v)}catch(e){}};
  const loadPixel=()=>{
    if(window.fbq)return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
      s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init',PIXEL);fbq('track','PageView');
    const t=document.querySelector('.fancard h1');
    if(t&&!document.getElementById('gate'))fbq('track','ViewContent',{content_name:t.textContent.trim(),content_type:'track'});
  };
  /* platform clicks on fanlinks -> Meta (for ad optimisation) */
  document.querySelectorAll('.plat a').forEach(a=>a.addEventListener('click',()=>{
    try{if(window.fbq)fbq('trackCustom','PlatformClick',{track:((document.querySelector('.fancard h1')||{}).textContent||'').trim(),platform:((a.querySelector('.nm')||a).textContent||'').trim()})}catch(e){}
  }));
  const c=get();
  if(c==='yes')loadPixel();
  else if(c!=='no'){
    const bar=document.createElement('div');bar.className='cookies';bar.setAttribute('role','dialog');bar.setAttribute('aria-label','Cookies');
    bar.innerHTML='<p>We use cookies to measure our campaigns and make the site better.</p><div class="cbtns"><button type="button" class="btn" data-c="yes">Accept</button><button type="button" class="btn ghost" data-c="no">Decline</button></div>';
    document.body.appendChild(bar);
    requestAnimationFrame(()=>bar.classList.add('in'));
    bar.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;set(b.dataset.c);if(b.dataset.c==='yes')loadPixel();bar.classList.remove('in');setTimeout(()=>bar.remove(),400)});
  }
}
