// lx-ux.js, migliorie d'uso dei Laboratori Export, primo giro (copia di prova del 5/12/2026, mai pubblicata).
// Solo scelte e disegno: nessun numero e nessun calcolo nuovi. Blocchi per proposta.

// proposta 4: "Leggi tutto" del quadro mercati e temi (si apre e si chiude con una classe, mai hidden)
document.querySelectorAll('button.lx-leggi').forEach((b) => b.addEventListener('click', () => {
  const box = document.getElementById(b.getAttribute('aria-controls'));
  if (!box) return;
  const aperto = box.classList.toggle('lx-chiuso') === false;
  b.setAttribute('aria-expanded', aperto ? 'true' : 'false');
  b.textContent = aperto ? 'Chiudi' : 'Leggi tutto';
}));

// proposta 5: andare da una scheda all'altra con le scelte gia' fatte (funzione "vai a")
LX.vaiA = function (tab) {
  const b = document.querySelector('.lx-tab[data-tab="' + tab + '"]');
  if (b) b.click();   // stesso percorso del clic sulla linguetta: indirizzo, scheda visibile, ridisegno
  const t = document.getElementById('schede');
  if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' });
};
// la scheda di Mercato e accesso esiste per la coppia filiera-Paese (dataset ma_stato)
LX.maEsiste = function (cpa, paese) {
  const s = dash.data('ma_stato');
  return s.status === 'ok' && s.data.some((r) => r.filiera_cpa === cpa && r.paese_cod === paese);
};
LX.apriMA = function (cpa, paese) {
  if (!LX.maEsiste(cpa, paese)) return;
  LX.maFil = cpa; LX.maPaese = paese; LX.maFam = '0';
  LX.vaiA('sez-ma');
  if (LX.maRidisegna) LX.maRidisegna();
};
dash.draw('grp-vai', (el) => {
  const c = LX.grpCoppiaInfo ? LX.grpCoppiaInfo() : null;
  el.replaceChildren();
  if (!c) return;
  if (!LX.maEsiste(c.cpa, c.paese_cod)) {
    const s = dash.data('ma_stato'), q = dash.data('filiere_dr');
    if (s.status !== 'ok' || q.status !== 'ok') return;
    const P = new Set(s.data.map((r) => r.paese_cod)), F = new Set(s.data.map((r) => r.filiera_cpa)), nF = new Set(q.data.map((r) => r.cpa)).size;
    const pf = !P.has(c.paese_cod), ff = !F.has(c.cpa);
    const t = pf && ff ? `Per questo Paese e per questa filiera la scheda Mercato e accesso non c'è: copre ${P.size} Paesi e ${F.size} filiere su ${nF}.`
      : pf ? `Per questo Paese la scheda Mercato e accesso non c'è: copre ${P.size} Paesi.`
      : ff ? `Per questa filiera la scheda Mercato e accesso non c'è: copre ${F.size} filiere su ${nF}.`
      : 'Per questa coppia la scheda Mercato e accesso non c\'è.';
    const p = document.createElement('p'); p.className = 'lx-note'; p.textContent = t; el.append(p);
    return;
  }
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'lx-ord lx-vai-btn';
  b.textContent = 'Apri Mercato e accesso: ' + c.filiera + ', ' + c.paese;
  b.addEventListener('click', () => LX.apriMA(c.cpa, c.paese_cod));
  el.append(b);
});

// proposta 14: introduzione intera solo nella prima scheda; nelle altre una riga con "Leggi di piu'"
(function () {
  const p = document.getElementById('come-funziona'), b = document.getElementById('intro-leggi');
  if (!p || !b) return;
  const metti = () => {
    const prima = (document.querySelector('.lx-tab[aria-selected="true"]') || {}).dataset;
    const corta = !(prima && prima.tab === 'sez-dr');
    p.classList.toggle('lx-corto', corta); p.classList.toggle('lx-due', !corta); p.classList.remove('lx-aperto');
    b.setAttribute('aria-expanded', 'false'); b.textContent = 'Leggi di più';
  };
  b.addEventListener('click', () => {
    const apri = p.classList.contains('lx-corto') || p.classList.contains('lx-due');
    if (!apri) { metti(); return; }
    p.classList.remove('lx-corto', 'lx-due'); p.classList.add('lx-aperto');
    b.setAttribute('aria-expanded', apri ? 'true' : 'false'); b.textContent = apri ? 'Chiudi' : 'Leggi di più';
  });
  document.querySelectorAll('.lx-tab').forEach((t) => t.addEventListener('click', metti));
  metti();
})();

// r4 (5/12/2026): colonna "Concentrata su" tolta dalla vista quando e' vuota per tutte le righe (classe, mai hidden sull'elemento disegnato)
(function () {
  const segna = (tb) => {
    const table = tb.closest('table');
    if (!table) return;
    const ths = [...table.querySelectorAll('thead th')];
    const i = ths.findIndex((th) => th.textContent.trim() === 'Concentrata su');
    if (i < 0) return;
    const righe = [...tb.querySelectorAll('tr')].filter((tr) => tr.children.length === ths.length);
    const vuota = righe.length > 0 && righe.every((tr) => !tr.children[i].textContent.trim());
    ths[i].classList.toggle('lx-col-off', vuota);
    righe.forEach((tr) => tr.children[i].classList.toggle('lx-col-off', vuota));
  };
  document.querySelectorAll('table').forEach((t) => {
    if (![...t.querySelectorAll('thead th')].some((th) => th.textContent.trim() === 'Concentrata su')) return;
    const tb = t.querySelector('tbody');
    if (!tb) return;
    new MutationObserver(() => segna(tb)).observe(tb, { childList: true, subtree: true, characterData: true });
    segna(tb);
  });
})();
