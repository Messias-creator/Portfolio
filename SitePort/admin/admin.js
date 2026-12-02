/* Painel do portfólio: edita content/site.json e envia arquivos para uploads/ pelo GitHub. */
(() => {
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const API = 'https://api.github.com';
  const CATS = ['Personagens', 'Ambientes', 'Props', 'Hard Surface', 'Stylized'];
  const TOOLS = ['Blender', 'ZBrush', 'Maya', 'Substance Painter', 'Substance Designer', 'Marmoset Toolbag', 'Photoshop', '3ds Max', 'Unreal Engine', 'Houdini', 'Marvelous Designer', 'RizomUV'];
  const ACCENTS = [['Laranja', '#FF6A2B'], ['Ciano', '#22D3EE'], ['Lima', '#B6F24A'], ['Rosa', '#FF4D8D'], ['Âmbar', '#FFB020']];
  const KINDS = {
    img: { accept: 'image/png,image/jpeg,image/webp,image/gif,image/avif', hint: 'JPG, PNG ou WebP' },
    video: { accept: 'video/mp4,video/webm', hint: 'MP4 ou WebM, até 40 MB' },
    glb: { accept: '.glb,model/gltf-binary', hint: 'Arquivo .glb (texturas embutidas), até 40 MB' }
  };
  const MAX = 40 * 1024 * 1024;

  let token = '', repo = '', branch = 'main', sha = null;
  let S = null, saved = '', tab = 'inicio', openP = new Set(), FILES = {};

  /* ---------- GitHub ---------- */
  async function gh(path, opt) {
    opt = opt || {};
    const r = await fetch(API + path, Object.assign({}, opt, {
      headers: Object.assign({ Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opt.body ? { 'Content-Type': 'application/json' } : {})
    }));
    if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; try { e.info = await r.json(); } catch (_) {} throw e; }
    return r.status === 204 ? null : r.json();
  }
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  function b64bytes(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  const b64text = t => b64bytes(new TextEncoder().encode(t));
  const unb64text = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
  function why(e) {
    if (e.status === 401) return 'Token inválido ou expirado. Gere outro e entre de novo.';
    if (e.status === 403) return 'O token não tem permissão de escrita. Em Repository permissions, Contents precisa estar em "Read and write".';
    if (e.status === 404) return 'Repositório não encontrado, ou o token não tem acesso a ele.';
    if (e.status === 409 || e.status === 422) return 'O arquivo mudou no GitHub enquanto você editava. Tente publicar de novo.';
    if (!e.status) return 'Sem conexão com o GitHub. Verifique a internet.';
    return 'O GitHub recusou a operação (' + e.status + ').';
  }

  /* ---------- login ---------- */
  function guessRepo() {
    const m = location.hostname.match(/^([^.]+)\.github\.io$/i);
    if (!m) return '';
    const seg = location.pathname.split('/').filter(Boolean);
    return m[1] + '/' + (seg.length > 1 ? seg[0] : m[1] + '.github.io');
  }
  function boot() {
    let t = '', r = '';
    try { t = (localStorage.getItem('pf-token') || sessionStorage.getItem('pf-token') || ''); r = localStorage.getItem('pf-repo') || ''; } catch (_) {}
    $('#l-repo').value = r || guessRepo();
    if (t && $('#l-repo').value) { token = t; repo = $('#l-repo').value; enter().catch(() => showLogin()); }
    else showLogin();
  }
  function showLogin(msg) {
    $('#ui').hidden = true; $('#login').hidden = false;
    const e = $('#lerr'); e.hidden = !msg; e.textContent = msg || '';
  }
  $('#lform').onsubmit = async ev => {
    ev.preventDefault();
    token = $('#l-token').value.trim(); repo = $('#l-repo').value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '').replace(/\.git$/, '');
    const btn = ev.submitter || $('#lform .btn'); btn.disabled = true; btn.textContent = 'Entrando…';
    try {
      await enter();
      try {
        const rem = $('#l-remember').checked;
        localStorage.setItem('pf-remember', rem ? '1' : '0'); localStorage.setItem('pf-repo', repo);
        (rem ? localStorage : sessionStorage).setItem('pf-token', token);
      } catch (_) {}
      $('#l-token').value = '';
    } catch (e) { showLogin(e.message && !e.status && e.message !== 'Failed to fetch' ? e.message : why(e)); }
    btn.disabled = false; btn.textContent = 'Entrar';
  };
  $('#logout').onclick = () => {
    if (dirty() && !confirmLeave()) return;
    try { localStorage.removeItem('pf-token'); sessionStorage.removeItem('pf-token'); } catch (_) {}
    token = ''; S = null; showLogin();
  };
  let leaveArmed = 0;
  function confirmLeave() { if (Date.now() - leaveArmed < 4000) return true; leaveArmed = Date.now(); setStatus('Há alterações não publicadas. Clique em Sair de novo para sair mesmo assim.', 'bad'); return false; }

  async function enter() {
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Informe o repositório no formato usuario/nome.');
    const info = await gh('/repos/' + repo);
    if (!info.permissions || !info.permissions.push) { const e = new Error(); e.status = 403; throw e; }
    branch = info.default_branch || 'main';
    const f = await gh('/repos/' + repo + '/contents/content/site.json?ref=' + encodeURIComponent(branch));
    sha = f.sha; S = JSON.parse(unb64text(f.content)); saved = JSON.stringify(S);
    let draft = null; try { draft = JSON.parse(localStorage.getItem('pf-draft:' + repo) || 'null'); } catch (_) {}
    $('#login').hidden = true; $('#ui').hidden = false;
    if (draft && JSON.stringify(draft) !== saved) { S = draft; setStatus('Rascunho não publicado restaurado.', 'dirty'); }
    else setStatus('Tudo publicado.', 'ok');
    $('#viewSite').href = location.hostname.endsWith('github.io') ? '../' : 'https://' + repo.split('/')[0] + '.github.io/' + (repo.split('/')[1].endsWith('.github.io') ? '' : repo.split('/')[1] + '/');
    renderAll();
  }

  /* ---------- estado ---------- */
  const dirty = () => S && JSON.stringify(S) !== saved;
  function get(path) { return path.split('.').reduce((o, k) => o == null ? o : o[k], S); }
  function set(path, v) { const ks = path.split('.'), last = ks.pop(); const o = ks.reduce((o, k) => o[k], S); o[last] = v; }
  let pvTimer = 0;
  function changed(rerender) {
    try { localStorage.setItem('pf-draft:' + repo, JSON.stringify(S)); } catch (_) {}
    const d = dirty();
    setStatus(d ? 'Alterações não publicadas' : 'Tudo publicado.', d ? 'dirty' : 'ok');
    $('#publish').disabled = !d;
    if (rerender) renderPanel();
    clearTimeout(pvTimer); pvTimer = setTimeout(preview, 250);
  }
  function setStatus(t, cls) { const s = $('#status'); s.textContent = t; s.className = cls || 'mu'; $('#publish').disabled = !dirty(); }
  addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- pré-visualização ---------- */
  const frame = $('#frame');
  function preview() { if (S && frame.contentWindow) frame.contentWindow.postMessage({ type: 'preview', site: S, files: FILES }, location.origin); }
  addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.type === 'preview-ready') preview(); });
  $('#togglePrev').onclick = () => { const u = $('#ui'); u.classList.toggle('prev'); $('#togglePrev').textContent = u.classList.contains('prev') ? 'Voltar a editar' : 'Pré-visualizar'; preview(); };

  /* ---------- uploads ---------- */
  const fileURL = p => !p ? '' : (FILES[p] || '../' + p);
  const slug = n => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'arquivo';
  let busyEl = null;
  function busy(t) { if (!t) { busyEl && busyEl.remove(); busyEl = null; return; } if (!busyEl) { busyEl = document.createElement('div'); busyEl.className = 'busy'; document.body.append(busyEl); } busyEl.textContent = t; }
  function pick(kind) {
    return new Promise(res => {
      const p = $('#picker'); p.value = ''; p.accept = KINDS[kind].accept; p.multiple = kind === 'tex';
      if (kind === 'tex') p.accept = KINDS.img.accept;
      p.onchange = () => res([...p.files]); p.click();
    });
  }
  async function upload(file, kind) {
    if (file.size > MAX) throw new Error(`"${file.name}" tem ${(file.size / 1048576).toFixed(1)} MB. O limite é 40 MB; comprima o arquivo e tente de novo.`);
    if (kind === 'glb' && !/\.glb$/i.test(file.name)) throw new Error('Envie o modelo em .glb (no Blender: Exportar > glTF 2.0, formato glTF Binary).');
    let blob = file;
    if (kind !== 'glb' && kind !== 'video' && /^image\/(jpeg|png|webp)$/.test(file.type) && file.size > 2.5 * 1048576) blob = await shrink(file);
    const ext = blob === file ? (file.name.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase() : '.webp';
    const path = 'uploads/' + Date.now().toString(36) + '-' + slug(file.name.replace(/\.[^.]+$/, '')) + ext;
    busy(`Enviando ${file.name}…`);
    try {
      const content = b64bytes(new Uint8Array(await blob.arrayBuffer()));
      await gh('/repos/' + repo + '/contents/' + enc(path), { method: 'PUT', body: JSON.stringify({ message: 'Envia ' + file.name, content, branch }) });
      FILES[path] = URL.createObjectURL(blob);
      return path;
    } finally { busy(); }
  }
  async function shrink(file) {
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 2560 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/webp', 0.9));
      return b && b.size < file.size ? b : file;
    } catch (_) { return file; }
  }

  /* ---------- campos ---------- */
  const fld = (label, path, o) => {
    o = o || {}; const v = get(path), id = 'f-' + path.replace(/\./g, '-');
    const val = Array.isArray(v) ? v.join('\n') : (v == null ? '' : v);
    const attrs = `id="${id}" data-p="${path}"${o.list ? ' data-list' : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}`;
    const ctl = o.area || o.list ? `<textarea ${attrs} rows="${o.rows || 4}">${esc(val)}</textarea>`
      : o.opts ? `<select ${attrs}>${o.opts.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`
        : `<input ${attrs} type="${o.type || 'text'}" value="${esc(val)}">`;
    return `<label for="${id}">${label}${ctl}</label>${o.hint ? `<p class="hint">${o.hint}</p>` : ''}`;
  };
  function slot(label, path, kind) {
    const v = get(path), u = fileURL(v);
    const pv = !v ? 'vazio' : kind === 'img' ? `<img src="${esc(u)}" alt="">` : kind === 'video' ? `<video src="${esc(u)}" muted></video>` : '.glb';
    return `<div class="slot"><div class="sv">${pv}</div><div><b>${label}</b><small>${v ? esc(v.split('/').pop()) : KINDS[kind].hint}</small>
      <div class="row"><button type="button" class="mini" data-up="${path}" data-kind="${kind}">${v ? 'Trocar' : 'Enviar'}</button>${v ? `<button type="button" class="mini" data-clear="${path}">Remover</button>` : ''}</div></div></div>`;
  }
  const toggles = (path, list) => { const cur = get(path) || []; return `<div class="toggles">${list.map(t => `<button type="button" data-tg="${path}" data-v="${esc(t)}" aria-pressed="${cur.includes(t)}">${esc(t)}</button>`).join('')}</div>`; };

  /* ---------- abas ---------- */
  const TABS = [['inicio', 'Início'], ['projetos', 'Projetos'], ['sobre', 'Sobre'], ['processo', 'Processo'], ['contato', 'Contato']];
  function renderAll() {
    $('#tabs').innerHTML = TABS.map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
    renderPanel(); changed(false);
  }
  function renderPanel() {
    const pn = $('#panel'), y = pn.scrollTop;
    pn.innerHTML = ({ inicio, projetos, sobre, processo, contato })[tab]();
    pn.scrollTop = y;
  }
  function inicio() {
    return `${S.sample ? '<div class="box"><b>Conteúdo de exemplo</b><p class="hint" style="margin:0">Os textos, projetos e modelos que vieram com o site são exemplos. Troque pelos seus e clique em Publicar.</p></div>' : ''}
      <div class="box"><h3>Apresentação</h3>${fld('Seu nome', 'name')}${fld('Título', 'role', { hint: 'Use | para destacar a segunda parte com a cor de destaque.' })}${fld('Frase de apresentação', 'heroText', { area: 1, rows: 3 })}</div>
      <div class="box"><h3>Modelo em destaque</h3><p class="hint" style="margin:0">Aparece grande no topo do site, metade render e metade wireframe, girando. Sem arquivo, o site mostra um modelo de exemplo.</p>${slot('Modelo 3D do topo', 'heroModel', 'glb')}</div>
      <div class="box"><h3>Cor de destaque</h3><div class="row">${ACCENTS.map(([n, c]) => `<button type="button" class="sw" style="background:${c}" title="${n}" aria-label="${n}" data-accent="${c}" aria-pressed="${(S.accent || '').toUpperCase() === c}"></button>`).join('')}
      <input type="color" data-p="accent" value="${esc(S.accent || '#FF6A2B')}" aria-label="Outra cor"></div></div>`;
  }
  function projetos() {
    return `<div class="row" style="justify-content:space-between"><p class="hint" style="margin:0">${S.projects.length} projetos. A ordem aqui é a ordem da galeria.</p><button type="button" class="btn sm" data-add>Adicionar projeto</button></div>
      ${S.projects.map((p, i) => {
        const b = 'projects.' + i, th = p.render ? fileURL(p.render) : '';
        return `<details class="proj" data-pid="${esc(p.id)}"${openP.has(p.id) ? ' open' : ''}><summary>${th ? `<img src="${esc(th)}" alt="">` : '<img alt="">'}<span><b>${esc(p.title || 'Sem título')}</b><small>${esc(p.cat)}${p.render ? '' : ', sem imagem própria'}</small></span></summary>
        <div class="in">${fld('Título', b + '.title')}<div class="two">${fld('Categoria', b + '.cat', { opts: CATS })}${fld('Ano', b + '.year')}</div>
        <div class="two">${fld('Software (aparece no card)', b + '.soft', { ph: 'Blender + Substance' })}${fld('Polígonos', b + '.polys', { ph: '12.400 tris' })}</div>
        ${fld('Descrição do processo', b + '.desc', { area: 1, rows: 4 })}
        <div><label style="margin-bottom:8px">Ferramentas usadas</label>${toggles(b + '.tools', TOOLS)}</div>
        ${slot('Render final (imagem principal)', b + '.render', 'img')}
        ${slot('Wireframe (aparece ao passar o mouse)', b + '.wire', 'img')}
        ${slot('Clay render', b + '.clay', 'img')}
        ${slot('Turntable em vídeo', b + '.video', 'video')}
        ${slot('Modelo 3D interativo', b + '.model', 'glb')}
        <div class="box" style="padding:12px"><div class="row" style="justify-content:space-between"><b style="font-weight:500">Mapas de textura</b><button type="button" class="mini" data-tex="${i}">Adicionar mapas</button></div>
        <div class="texl">${(p.textures || []).map((t, j) => `<div class="tex"><img src="${esc(fileURL(t.path))}" alt=""><input data-p="${b}.textures.${j}.name" value="${esc(t.name)}" aria-label="Nome do mapa"><button type="button" class="mini" data-texrm="${i}.${j}">Remover</button></div>`).join('') || '<p class="hint" style="margin:0">Sem mapas: a página mostra mapas de exemplo.</p>'}</div></div>
        <div class="row" style="justify-content:space-between"><div class="row"><button type="button" class="mini" data-mv="${i}.-1"${i ? '' : ' disabled'}>Subir</button><button type="button" class="mini" data-mv="${i}.1"${i < S.projects.length - 1 ? '' : ' disabled'}>Descer</button></div>
        <button type="button" class="mini danger" data-del="${i}">Excluir projeto</button></div></div></details>`;
      }).join('')}`;
  }
  function sobre() {
    return `<div class="box"><h3>Sobre você</h3>${slot('Sua foto', 'about.photo', 'img')}${fld('Bio', 'about.bio', { area: 1, rows: 8, hint: 'Deixe uma linha em branco entre parágrafos.' })}</div>
      <div class="box"><h3>Softwares</h3>${toggles('about.tools', TOOLS)}</div>
      <div class="box"><h3>Especialidades</h3>${fld('Uma por linha', 'about.specialties', { list: 1, rows: 6 })}</div>`;
  }
  function processo() {
    return S.process.map((s, i) => `<div class="box"><h3>Etapa ${i + 1}</h3>${fld('Nome', 'process.' + i + '.t')}${fld('Descrição', 'process.' + i + '.d', { area: 1, rows: 3 })}</div>`).join('');
  }
  function contato() {
    return `<div class="box"><h3>Contato</h3>${fld('E-mail', 'contact.email', { type: 'email' })}
      ${fld('ArtStation', 'contact.artstation', { type: 'url', ph: 'https://www.artstation.com/seu-perfil' })}${fld('Sketchfab', 'contact.sketchfab', { type: 'url', ph: 'https://sketchfab.com/seu-perfil' })}
      ${fld('LinkedIn', 'contact.linkedin', { type: 'url', ph: 'https://www.linkedin.com/in/seu-perfil' })}${fld('Instagram', 'contact.instagram', { type: 'url', ph: 'https://www.instagram.com/seu-perfil' })}
      <p class="hint" style="margin:0">Deixe um link vazio para escondê-lo. O formulário do site abre o app de e-mail do visitante com a mensagem pronta para este endereço.</p></div>`;
  }

  /* ---------- eventos ---------- */
  const panel = $('#panel');
  panel.addEventListener('input', e => {
    const t = e.target, p = t.dataset && t.dataset.p; if (!p) return;
    let v = t.value;
    if (t.hasAttribute('data-list')) v = v.split('\n').map(s => s.trim()).filter(Boolean);
    set(p, v);
    if (/\.title$/.test(p)) { const s = t.closest('details') && t.closest('details').querySelector('summary b'); if (s) s.textContent = v || 'Sem título'; }
    changed(p === 'accent');
  });
  panel.addEventListener('change', e => { if (e.target.tagName === 'SELECT') { set(e.target.dataset.p, e.target.value); changed(); } });
  panel.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.pid) d.open ? openP.add(d.dataset.pid) : openP.delete(d.dataset.pid); }, true);
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; $('#tabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); $('#panel').scrollTop = 0; renderPanel(); return; }
    if (d.accent) { S.accent = d.accent; return changed(true); }
    if (d.tg) { const a = get(d.tg) || []; const i = a.indexOf(d.v); i < 0 ? a.push(d.v) : a.splice(i, 1); set(d.tg, a); b.setAttribute('aria-pressed', i < 0); return changed(); }
    if (d.clear) { set(d.clear, ''); return changed(true); }
    if (d.up) {
      const [f] = await pick(d.kind); if (!f) return;
      try { set(d.up, await upload(f, d.kind)); changed(true); } catch (err) { setStatus(err.status != null ? why(err) : err.message, 'bad'); }
      return;
    }
    if (d.tex) {
      const files = await pick('tex'), p = S.projects[+d.tex];
      for (const f of files) {
        try { p.textures = p.textures || []; p.textures.push({ name: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), path: await upload(f, 'img') }); changed(true); }
        catch (err) { setStatus(err.status != null ? why(err) : err.message, 'bad'); break; }
      }
      return;
    }
    if (d.texrm) { const [i, j] = d.texrm.split('.').map(Number); S.projects[i].textures.splice(j, 1); return changed(true); }
    if (d.mv) { const [i, k] = d.mv.split('.').map(Number); const a = S.projects; [a[i], a[i + k]] = [a[i + k], a[i]]; return changed(true); }
    if (d.del) {
      if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Clique de novo para excluir'; setTimeout(() => { if (b.isConnected) { b.classList.remove('armed'); b.textContent = 'Excluir projeto'; } }, 4000); return; }
      S.projects.splice(+d.del, 1); return changed(true);
    }
    if (b.hasAttribute('data-add')) {
      const id = 'p' + Date.now().toString(36);
      S.projects.unshift({ id, title: 'Novo projeto', cat: 'Props', soft: 'Blender', year: String(new Date().getFullYear()), polys: '', desc: '', tools: ['Blender'], render: '', wire: '', clay: '', textures: [], video: '', model: '', shape: 'vase', color: '#7A7F8C', ratio: 1 });
      openP.add(id); return changed(true);
    }
  });

  /* ---------- publicar ---------- */
  $('#publish').onclick = async () => {
    const btn = $('#publish'); btn.disabled = true; setStatus('Publicando…', 'mu');
    S.sample = false;
    const put = () => gh('/repos/' + repo + '/contents/content/site.json', { method: 'PUT', body: JSON.stringify({ message: 'Atualiza conteúdo do site', content: b64text(JSON.stringify(S, null, 2) + '\n'), sha, branch }) });
    try {
      let r;
      try { r = await put(); }
      catch (e) {
        if (e.status !== 409 && e.status !== 422) throw e;
        sha = (await gh('/repos/' + repo + '/contents/content/site.json?ref=' + encodeURIComponent(branch))).sha; r = await put();
      }
      sha = r.content.sha; saved = JSON.stringify(S);
      try { localStorage.removeItem('pf-draft:' + repo); } catch (_) {}
      setStatus('Publicado. O site atualiza em cerca de 1 minuto.', 'ok');
      renderPanel();
    } catch (e) { setStatus(why(e), 'bad'); btn.disabled = false; }
  };

  boot();
})();
