/* The playable client in the hero: a small copy of the real TUI (src/monospace/ui) over a demo mailbox.
   Keys, labels and notices are the app's own. Nothing here talks to a server. */
const root = document.querySelector('[data-client]');
if (root) start(root);

function start(root) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const THEMES = { 'tokyo-night': '#d4ef7b', gruvbox: '#fabd2f', nord: '#88c0d0', 'catppuccin-mocha': '#fab387', dracula: '#ff79c6', monokai: '#66d9ef', 'rose-pine': '#ebbcba', 'catppuccin-latte': '#fe8a3f', 'solarized-light': '#4fc1b6' };
  const ICON = { Inbox: '📥', Drafts: '📝', Sent: '📤', Archive: '📦', Trash: '🧺' };
  const FOLDERS = Object.keys(ICON);
  const ME = { personal: 'you@home.test', work: 'you@acme.test' };

  let uid = 1;
  const m = (acct, folder, from, addr, subject, date, body, o = {}) => ({ id: uid++, acct, folder, from, addr, to: ME[acct], subject, date, body, tags: [], ...o });
  const p = t => `<p>${t}</p>`;
  const mail = [
    m('personal', 'Inbox', 'The Terminal Weekly', 'hello@terminal.test', 'The Terminal Weekly #142: sixel is everywhere', '2026-11-18 09:12',
      ['@img', '#The Terminal Weekly — #142', 'Hi there 👋 — this week: *sixel is everywhere*, a faster IMAP IDLE, and why your inbox belongs next to your editor.', '#This week', '• Kitty graphics protocol lands in three more terminals', '• Textual 8.2: smoother scrolling, better mouse support', '• How we cut our triage time in half with keyboard-only mail'],
      { img: 'remote' }),
    m('personal', 'Inbox', 'Priya Nair', 'priya@acme.test', 'Q4 roadmap — draft for review', '2026-11-18 08:40',
      ['Hi,', "Can you look before Friday? The hiring page is the part I'm least sure about. Everything else is ready to share.", 'Priya'], { unread: true, file: 'roadmap.pdf · 184 KB' }),
    m('personal', 'Inbox', 'Sam Okafor', 'sam@okafor.test', 'Re: Coffee on Thursday?', '2026-11-17 18:03',
      ['Thursday works. Took the long way home last night, look at this:', '@img', 'See you at ten.'], { img: 'inline' }),
    m('personal', 'Inbox', 'Fly.io Billing', 'billing@fly.test', 'Your invoice #2041 from Fly.io', '2026-11-17 10:00',
      ['Thanks for your payment. Your invoice for November is attached.'], { file: 'invoice-2041.pdf · 61 KB' }),
    m('personal', 'Inbox', 'GitHub', 'notifications@github.test', 'PR #12: headless OAuth', '2026-11-16 21:44',
      ['*tanmaysheoran* wants to merge 3 commits into main.', 'Adds a paste-the-link flow so Gmail sign-in works on machines without a browser.'], { flag: true }),
    m('personal', 'Inbox', 'monospace', 'hello@monospace.test', 'Welcome to monospace 🎉', '2026-11-16 09:00',
      ['You are reading this in a web page. The real one opens with *monospace* in your terminal.', '#Things to press', '• *r* reply   *a* archive   *t* tag   */* search', '• *i* load the pictures in the newsletter', '• *O* approve what an agent wrote', '• *Ctrl+P* change the theme']),
    m('work', 'Inbox', 'Ana Duarte', 'ana@acme.test', 'Contract for the March launch', '2026-11-18 07:55', ['The signed copy is attached. Legal had no changes.'], { unread: true, file: 'contract-signed.pdf · 220 KB' }),
    m('work', 'Inbox', 'CI', 'ci@acme.test', 'Nightly build passed', '2026-11-18 03:10', ['412 tests, 0 failures, 6 min 20 s.'], { unread: true }),
    m('personal', 'Drafts', 'you', ME.personal, 'Notes for the team page', '2026-11-15 16:20', ['Three lines on how we work. Then the photos.']),
    m('personal', 'Sent', 'you', ME.personal, 'Coffee on Thursday?', '2026-11-17 12:31', ['Same place, around ten?']),
    m('personal', 'Archive', 'Priya Nair', 'priya@acme.test', 'Q3 roadmap — final', '2026-08-28 11:02', ['Final version. Thanks for the notes.'], { tags: ['work'] }),
  ];
  let outbox = [{ id: 7, acct: 'personal', to: 'priya@acme.test', subject: 'Re: Q4 roadmap — draft for review', body: 'Looks good. Ship it Friday.' }];

  const st = { acct: 'personal', folder: 'Inbox', cur: 0, open: null, query: '', remote: new Set(), text: false, modal: null, quit: false, live: false, fresh: null };
  const q = s => root.querySelector(s);
  const themeName = () => document.documentElement.dataset.theme || 'tokyo-night';
  const now = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };

  root.innerHTML = `
    <div class="tui__head"><span class="tui__l">demo mailbox</span><span class="tui__title" data-title></span><button class="tui__r" type="button" data-act="palette" aria-label="Change the theme"></button></div>
    <div class="tui__body"><div class="tui__side" data-side></div>
      <div class="tui__main">
        <div class="tui__find" data-find hidden><b class="key">/</b><input type="text" aria-label="Search all mail" placeholder="Search all mail… (Enter to search, Esc to go back)" autocomplete="off" spellcheck="false"></div>
        <div class="tui__list" data-list tabindex="0" role="listbox" aria-label="Messages"></div>
        <div class="tui__read" data-read tabindex="0" role="region" aria-label="Message"></div>
      </div></div>
    <div class="tui__foot" data-foot></div>
    <div data-over></div>
    <div class="tui__toast" data-toast hidden></div><p class="sr-only" role="status" data-say></p>`;
  const list = q('[data-list]'), read = q('[data-read]'), over = q('[data-over]'), find = q('[data-find]'), findIn = find.querySelector('input'), toast = q('[data-toast]');

  /* ---- data */
  function rows() {
    if (!st.query) return mail.filter(x => x.acct === st.acct && x.folder === st.folder).sort((a, b) => b.date.localeCompare(a.date));
    const words = st.query.toLowerCase().match(/tag:"[^"]+"|\S+/g) || [];
    return mail.filter(x => words.every(w => w.startsWith('tag:') ? x.tags.includes(w.slice(4).replace(/"/g, ''))
      : `${x.from} ${x.addr} ${x.subject} ${x.body.join(' ')}`.toLowerCase().includes(w))).sort((a, b) => b.date.localeCompare(a.date));
  }
  const current = () => rows()[st.cur];

  /* ---- drawing */
  const md = t => esc(t).replace(/\*([^*]+)\*/g, '<b>$1</b>');
  function picture(x) {
    if (x.img === 'remote' && !st.remote.has(x.id)) return p('🖼 the road home 900×410 — remote image blocked · press i to load').replace('<p>', '<p class="ph">');
    const draw = st.fresh === x.id ? ' is-drawing' : '';
    return `<img class="pic${draw}" src="assets/img/road-900.webp" width="900" height="409" alt="A cyclist on a hill road at dusk">`;
  }
  function drawSide() {
    q('[data-side]').innerHTML = Object.keys(ME).map(a => `<p class="tr tr--acct"><b>▼ ${a}</b> <span class="dim">${esc(ME[a])}</span></p>` + FOLDERS.map(f => {
      const n = mail.filter(x => x.acct === a && x.folder === f && x.unread).length, on = !st.query && a === st.acct && f === st.folder;
      return `<button type="button" tabindex="-1" class="tr${on ? ' is-on' : ''}" data-folder="${a}/${f}">${ICON[f]} ${f}${n ? ` <b>${n}</b>` : ''}</button>`;
    }).join('')).join('');
  }
  function drawList() {
    const rs = rows();
    st.cur = Math.max(0, Math.min(st.cur, rs.length - 1));
    list.innerHTML = '<div class="row row--head" role="presentation"><span></span><span>From</span><span>Subject</span><span>Date</span></div>' + rs.map((x, i) =>
      `<div class="row${i === st.cur ? ' is-cursor' : ''}${x.unread ? ' is-unread' : ''}" role="option" id="msg-${x.id}" aria-selected="${i === st.cur}" data-i="${i}"><span>${x.unread ? '●' : '\u00a0'}${x.flag ? '★' : x.file ? '📎' : ''}</span><span>${esc(x.from)}</span><span>${esc(x.subject)}${x.tags.map(t => ` <i class="tag">#${esc(t)}</i>`).join('')}</span><span>${x.date}</span></div>`).join('');
    if (rs[st.cur]) list.setAttribute('aria-activedescendant', `msg-${rs[st.cur].id}`); else list.removeAttribute('aria-activedescendant');
    const el = list.querySelector('.is-cursor');
    if (el) { const top = el.offsetTop - list.offsetTop, h = el.offsetHeight; if (top - h < list.scrollTop) list.scrollTop = top - h; else if (top + h > list.scrollTop + list.clientHeight) list.scrollTop = top + h - list.clientHeight; }
    q('[data-title]').textContent = st.query ? `search: ${st.query} · ${rs.length} result(s)` : `${st.acct} · ${st.folder === 'Inbox' ? 'INBOX' : st.folder}`;
    if (!st.query) q('[data-title]').insertAdjacentHTML('afterbegin', '<span class="app">monospace.email — </span>');
  }
  function drawRead(keep) {
    const x = current(), top = read.scrollTop;
    if (!x) { read.innerHTML = p(st.query ? 'No messages match.' : 'Select a message — j/k to move, Enter or click to open.').replace('<p>', '<p class="dim">'); return; }
    const blocked = x.img === 'remote' && !st.remote.has(x.id);
    read.innerHTML = `<p><b>${esc(x.subject)}</b></p><p><i class="dim">From</i>  ${esc(x.from)} &lt;${esc(x.addr)}&gt;</p><p><i class="dim">Date</i>  ${x.date}</p>`
      + (x.sendAt ? `<p><i class="dim">Send</i>  <i class="key">${esc(x.sendAt)}</i></p>` : '')
      + (x.tags.length ? `<p><i class="dim">Tags</i>  <i class="key">${x.tags.map(t => '#' + esc(t)).join('  ')}</i></p>` : '') + '<p class="hr"></p>'
      + (blocked && !st.text ? '<p class="dim it">1 remote image(s) blocked to protect your privacy — press <b>i</b> to load them.</p>' : '')
      + x.body.map(l => l === '@img' ? (st.text ? '' : picture(x)) : l[0] === '#' ? `<p class="h">${md(l.slice(1))}</p>` : p(md(st.text ? l.replace(/\*/g, '') : l))).join('')
      + (x.file ? `<p class="ph">📎 ${esc(x.file)}</p>` : '');
    read.scrollTop = keep ? top : 0;
    st.fresh = null;
  }
  const TOUCH = [['j', 'Down', 'down'], ['k', 'Up', 'up'], ['i', 'Images', 'images'], ['r', 'Reply', 'reply'], ['a', 'Archive', 'archive'], ['O', 'Outbox', 'outbox']];
  const FOOT = [['c', 'Compose', 'compose'], ['r', 'Reply', 'reply'], ['a', 'Archive', 'archive'], ['d', 'Delete', 'trash'], ['t', 'Tags', 'tag'], ['/', 'Search', 'search'], ['i', 'Images', 'images'], ['O', 'Outbox', 'outbox'], ['q', 'Quit', 'quit']];
  function drawFoot() {
    q('[data-foot]').innerHTML = FOOT.map(([k, l, a]) => `<button type="button" tabindex="-1" data-act="${a}" data-k="${a}"><b>${k}</b> <span>${l}</span></button>`).join('') + '<button type="button" tabindex="-1" class="push" data-act="palette" data-k="palette"><b>^p</b> <span>palette</span></button>'
      + `<div class="tui__touch">${TOUCH.map(([k, l, a]) => `<button type="button" tabindex="-1" data-act="${a}"><b>${k}</b><span>${l}</span></button>`).join('')}</div>`;
  }
  function draw() { drawSide(); drawList(); drawRead(); q('.tui__r').textContent = themeName(); }

  let toastT, readT;
  function notify(t) { toast.textContent = t; toast.hidden = true; void toast.offsetWidth; toast.hidden = false; q('[data-say]').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => { toast.hidden = true; }, 3200); }

  /* the highlighted message opens, then counts as read a quarter of a second later, as in the app */
  function preview() {
    drawRead(); clearTimeout(readT);
    const x = current();
    if (x?.unread) readT = setTimeout(() => { if (current() === x) { x.unread = false; drawSide(); drawList(); } }, 250);
  }
  function move(d) { const n = rows().length; if (!n) return; const c = Math.max(0, Math.min(n - 1, st.cur + d)); if (c !== st.cur) { st.cur = c; st.text = false; drawList(); preview(); } }

  /* ---- windows over the client */
  let back = null, themingT;
  function open(html, focus) { toast.hidden = true; over.innerHTML = `<div class="tui__over">${html}</div>`; (focus ? over.querySelector(focus) : over.querySelector('input,textarea,button'))?.focus({ preventScroll: true }); }
  function close() { over.innerHTML = ''; st.modal = null; list.focus({ preventScroll: true }); }

  function compose(o) {
    st.modal = { kind: 'compose', ...o };
    open(`<form class="form-t" aria-label="${o.title}"><p><b>${o.title}</b>  <span class="dim for-keys">Ctrl+S send · Ctrl+D save draft · Esc cancel · body is Markdown</span></p>
      <label><span>To</span><input name="to" type="text" autocomplete="off" spellcheck="false" value="${esc(o.to || '')}"></label>
      <label><span>Subject</span><input name="subject" type="text" autocomplete="off" value="${esc(o.subject || '')}"></label>
      <textarea name="body" aria-label="Message">${esc(o.body || '')}</textarea>
      <div class="acts"><button class="go" type="submit">Send</button><button type="button" data-act="save">Save draft</button><button type="button" data-act="close">Cancel</button></div></form>`, o.to ? 'textarea' : 'input');
    const t = over.querySelector('textarea'); t.setSelectionRange(0, 0); t.scrollTop = 0;
  }
  function deliver(folder) {
    const f = over.querySelector('form'), to = f.to.value.trim();
    if (folder === 'Sent' && !to) { notify('Send failed: no recipients'); f.to.focus(); return; }
    mail.push(m(st.acct, folder, 'you', ME[st.acct], f.subject.value || '(no subject)', now(), f.body.value.trim().split('\n').filter(Boolean)));
    close(); draw();
    notify(folder === 'Sent' ? `✓ sent: sent to ${to}` : '✓ drafted: saved to Drafts');
  }
  function ask(title, value, ok, done) {
    st.modal = { kind: 'ask', done };
    open(`<form class="form-t form-t--s"><p>${esc(title)}</p><label><input name="value" type="text" aria-label="${esc(title)}" autocomplete="off" spellcheck="false" value="${esc(value)}"></label><div class="acts"><button class="go" type="submit">${ok}</button><button type="button" data-act="close">Cancel</button></div></form>`);
    over.querySelector('input').select();
  }
  function palette() {
    back = themeName(); st.modal = { kind: 'palette' };
    open(`<div class="form-t form-t--s" role="listbox" aria-label="Theme"><p><b>Theme</b>  <span class="dim for-keys">j/k to look · Enter to keep · Esc to go back</span></p><div class="themes">${Object.entries(THEMES).map(([n, c]) => `<button type="button" role="option" data-theme-name="${n}" aria-selected="${n === back}" style="--sw:${c}"><i></i>${n}</button>`).join('')}</div></div>`, '[aria-selected="true"]');
  }
  function setTheme(n, keep) {
    const page = document.documentElement; page.classList.add('is-theming'); clearTimeout(themingT); themingT = setTimeout(() => page.classList.remove('is-theming'), 400);
    if (n === 'tokyo-night') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = n;
    q('.tui__r').textContent = n;
    over.querySelectorAll('[data-theme-name]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.themeName === n)));
    if (keep) try { localStorage.setItem('monospace-theme', n === 'tokyo-night' ? '' : n); } catch { /* private window */ }
  }
  function drawOutbox() {
    const it = outbox[0]; st.modal = { kind: 'outbox' };
    open(`<div class="form-t"><p><b>Outbox &amp; Scheduled</b>  <span class="dim for-keys">y approve/send now · n reject/cancel · Esc close</span></p>
      ${it ? `<div class="row row--3 is-cursor" style="margin:8px 0"><span>#${it.id}</span><span>${esc(it.to)}</span><span>${esc(it.subject)}</span></div><p><i class="dim">To</i>    ${esc(it.to)}</p><p><i class="dim">Subj</i>  <b>${esc(it.subject)}</b></p><p>&nbsp;</p><p>${esc(it.body)}</p>` : '<p>Nothing waiting or scheduled. 🎉</p>'}
      <div class="acts">${it ? '<button class="go" type="button" data-act="approve">Approve / Send now</button><button type="button" data-act="reject">Reject / Cancel</button>' : ''}<button type="button" data-act="close">Close</button></div></div>`);
  }

  /* ---- actions, by the app's names */
  const act = {
    compose: () => compose({ title: 'New message' }),
    reply: () => { const x = current(); if (!x) return notify('Open a message first'); compose({ title: 'Reply', to: `${x.from} <${x.addr}>`, subject: /^re:/i.test(x.subject) ? x.subject : `Re: ${x.subject}`, body: `\n\nOn ${x.date}, ${x.from} wrote:\n${x.body.filter(l => l !== '@img').map(l => '> ' + l.replace(/[*#]/g, '')).join('\n')}` }); },
    forward: () => { const x = current(); if (!x) return notify('Open a message first'); compose({ title: 'Forward', subject: `Fwd: ${x.subject}`, body: `\n\n${x.body.filter(l => l !== '@img').map(l => l.replace(/[*#]/g, '')).join('\n')}` }); },
    edit: () => { const x = current(); if (!x || x.folder !== 'Drafts') return notify('Select a draft first (Drafts folder)'); compose({ title: 'Edit draft', subject: x.subject, body: x.body.join('\n') }); },
    schedule: () => { const x = current(); if (!x || x.folder !== 'Drafts') return notify('Only messages in Drafts can be scheduled (press c to compose)'); ask('Schedule draft — send at (e.g. 30m, 2h, tomorrow 09:00, YYYY-MM-DD HH:MM):', 'tomorrow 09:00', 'Schedule', v => { if (v) { x.sendAt = v; draw(); notify(`✓ scheduled: scheduled for ${v}`); } }); },
    archive: () => file('Archive'), trash: () => file('Trash'),
    unread: () => { const x = current(); if (x) { clearTimeout(readT); x.unread = !x.unread; drawSide(); drawList(); } },
    flag: () => { const x = current(); if (x) { x.flag = !x.flag; drawList(); } },
    tag: () => { const x = current(); if (!x) return notify('Select a message first'); ask('Tags (comma-separated; empty clears):', x.tags.join(', '), 'Save', v => { x.tags = [...new Set(v.split(',').map(t => t.trim()).filter(Boolean))]; drawList(); drawRead(); notify('Tags: ' + (x.tags.join(', ') || '(none)')); }); },
    search: () => { find.hidden = false; findIn.focus({ preventScroll: true }); findIn.select(); },
    images: () => { const x = current(); if (x?.img !== 'remote') return; if (st.remote.has(x.id)) st.remote.delete(x.id); else { st.remote.add(x.id); st.fresh = x.id; } st.text = false; drawRead(); const pic = read.querySelector('.pic'); if (pic) read.scrollTop = pic.offsetTop - 10; },
    html: () => { st.text = !st.text; drawRead(); },
    sync: () => { notify('Syncing…'); },
    outbox: drawOutbox,
    approve: () => { const it = outbox.shift(); if (!it) return; mail.push(m(it.acct, 'Sent', 'you', ME[it.acct], it.subject, now(), [it.body])); close(); draw(); notify(`✓ sent: sent to ${it.to}`); },
    reject: () => { const it = outbox.shift(); if (it) { close(); notify(`Rejected #${it.id}`); } },
    down: () => { list.focus({ preventScroll: true }); move(1); }, up: () => { list.focus({ preventScroll: true }); move(-1); },
    palette, close: () => { if (st.modal?.kind === 'palette') setTheme(back); close(); }, save: () => deliver('Drafts'),
    account: () => notify('The real client opens its sign-in steps here.'),
    folders: () => notify('Folders are fixed in this demo.'),
    back: () => { if (!find.hidden || st.query) { st.query = ''; findIn.value = ''; find.hidden = true; st.cur = 0; draw(); } list.focus({ preventScroll: true }); },
    open: () => { preview(); read.focus({ preventScroll: true }); },
    quit: () => { st.quit = true; over.innerHTML = '<div class="shell"><p><b class="ok">you@laptop</b> $ monospace</p><p><b class="ok">you@laptop</b> $ <i class="caret"></i></p><p>&nbsp;</p><p class="dim">Enter opens it again.</p></div>'; list.focus({ preventScroll: true }); },
  };
  function file(folder) {
    const x = current(); if (!x) return;
    x.folder = folder; clearTimeout(readT); draw(); notify(`Moved to ${folder}`);
  }
  const reopen = () => { st.quit = false; over.innerHTML = ''; draw(); };

  const KEYS = { j: () => move(1), k: () => move(-1), ArrowDown: () => move(1), ArrowUp: () => move(-1), Enter: act.open, c: act.compose, r: act.reply, R: act.reply, f: act.forward, e: act.edit, S: act.schedule, a: act.archive, d: act.trash, Delete: act.trash, '#': act.trash, u: act.unread, '*': act.flag, t: act.tag, '/': act.search, i: act.images, H: act.html, g: act.sync, O: act.outbox, A: act.account, N: act.folders, E: act.folders, X: act.folders, Escape: act.back, q: act.quit };

  function live() { if (!st.live) { st.live = true; root.classList.add('is-live'); } }
  function flash(k) { const b = [...q('[data-foot]').children].find(e => e.dataset.k === k); if (b) { b.style.opacity = '.5'; setTimeout(() => { b.style.opacity = ''; }, 120); } }

  root.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.isComposing || e.key === 'Tab') return;
    live();
    const field = e.target.matches('input, textarea'), kind = st.modal?.kind;
    if (st.quit) { if (e.key === 'Enter') { e.preventDefault(); reopen(); } return; }
    if (e.ctrlKey) {
      const k = e.key.toLowerCase();
      if (kind === 'compose' && k === 's') { e.preventDefault(); deliver('Sent'); }
      else if (kind === 'compose' && k === 'd') { e.preventDefault(); deliver('Drafts'); }
      else if (!kind && k === 'p') { e.preventDefault(); palette(); }
      return;
    }
    if (kind) {
      if (e.key === 'Escape') { e.preventDefault(); act.close(); return; }
      if (kind === 'palette') {
        const names = Object.keys(THEMES), i = names.indexOf(themeName()), d = { j: 1, ArrowDown: 1, k: -1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); const n = names[(i + d + names.length) % names.length]; setTheme(n); over.querySelector(`[data-theme-name="${n}"]`).focus({ preventScroll: true }); }
        else if (e.key === 'Enter') { e.preventDefault(); setTheme(themeName(), true); close(); }
      } else if (kind === 'outbox') { if (e.key === 'y') act.approve(); else if (e.key === 'n') act.reject(); }
      return;
    }
    if (field) {
      if (e.key === 'Escape') { e.preventDefault(); act.back(); }
      else if (e.key === 'Enter') { e.preventDefault(); st.query = findIn.value.trim(); st.cur = 0; if (!st.query) act.back(); else { draw(); list.focus({ preventScroll: true }); } }
      return;
    }
    if (e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.target === read && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) return;   // the reader scrolls
    const fn = KEYS[e.key];
    if (fn) { e.preventDefault(); fn(); const f = FOOT.find(x => x[0] === e.key); if (f) flash(f[2]); }
  });

  /* j or k on the page, with nothing focused and the client on screen, steps into it */
  document.addEventListener('keydown', e => {
    if (e.target !== document.body || e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'j' && e.key !== 'k')) return;
    const r = root.getBoundingClientRect();
    if (r.top > innerHeight - 160 || r.bottom < 160) return;
    e.preventDefault(); live(); list.focus({ preventScroll: true }); if (!st.quit) KEYS[e.key]();
  });

  root.addEventListener('submit', e => { e.preventDefault(); if (st.modal?.kind === 'compose') deliver('Sent'); else if (st.modal?.kind === 'ask') { const v = e.target.value.value.trim(), d = st.modal.done; close(); d(v); } });
  root.addEventListener('click', e => {
    live();
    if (st.quit) return reopen();
    const a = e.target.closest('[data-act]'), th = e.target.closest('[data-theme-name]'), f = e.target.closest('[data-folder]'), r = e.target.closest('[data-i]');
    if (th) { setTheme(th.dataset.themeName, true); close(); }
    else if (a) act[a.dataset.act]();
    else if (st.modal) { if (e.target.classList.contains('tui__over')) act.close(); }
    else if (f) { [st.acct, st.folder] = f.dataset.folder.split('/'); st.query = ''; findIn.value = ''; find.hidden = true; st.cur = 0; draw(); preview(); list.focus({ preventScroll: true }); }
    else if (r) { st.cur = +r.dataset.i; drawList(); preview(); list.focus({ preventScroll: true }); }
  });

  drawFoot(); draw();
}
