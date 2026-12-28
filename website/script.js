/* Everything on the page but the client in the hero (client.js): copy buttons, the picture handle,
   the keyboard, the outbox in Agents and the name in the footer. The page reads without any of it. */

/* ---- copy a command. Over plain http the clipboard API is missing, so fall back to a hidden field */
async function copy(text) {
  if (navigator.clipboard && window.isSecureContext) { try { await navigator.clipboard.writeText(text); return true; } catch { /* denied */ } }
  const t = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
  t.style.cssText = 'position:fixed;top:0;left:-999px'; const was = document.activeElement;
  document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* unsupported */ }
  t.remove(); was?.focus({ preventScroll: true }); return ok;
}
const said = Object.assign(document.createElement('p'), { className: 'sr-only' });
said.setAttribute('role', 'status'); document.querySelector('#install .wrap').append(said);
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  if (await copy(b.dataset.copy)) { b.classList.add('is-copied'); said.textContent = 'Copied'; setTimeout(() => { b.classList.remove('is-copied'); said.textContent = ''; }, 1800); }
  else getSelection().selectAllChildren(b.querySelector('code'));
}));

/* ---- half-blocks against pixels */
document.querySelectorAll('[data-compare]').forEach(el => {
  const r = el.querySelector('.shot__range'), set = () => el.style.setProperty('--x', `${r.value}%`);
  r.addEventListener('input', set); set();
});

/* ---- the keyboard answers to yours; it only listens */
const kb = document.querySelector('[data-keyboard]');
if (kb) {
  const say = kb.querySelector('[data-kb-say]'), SHIFTED = { '*': '8', '#': '3' };
  const caps = k => { k = SHIFTED[k] || (k.length === 1 ? k.toLowerCase() : k); return [...kb.querySelectorAll('.cap')].filter(c => c.dataset.key === k); };
  const tell = c => { if (c?.dataset.say) say.textContent = c.dataset.say; };
  addEventListener('keydown', e => { const cs = caps(e.key); cs.forEach(c => c.classList.add('is-down')); tell(cs[0]); });
  addEventListener('keyup', e => caps(e.key).forEach(c => c.classList.remove('is-down')));
  addEventListener('blur', () => kb.querySelectorAll('.is-down').forEach(c => c.classList.remove('is-down')));
  kb.addEventListener('pointerover', e => tell(e.target.closest('.is-lit')));
}

/* ---- approve or reject what the agent queued */
const pane = document.querySelector('[data-outbox-pane]');
if (pane) {
  const status = pane.querySelector('.row > :last-child'), mail = pane.querySelector('.mail'), foot = pane.querySelector('.tui__foot'), first = { status: status.textContent, foot: foot.innerHTML, mail: mail.innerHTML };
  mail.setAttribute('aria-live', 'polite');
  pane.addEventListener('click', e => {
    const b = e.target.closest('[data-outbox]'); if (!b) return;
    const k = b.dataset.outbox;
    if (k === 'again') { status.textContent = first.status; foot.innerHTML = first.foot; mail.innerHTML = first.mail; }
    else {
      status.textContent = k === 'y' ? 'sent' : 'rejected';
      mail.innerHTML = `<p class="ok">${k === 'y' ? '✓ sent: sent to priya@acme.example' : 'Rejected #7'}</p><p>&nbsp;</p><p>Nothing waiting or scheduled. 🎉</p>`;
      foot.innerHTML = '<button type="button" data-outbox="again"><b>u</b> Queue it again</button>';
    }
    foot.querySelector('button').focus({ preventScroll: true });
  });
}

/* ---- the block cursor sits on the letter under the pointer */
const cells = document.querySelector('[data-cells]');
if (cells && matchMedia('(hover: hover)').matches) cells.addEventListener('pointerover', e => {
  if (e.target.parentNode !== cells) return;
  cells.querySelector('.is-on')?.classList.remove('is-on'); e.target.classList.add('is-on');
});

/* ---- the menu marks the section on screen */
const links = new Map([...document.querySelectorAll('.nav__links a[href^="#"]')].map(a => [a.hash.slice(1), a]));
if (links.size) {
  const seen = new IntersectionObserver(es => es.forEach(e => { const a = links.get(e.target.id); if (e.isIntersecting) { links.forEach(l => l.removeAttribute('aria-current')); a?.setAttribute('aria-current', 'page'); } }), { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('main > section, footer.closing').forEach(s => seen.observe(s));
}
