/* Portfólio 3D: lê content/site.json e monta a página. O painel /admin edita esse arquivo. */
(() => {
  document.documentElement.classList.add('js');
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = $('#app'), modal = $('#modal'), cur = $('#cur');
  const P = window.P3D;
  const CATS = ['Personagens', 'Ambientes', 'Props', 'Hard Surface', 'Stylized'];
  const TOOLS = {
    'Blender': ['Bl', '#F5792A'], 'ZBrush': ['Zb', '#D9D9D9'], 'Maya': ['My', '#37A5CC'], 'Substance Painter': ['Sp', '#E8344E'],
    'Marmoset Toolbag': ['Mt', '#9B8CFF'], 'Photoshop': ['Ps', '#31A8FF'], '3ds Max': ['3M', '#19B5B5'], 'Unreal Engine': ['Ue', '#F1F1F1'],
    'Houdini': ['Hd', '#FF6A2B'], 'Marvelous Designer': ['Md', '#F4C542'], 'RizomUV': ['Rz', '#7ED957'], 'Substance Designer': ['Sd', '#F2A93B']
  };
  const ICONS = [
    '<path d="M8 24 22 10l4 4-14 14H8z M19 13l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    '<circle cx="16" cy="17" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 15c3-4 9-4 12 0" fill="none" stroke="currentColor" stroke-width="2"/>',
    '<path d="M6 6h20v20H6z M6 13h20 M6 19h20 M13 6v20 M19 6v20" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    '<circle cx="16" cy="16" r="5" fill="currentColor"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5M7 7l3.5 3.5M21.5 21.5 25 25M7 25l3.5-3.5M21.5 10.5 25 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
  ];

  let S = null, filter = 'Todos', FILES = {}, hero = null, viewer = null;
  const isPreview = new URLSearchParams(location.search).has('preview');
  const src = p => !p ? '' : (FILES[p] || p);
  const href = u => /^https?:\/\//i.test(u || '') ? u : '';
  const ac = () => (S && /^#[0-9a-f]{6}$/i.test(S.accent || '') ? S.accent : '#FF6A2B');
  const tool = n => { const t = TOOLS[n] || [n.slice(0, 2), '#8a8a8a']; return `<span class="ico" style="--c:${t[1]}">${esc(t[0])}</span>`; };

  /* ---------- seções ---------- */
  function nav() {
    return `<header class="nav g" id="nav"><a class="brand" href="#top"><i></i>${esc(S.name)}</a>
      <nav aria-label="Seções"><a href="#trabalhos">Trabalhos</a><a href="#sobre">Sobre</a><a href="#processo">Processo</a><a href="#contato">Contato</a></nav>
      <a class="btn" href="#contato">Contratar</a></header>`;
  }
  function heroHTML() {
    const role = esc(S.role).replace(/\|/, '<b>|</b>');
    return `<section class="hero" id="top"><div class="stage" id="stage" aria-label="Modelo 3D interativo. Arraste para girar."></div><div class="split" style="left:${innerWidth > 900 ? 70 : 50}%"></div>
      <div class="hero-in g"><div class="wrap"><h1>${esc(S.name)}</h1><p class="role">${role}</p><p class="lead">${esc(S.heroText)}</p>
      <div class="cta"><a class="btn" href="#trabalhos">Ver trabalhos</a><a class="btn ghost" href="#contato">Contratar</a></div></div></div>
      <div class="hint"><span>Render</span><span class="w">Wireframe</span><span style="padding-left:6px">Arraste para girar</span></div></section>`;
  }
  function card(p) {
    const r = src(p.render), w = src(p.wire);
    const imgs = r
      ? `<img class="r" src="${esc(r)}" alt="${esc(p.title)}" loading="lazy">${w ? `<img class="w" src="${esc(w)}" alt="" loading="lazy">` : ''}`
      : `<img class="r" data-gen="${esc(p.id)}|render" alt="${esc(p.title)}"><img class="w" data-gen="${esc(p.id)}|wire" alt="">`;
    return `<a class="card rv" href="#p-${esc(p.id)}"><span class="tag">${esc(p.cat)}</span><div class="ph" ${r ? '' : `style="aspect-ratio:1/${+p.ratio || 1}"`}>${imgs}</div>
      <div class="cap"><b>${esc(p.title)}</b><span>${esc(p.soft)}</span></div></a>`;
  }
  function work() {
    const list = S.projects.filter(p => filter === 'Todos' || p.cat === filter);
    return `<section class="band g" id="trabalhos"><div class="wrap"><div class="head"><div><h2>Trabalhos</h2><p class="mu">Passe o mouse para ver a topologia. Clique para abrir o breakdown completo.</p></div>
      <div class="filters" role="group" aria-label="Filtrar por categoria">${['Todos'].concat(CATS).map(c => `<button type="button" data-f="${c}" aria-pressed="${c === filter}">${c}</button>`).join('')}</div></div>
      <div class="grid" id="grid">${list.map(card).join('') || '<p class="empty">Nenhum projeto nesta categoria ainda.</p>'}</div></div></section>`;
  }
  function about() {
    const a = S.about, photo = src(a.photo);
    const ph = photo ? `<img src="${esc(photo)}" alt="Foto de ${esc(S.name)}" loading="lazy">`
      : `<svg viewBox="0 0 400 500" aria-hidden="true"><rect width="400" height="500" fill="#1d1d22"/><circle cx="200" cy="190" r="78" fill="#2c2c33"/><path d="M60 500c10-110 70-170 140-170s130 60 140 170z" fill="#2c2c33"/><circle cx="200" cy="190" r="78" fill="none" stroke="${ac()}" stroke-opacity=".5" stroke-dasharray="4 6"/></svg>`;
    return `<section class="band g about" id="sobre"><div class="wrap"><div class="photo rv">${ph}</div><div class="bio rv"><h2>Sobre</h2>
      ${String(a.bio || '').split(/\n\s*\n/).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')}
      <h3 class="sub">Softwares</h3><ul class="tools">${(a.tools || []).map(t => `<li>${tool(t)}${esc(t)}</li>`).join('')}</ul>
      <h3 class="sub">Especialidades</h3><ul class="spec">${(a.specialties || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></div></section>`;
  }
  function processHTML() {
    return `<section class="band g proc" id="processo"><div class="wrap"><h2>Processo</h2><p class="mu" style="max-width:52ch;margin:14px 0 0">Do primeiro rascunho ao render final, cada projeto passa por quatro etapas.</p>
      <ol class="steps">${(S.process || []).map((s, i) => `<li class="rv"><svg viewBox="0 0 32 32" style="color:${i === 3 ? ac() : 'var(--ink)'}" aria-hidden="true">${ICONS[i % 4]}</svg><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p></li>`).join('')}</ol></div></section>`;
  }
  function contact() {
    const c = S.contact || {};
    const links = [['ArtStation', c.artstation], ['Sketchfab', c.sketchfab], ['LinkedIn', c.linkedin], ['Instagram', c.instagram]].filter(l => href(l[1]));
    return `<section class="band g contact" id="contato"><div class="wrap"><div class="rv"><h2>Vamos criar algo juntos?</h2>
      <p class="mu" style="max-width:44ch">Disponível para freelas, estúdios e projetos de longo prazo. Conte sobre o seu projeto.</p>
      ${c.email ? `<a class="mail" href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}
      <ul class="links">${links.map(l => `<li><a href="${esc(href(l[1]))}" target="_blank" rel="noopener">${l[0]}<span aria-hidden="true">↗</span></a></li>`).join('')}</ul></div>
      <form id="cform" class="rv"><label for="f-nome">Nome<input id="f-nome" name="nome" required autocomplete="name"></label>
      <label for="f-email">E-mail<input id="f-email" name="email" type="email" required autocomplete="email"></label>
      <label for="f-msg">Mensagem<textarea id="f-msg" name="msg" required placeholder="Tipo de projeto, prazo e referências"></textarea></label>
      <button class="btn" type="submit">Preparar mensagem</button><div id="sent" hidden></div></form></div></section>
      <footer class="g"><span>© ${new Date().getFullYear()} ${esc(S.name)}. Modelador 3D.</span><a href="#top">Voltar ao topo ↑</a></footer>`;
  }

  /* ---------- montagem ---------- */
  function render() {
    document.documentElement.style.setProperty('--ac', ac());
    document.title = `Portfólio ${S.name || ''}`.trim();
    const y = scrollY;
    app.innerHTML = nav() + heroHTML() + work() + about() + processHTML() + contact();
    mountHero(); genThumbs(); reveal(); bind();
    if (isPreview) scrollTo(0, y);
    route();
  }
  function mountHero() {
    const st = $('#stage');
    if (!P) return;
    try {
      if (!hero) hero = P.Hero(st); else hero.attach(st);
      hero.set({ shape: 'lantern', color: '#8C6A43' }, src(S.heroModel), ac());
      const io = new IntersectionObserver(es => hero.setVisible(es[0].isIntersecting && modal.hidden));
      io.observe($('#top'));
    } catch (e) { console.warn(e); }
  }
  let queue = [];
  function genThumbs() {
    queue = [...document.querySelectorAll('img[data-gen]')];
    const step = () => {
      const img = queue.shift(); if (!img) return;
      const [id, mode] = img.dataset.gen.split('|'), p = S.projects.find(x => x.id === id);
      if (p && P) { const u = P.thumb(p, mode, ac(), 640); if (u) img.src = u; }
      setTimeout(step, 0);
    };
    step();
  }
  function reveal() {
    const els = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window) || isPreview) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => io.observe(e));
  }
  function bind() {
    app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
      filter = b.dataset.f;
      app.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b));
      const list = S.projects.filter(p => filter === 'Todos' || p.cat === filter);
      $('#grid').innerHTML = list.map(card).join('') || '<p class="empty">Nenhum projeto nesta categoria ainda.</p>';
      $('#grid').querySelectorAll('.rv').forEach(e => e.classList.add('in'));
      genThumbs();
    });
    const f = $('#cform');
    f.onsubmit = e => {
      e.preventDefault();
      const d = new FormData(f), to = (S.contact && S.contact.email) || '';
      const body = `${d.get('msg')}\n\n${d.get('nome')} (${d.get('email')})`;
      const m = `mailto:${to}?subject=${encodeURIComponent('Projeto 3D: ' + d.get('nome'))}&body=${encodeURIComponent(body)}`;
      const out = $('#sent'); out.hidden = false; out.className = 'sent';
      out.innerHTML = `Sua mensagem está pronta. <a href="${esc(m)}">Abrir no seu app de e-mail</a> para enviar${to ? `, ou escreva direto para <b>${esc(to)}</b>` : ''}.`;
    };
  }

  /* ---------- página do projeto ---------- */
  function route() {
    const h = decodeURIComponent(location.hash || '');
    if (h.startsWith('#p-')) {
      const p = S.projects.find(x => '#p-' + x.id === h);
      if (p) return openProject(p);
    }
    closeProject();
  }
  function openProject(p) {
    closeProject(true);
    const i = S.projects.indexOf(p), prev = S.projects[(i - 1 + S.projects.length) % S.projects.length], next = S.projects[(i + 1) % S.projects.length];
    const main = src(p.render) || (P ? P.thumb(Object.assign({}, p, { ratio: 0.56 }), 'render', ac(), 1400) : '');
    const wire = src(p.wire) || (P ? P.thumb(Object.assign({}, p, { ratio: 0.75 }), 'wire', ac(), 900) : '');
    const clay = src(p.clay) || (P ? P.thumb(Object.assign({}, p, { ratio: 0.75 }), 'clay', ac(), 900) : '');
    const tex = (p.textures || []).length ? p.textures.map(t => [t.name || 'Textura', src(t.path)]) : (P ? P.swatches(p.color || '#888') : []);
    const sampleTex = !(p.textures || []).length;
    modal.innerHTML = `<div class="m-top g"><span class="mu">${esc(p.cat)}${p.year ? ', ' + esc(p.year) : ''}</span><a class="x" href="#trabalhos" aria-label="Fechar">×</a></div>
      <div class="m-body g"><div class="wrap"><h2>${esc(p.title)}</h2>
      <div class="m-main">${main ? `<img src="${esc(main)}" alt="Render final de ${esc(p.title)}">` : ''}</div>
      <div class="m-two"><div class="viewer" id="viewer"><div class="vbar"><div class="seg" role="group" aria-label="Modo de visualização"><button data-m="render" aria-pressed="true">Render</button><button data-m="clay" aria-pressed="false">Clay</button><button data-m="wire" aria-pressed="false">Wireframe</button></div><small>${p.model ? 'Arraste para girar, role para zoom' : 'Prévia 3D'}</small></div></div>
      <div class="m-info"><p>${esc(p.desc)}</p><dl class="facts"><div><dt>Polígonos</dt><dd id="polys">${esc(p.polys || '—')}</dd></div><div><dt>Software</dt><dd style="white-space:normal">${esc(p.soft || '—')}</dd></div></dl>
      <div class="chips">${(p.tools || []).map(t => `<span>${tool(t)}${esc(t)}</span>`).join('')}</div></div></div>
      <h3 class="bdh">Breakdown</h3>
      <div class="bd">${wire ? `<figure><img src="${esc(wire)}" alt="Wireframe" loading="lazy"><figcaption><span>Wireframe</span><span>${esc(p.polys || '')}</span></figcaption></figure>` : ''}
      ${clay ? `<figure><img src="${esc(clay)}" alt="Clay render" loading="lazy"><figcaption><span>Clay render</span></figcaption></figure>` : ''}
      ${p.video ? `<figure style="grid-column:1/-1"><video src="${esc(src(p.video))}" controls muted loop playsinline preload="metadata"></video><figcaption><span>Turntable</span></figcaption></figure>` : ''}</div>
      ${tex.length ? `<h3 class="sub" style="margin-top:40px">Mapas de textura${sampleTex ? ' (exemplo)' : ''}</h3><div class="tex">${tex.map(t => `<figure><img src="${esc(t[1])}" alt="${esc(t[0])}" loading="lazy"><figcaption>${esc(t[0])}</figcaption></figure>`).join('')}</div>` : ''}
      <div class="m-nav"><a href="#p-${esc(prev.id)}">← ${esc(prev.title)}</a><a href="#p-${esc(next.id)}">${esc(next.title)} →</a></div></div></div>`;
    modal.hidden = false; modal.scrollTop = 0; document.body.style.overflow = 'hidden';
    if (hero) hero.setVisible(false);
    const box = $('#viewer');
    if (P) {
      try {
        viewer = P.Viewer(box, p, src(p.model), ac());
        if (!p.polys) box.addEventListener('tris', e => { $('#polys').textContent = e.detail.toLocaleString('pt-BR') + ' tris'; });
      } catch (e) { box.hidden = true; }
    }
    modal.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      modal.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x === b));
      viewer && viewer.mode(b.dataset.m);
    });
  }
  function closeProject(keep) {
    if (viewer) { viewer.destroy(); viewer = null; }
    if (keep) return;
    if (!modal.hidden) { modal.hidden = true; modal.innerHTML = ''; document.body.style.overflow = ''; if (hero) hero.setVisible(true); }
  }
  addEventListener('hashchange', () => S && route());
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) location.hash = 'trabalhos'; });

  /* ---------- nav sólida + cursor ---------- */
  addEventListener('scroll', () => { const n = $('#nav'); n && n.classList.toggle('solid', scrollY > 40); }, { passive: true });
  if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches && !isPreview) {
    let x = -99, y = -99, cx = x, cy = y;
    cur.hidden = false;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; cur.classList.toggle('big', !!e.target.closest('a,button,.card,.stage,.viewer')); });
    (function loop() { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
  }

  /* ---------- carregamento ---------- */
  function start(data) { S = data; render(); }
  if (isPreview) {
    addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'preview') return;
      FILES = e.data.files || {}; start(e.data.site);
    });
    parent.postMessage({ type: 'preview-ready' }, location.origin);
  }
  fetch('content/site.json', { cache: 'no-cache' }).then(r => r.json()).then(d => { if (!S) start(d); })
    .catch(() => { if (!S) app.innerHTML = '<div class="boot">Não foi possível carregar content/site.json. Abra o site por um servidor (GitHub Pages ou um servidor local).</div>'; });
})();
