// lx-sel.js, versione 6 (11/12/2026): nome interno delle DR composto come "DR Imprese " + dr_breve; il file nazionale non ha piu' la voce dr (nessun nome interno nella copia pubblica).
// lx-sel.js, versione 5 (nuove DR, 11/12/2026): motore e scheda con l'assetto delle 8 DR dal file nazionale (dr_ordine, moda_regioni, soglia_spazio_quota, reg_moda_righe), come motore_nuove_dr_v06.py; senza quell'assetto fa come la versione 4.
// lx-sel.js, versione 3 (proposta del 4/12/2026): scheda "Selezione di province". Prima il motore di calcolo (motore_selezione_v03.js, invariato), poi la scheda.
// v02: riga "vuota" tolta prima di ridisegnare una tabella (errore della lista Aprire vuota); calcolo fuori dai disegni, dopo il messaggio di caricamento o di calcolo;
// colonna Confronto: le quattro DR della moda con numero e nome completo, in un elenco che si apre con un clic.
// v03: i dati nazionali e di regione si preparano una volta sola, anche se la pagina li passa come oggetti nuovi a ogni giro di disegno
// (prima ogni giro azzerava il calcolo e la scheda restava su "Calcolo della selezione..."); il calcolo parte al primo tra disegno dello schermo e 50 ms.
// v04 (correzione del 4/12/2026): nomi di disegno propri della scheda (sel-graf-vuoto, sel-sopp-paese, sel-sopp-fil). I nomi sel-vuoto, sel-opp-paese e sel-opp-fil
// sono della scheda della DR (lx-dr.js): registrati anche qui, prendevano il posto dei disegni della scheda della DR (menu Paese, grafico e filtri vuoti).
// Motore di calcolo della selezione di province, v03 (JavaScript, per la pagina). Stesse regole di scripts/motore_selezione_v03.py:
// v03 (3/12/2026 sera): nelle righe Paese per filiera anche var_quota_italia_punti (31 Paesi: ricalcolata come in 3.2; 25 Paesi nuovi: valore della pagina, S20);
// nella lista Consolidare i campi mostra_valore e mostra_variazione (S14, S15), per la scheda Selezione di province (S26).
// 09_Regole_di_calcolo_Laboratori_Export_v8_proposta_v02_2026-12-03.md, sezione "Selezione di province" (S1-S22) e sezione 3.1.
// Valori in euro interi: le somme sono esatte (sotto 2^53). Un solo arrotondamento, commerciale, alla fine (G1); soglie sui valori esatti (G2).
(function (root) {
  'use strict';
  function rc(x, nd) {   // G1: toglie il rumore dei numeri a virgola mobile (9 decimali), poi arrotondamento da 5 in su
    if (x === null || x === undefined || !isFinite(x)) return null;
    nd = nd || 0;
    var v = Math.round(x * 1e9) / 1e9, f = Math.pow(10, nd);
    var r = Math.sign(v) * Math.floor(Math.abs(v) * f + 0.5 + 1e-9) / f;
    return r === 0 ? 0 : r;
  }
  function rm(x) { var r1 = rc(x, 1); return Math.abs(r1) >= 10 ? rc(x, 0) : r1; }   // G3
  function Dati(naz) {
    this.naz = naz; this.reg = {}; this.DR = {};
    for (var i = 0; i < naz.dr_righe.length; i++) { var r = naz.dr_righe[i]; this.DR[r[0] + '|' + r[1] + '|' + r[2]] = [r[3], r[4], r[5]]; }
  }
  Dati.prototype.aggiungiRegione = function (rg, obj) { this.reg[rg] = obj; };
  Dati.prototype.dr = function (d, c, p) { return this.DR[d + '|' + c + '|' + p] || [0, 0, 0]; };
  Dati.prototype.righeAree = function (aree) {
    var set = {}, out = [], regs = {}, self = this;
    aree.forEach(function (a) { set[a] = 1; regs[self.naz.aree[a].regione] = 1; });
    Object.keys(regs).sort().forEach(function (rg) {
      if (!self.reg[rg]) throw new Error('Regione non caricata: ' + rg);
      var R = self.reg[rg].righe;
      for (var i = 0; i < R.length; i++) if (set[R[i][0]]) out.push(R[i]);
    });
    return out;
  };
  function calcola(dati, aree) {
    var N = dati.naz, P = N.parametri, FIL = N.filiere, i, k;
    var drT = {}, regT = {};
    aree.forEach(function (a) { drT[N.aree[a].dr] = 1; regT[N.aree[a].regione] = 1; });
    var ORDDR = N.dr_ordine || null;
    var drToccate = ORDDR ? ORDDR.filter(function (d) { return drT[d]; }) : Object.keys(drT).map(Number).sort(function (a, b) { return a - b; });
    var S = {}, SDR = {}, isF = {}; FIL.forEach(function (c) { isF[c] = 1; });
    dati.righeAree(aree).forEach(function (r) {
      var key = r[1] + '|' + r[2], s = S[key] || (S[key] = [0, 0, 0]);
      s[0] += r[3]; s[1] += r[4]; s[2] += r[5];
      if (isF[r[1]]) { var k2 = N.aree[r[0]].dr + '|' + key, t = SDR[k2] || (SDR[k2] = [0, 0, 0]); t[0] += r[3]; t[1] += r[4]; t[2] += r[5]; }
    });
    function sv(c, p, j) { var s = S[c + '|' + p]; return s ? s[j] : 0; }
    function smed(c, p) { var s = S[c + '|' + p]; return s ? (s[0] + s[1] + s[2]) / 3 : 0; }
    var PAESI = N.paesi_analizzati, MODA = {}, ALLDR = ORDDR ? ORDDR.slice() : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    P.moda.forEach(function (c) { MODA[c] = 1; });
    var NUOVO = 'moda_regioni' in P, MREG = NUOVO ? P.moda_regioni : [], SREG = {};   // nuove DR: moda confrontata con le regioni del gruppo (G19), meno le province scelte (S10)
    if (NUOVO) {
      if (!dati.RM) { dati.RM = {}; N.reg_moda_righe.forEach(function (r) { dati.RM[r[0] + '|' + r[1] + '|' + r[2]] = [r[3], r[4], r[5]]; }); }
      dati.righeAree(aree).forEach(function (r) { var rg = N.aree[r[0]].regione; if (MODA[r[1]] && MREG.indexOf(rg) >= 0) { var k = rg + '|' + r[1] + '|' + r[2], t = SREG[k] || (SREG[k] = [0, 0, 0]); t[0] += r[3]; t[1] += r[4]; t[2] += r[5]; } });
    }
    function rmv(rg, c, p) { return dati.RM[rg + '|' + c + '|' + p] || [0, 0, 0]; }
    function srg(rg, c, p) { return SREG[rg + '|' + c + '|' + p] || [0, 0, 0]; }
    function base(c) { return MODA[c] ? P.dr_moda : ALLDR; }
    function sdr(d, c, p) { return SDR[d + '|' + c + '|' + p] || [0, 0, 0]; }
    function resto(c, p, j) { var t = 0; if (NUOVO && MODA[c]) { MREG.forEach(function (rg) { t += rmv(rg, c, p)[j] - srg(rg, c, p)[j]; }); return t; } base(c).forEach(function (d) { t += dati.dr(d, c, p)[j] - sdr(d, c, p)[j]; }); return t; }
    function rmed(c, p) { return (resto(c, p, 0) + resto(c, p, 1) + resto(c, p, 2)) / 3; }
    function partiMax(c, p) {   // S10: DR intere fuori dalla selezione e pezzi delle DR toccate; solo per il calcolo
      var mx = null;
      if (NUOVO && MODA[c]) { MREG.forEach(function (rg) { var v = rmv(rg, c, p), s = srg(rg, c, p), x = (v[0] + v[1] + v[2] - s[0] - s[1] - s[2]) / 3; if (x !== 0 && (mx === null || x > mx)) mx = x; }); return mx === null ? 0 : mx; }
      base(c).forEach(function (d) { var v = dati.dr(d, c, p), s = sdr(d, c, p), x = (v[0] + v[1] + v[2] - s[0] - s[1] - s[2]) / 3; if (x !== 0 && (mx === null || x > mx)) mx = x; });
      return mx === null ? 0 : mx;
    }
    var PER = FIL.filter(function (c) { return smed(c, 'WORLD') >= P.perimetro_min_eur; });
    var PERIM = 0; PER.forEach(function (c) { PERIM += smed(c, 'WORLD'); });
    var SOGLIA = NUOVO ? null : PERIM * P.soglia_quota;   // nuove DR: 3% dello spazio totale (N4), piu' sotto
    var peso = {}; FIL.forEach(function (c) { peso[c] = (c in P.pmi) ? P.pmi[c] / P.peso_pmi_base : 1; });
    var RISK = {}, ORO = {}; P.rischio70.forEach(function (p) { RISK[p] = 1; }); P.paesi_oro.forEach(function (p) { ORO[p] = 1; });
    var X = {}, CONC = {}, M = {}, MP = {}, EXPP = {};
    PER.forEach(function (c) {
      var wd = smed(c, 'WORLD'), wr = rmed(c, 'WORLD');
      PAESI.forEach(function (p) { if (smed(c, p) / wd > P.concentrata) CONC[c] = p; });
      PAESI.forEach(function (p) {
        var ed = smed(c, p), er = rmed(c, p);
        if (ed === 0 && er === 0) return;
        var qd = ed / wd, qr = wr ? er / wr : 0, mx = partiMax(c, p), mot = '';
        if (CONC[c]) mot = 'filiera concentrata';
        else if (c === 'CH24' && ORO[p]) mot = 'metallurgia verso Paese oro';
        else if (er > 0 && mx > P.trainata * er) mot = NUOVO ? (MODA[c] ? 'spazio non misurato: confronto trainato da una regione' : 'spazio non misurato: confronto trainato da una DR') : 'media trainata da una DR';   // G20
        else if (RISK[p]) mot = 'rischio SACE >70';
        var m = mot ? 0 : Math.max(0, qr - qd) * wd * peso[c];
        X[c + '|' + p] = { c: c, p: p, ed: ed, wd: wd, qd: qd, qr: qr, mot: mot, er: er, msz: Math.max(0, qr - qd) * wd * peso[c] }; M[c + '|' + p] = m;
        MP[p] = (MP[p] || 0) + m; EXPP[p] = (EXPP[p] || 0) + ed;
      });
    });
    if (NUOVO) { SOGLIA = 0; Object.keys(MP).forEach(function (p) { SOGLIA += MP[p]; }); SOGLIA *= P.soglia_spazio_quota; }   // N4: 3% dello spazio totale, tutti i Paesi analizzati (D38)
    var SOPRA = {}; Object.keys(MP).forEach(function (p) { if (MP[p] >= SOGLIA) SOPRA[p] = 1; });
    var ORD = Object.keys(EXPP).sort(function (a, b) { return EXPP[b] - EXPP[a] || (a < b ? 1 : -1); });
    var TOP = {}; ORD.slice(0, 10).forEach(function (p) { TOP[p] = 1; });
    function dom(p, c) {
      var v = (N.domanda[p] || {})[c];
      if (!v || !v[0] || p === P.paese_domanda_da_resto) return null;
      var im = (v[0] + v[1] + v[2]) / 3;
      return { im: im, g: (v[2] / v[0] - 1) * 100, q: (v[3] + v[4] + v[5]) / 3 / im * 100, dq: (v[5] / v[2] - v[3] / v[0]) * 100 };
    }
    function classe(g) { if (g === null) return 'senza_dato'; return g > P.mercato_soglia ? 'crescita' : (g < -P.mercato_soglia ? 'calo' : 'stabile'); }
    function vr_(a, b) { return a === 0 ? null : (b / a - 1) * 100; }
    var out = { aree: aree.slice().sort(), dr_toccate: drToccate, regioni_toccate: Object.keys(regT).sort() };
    var t25 = sv('ALL', 'WORLD', 2), t24 = sv('ALL', 'WORLD', 1), core = [], tot = 0;
    Object.keys(S).forEach(function (key) { var q = key.split('|'); if (q[0] === 'CORE' && q[1] !== 'WORLD') { core.push(S[key][2]); tot += S[key][2]; } });
    var hhi = 0; core.forEach(function (v) { hhi += Math.pow(v / tot * 100, 2); });
    var it22 = 0, s22 = 0;
    ALLDR.forEach(function (d) { FIL.forEach(function (c) { var v = dati.dr(d, c, 'WORLD'); it22 += (v[0] + v[1] + v[2]) / 3; }); });
    FIL.forEach(function (c) { s22 += smed(c, 'WORLD'); });
    var drTot = null;
    if (drToccate.length === 1) { drTot = 0; FIL.forEach(function (c) { var v = dati.dr(drToccate[0], c, 'WORLD'); drTot += (v[0] + v[1] + v[2]) / 3; }); }
    var voci = {}; ['ALL', 'CD19', 'CF21', 'CL301', 'ORO'].forEach(function (z) { voci[z] = rc(sv(z, 'WORLD', 2) / 1e9, 2); });
    out.testa = { export_2025_mld: rc(t25 / 1e9, 2), var_2025_pct: rc(vr_(t24, t25), 1), core_pmi_mld: rc(sv('CORE', 'WORLD', 2) / 1e9, 2), hhi: tot ? rc(hhi) : null,
      perimetro_mln: rc(PERIM / 1e6), soglia_mln: rc(SOGLIA / 1e6), n_approfondire: Object.keys(SOPRA).filter(function (p) { return TOP[p]; }).length,
      n_aprire: Object.keys(SOPRA).filter(function (p) { return !TOP[p]; }).length, voci_2025_mld: voci,
      peso_italia_pct: rc(s22 / it22 * 100, 1), peso_dr_pct: drTot ? rc(s22 / drTot * 100, 1) : null };
    var regs = out.regioni_toccate; out.testa.peso_regione_pct = null;
    if (regs.length === 1) { var den = 0; dati.reg[regs[0]].righe.forEach(function (r) { if (isF[r[1]] && r[2] === 'WORLD') den += (r[3] + r[4] + r[5]) / 3; }); out.testa.peso_regione_pct = den ? rc(s22 / den * 100, 1) : null; }
    out.filiere = PER.map(function (c) {
      var totm = 0, cl = { crescita: 0, stabile: 0, calo: 0, senza_dato: 0 }, sop = 0;
      PAESI.forEach(function (p) {
        var key = c + '|' + p; if (!(key in M)) return; var v = M[key]; totm += v; if (SOPRA[p]) sop += v;
        var d_ = P.filiere_senza_domanda.indexOf(c) < 0 ? dom(p, c) : null; cl[classe(d_ ? d_.g : null)] += v;
      });
      var e23 = sv(c, 'WORLD', 0), e25 = sv(c, 'WORLD', 2);
      return { cpa: c, filiera: N.nomi_filiere[c] || c, export_medio_mln: rc(smed(c, 'WORLD') / 1e6), export_2023_mln: rc(e23 / 1e6), export_2025_mln: rc(e25 / 1e6),
        var_23_25_pct: rc(vr_(e23, e25)), peso_su_perimetro_pct: rc(smed(c, 'WORLD') / PERIM * 100, 1), peso_pmi: rc(peso[c], 2),
        mancante_tutti_paesi_mln: rc(totm / 1e6), mancante_paesi_sopra_soglia_mln: rc(sop / 1e6), concentrata_su: CONC[c] ? (N.nomi_paesi[CONC[c]] || CONC[c]) : '',
        mancante_crescita_mln: rc(cl.crescita / 1e6), mancante_stabile_mln: rc(cl.stabile / 1e6), mancante_calo_mln: rc(cl.calo / 1e6), mancante_senza_dato_mln: rc(cl.senza_dato / 1e6),
        quota_mancante_crescita_pct: rc(totm / 1e6) ? rc(cl.crescita / totm * 100) : null,
        mostra_variazione: e23 >= P.soglia_cella_eur && e25 >= P.soglia_cella_eur };
    });
    if (NUOVO) out.filiere.forEach(function (f) {   // G21: Paesi con spazio non misurato e almeno 1 milione senza l'esclusione, senza i Paesi a rischio SACE sopra 70
      var n = 0; PAESI.forEach(function (p) { var x = X[f.cpa + '|' + p]; if (x && x.mot.indexOf('spazio non misurato') === 0 && !RISK[p] && x.msz >= P.elenco_mancante_eur) n++; }); f.righe_non_misurate = n;
    });
    out.filiere_anni = PER.map(function (c) {
      var o = { cpa: c }; N.anni.forEach(function (y, j) { o['export_' + y + '_mln'] = rc(sv(c, 'WORLD', j) / 1e6, 3); o['resto_' + y + '_mln'] = rc(resto(c, 'WORLD', j) / 1e6, 3); }); return o;
    });
    out.opportunita = [];
    PER.forEach(function (c) { PAESI.forEach(function (p) {
      var key = c + '|' + p, x = X[key]; if (!x) return;
      if (!(M[key] >= P.elenco_mancante_eur || x.ed >= P.elenco_export_eur)) return;
      var e23 = sv(c, p, 0), e25 = sv(c, p, 2), vd = vr_(e23, e25), vr = vr_(resto(c, p, 0), resto(c, p, 2)), giu;
      if (Math.min(e23, e25) < P.giudizio_min_eur) giu = 'piccolo';
      else if (Math.abs(vd) > P.giudizio_var_max) giu = 'forte';
      else if (vr === null) giu = '';
      else giu = vd - vr > P.giudizio_scarto ? 'meglio' : (vd - vr < -P.giudizio_scarto ? 'peggio' : 'allineata');
      var lp = TOP[p] ? 'consolidare' : ''; if (SOPRA[p]) lp = TOP[p] ? 'approfondire' : 'aprire';
      var d_ = dom(p, c), dn = (N.paesi_nuovi.indexOf(p) >= 0 && N.domanda_nuovi[p]) ? (N.domanda_nuovi[p][c] || null) : null;   // S20: valori della pagina
      out.opportunita.push({ cpa: c, paese_cod: p, export_medio_mln: rm(x.ed / 1e6), export_2023_mln: rm(e23 / 1e6), export_2025_mln: rm(e25 / 1e6),
        quota_sel_pct: rc(x.qd * 100, 1), quota_resto_italia_pct: rc(x.qr * 100, 1), vuoto_punti: rc((x.qr - x.qd) * 100, 1), export_mancante_mln: rm(M[key] / 1e6),
        escluso_perche: x.mot, var_sel_pct: rc(vd, 1), var_resto_italia_pct: rc(vr, 1), lettura: giu, lista_paese: lp, paese_sopra_soglia: SOPRA[p] ? 'sì' : 'no',
        otto: P.otto.indexOf(p) >= 0 ? 'sì' : 'no', import_paese_mln: d_ ? rc(d_.im) : (dn ? dn[0] : null), crescita_import_pct: d_ ? rc(d_.g, 1) : (dn ? dn[1] : null),
        quota_italia_pct: d_ ? rc(d_.q, 1) : (dn ? dn[2] : null), var_quota_italia_punti: d_ ? rc(d_.dq, 1) : ((dn && dn.length > 3) ? dn[3] : null), mercato_tendenza: d_ ? classe(d_.g) : ((dn && dn[1] !== null) ? classe(dn[1]) : ''),
        mostra_valore: x.ed >= P.soglia_cella_eur, mostra_resto: x.er >= P.soglia_cella_eur, mostra_variazione: e23 >= P.soglia_cella_eur && e25 >= P.soglia_cella_eur });
    }); });
    out.mancante_paese = {}; Object.keys(MP).forEach(function (p) { out.mancante_paese[p] = rc(MP[p] / 1e6, 1); });
    out.paesi = Object.keys(EXPP).sort().map(function (p) {
      var e23 = 0, e25 = 0; PER.forEach(function (c) { e23 += sv(c, p, 0); e25 += sv(c, p, 2); });
      var lst = TOP[p] ? 'Consolidare' : ''; if (SOPRA[p]) lst = TOP[p] ? 'Consolidare e approfondire' : 'Aprire';
      return { paese_cod: p, export_medio_mln: rc(EXPP[p] / 1e6, 1), peso_pct: rc(EXPP[p] / PERIM * 100, 1), posizione: ORD.indexOf(p) + 1, var_2023_25_pct: rc(vr_(e23, e25), 1),
        export_mancante_mln: rc((MP[p] || 0) / 1e6, 1), sopra_soglia: SOPRA[p] ? 'sì' : 'no', lista: lst };
    });
    out.liste = [];
    ORD.slice(0, 10).forEach(function (p, j) {
      var e23 = 0, e25 = 0, cs = [], okk = [], tAll = 0, te = 0, sg = 0;
      PER.forEach(function (c) { e23 += sv(c, p, 0); e25 += sv(c, p, 2); var x = X[c + '|' + p]; if (x) cs.push([x.ed, c]); });
      cs.forEach(function (z) { tAll += z[0]; var d_ = dom(p, z[1]); if (d_) { okk.push([z[0], d_]); te += z[0]; sg += z[0] * d_.g; } });
      var cov = cs.length ? te / tAll * 100 : 0;
      out.liste.push({ lista: 'Consolidare', ordine: j + 1, paese_cod: p, export_medio_mld: rc(EXPP[p] / 1e9, 2), peso_pct: rc(EXPP[p] / PERIM * 100, 1), var_23_25_pct: rc(vr_(e23, e25), 1),
        copertura_domanda_pct: okk.length ? rc(cov) : 0, domanda_cons_pct: (okk.length && cov >= P.copertura_min) ? rc(sg / te, 1) : null,
        mostra_valore: EXPP[p] >= P.soglia_cella_eur, mostra_variazione: e23 >= P.soglia_cella_eur && e25 >= P.soglia_cella_eur });
    });
    [['Approfondire', true], ['Aprire', false]].forEach(function (L) {
      var ps = Object.keys(SOPRA).filter(function (p) { return !!TOP[p] === L[1]; }).sort(function (a, b) { return MP[b] - MP[a] || (a < b ? 1 : -1); });
      ps.forEach(function (p, j) {
        var fm = PER.map(function (c) { return [M[c + '|' + p] || 0, c]; }).filter(function (z) { return z[0] > 0; }).sort(function (a, b) { return b[0] - a[0] || (a[1] < b[1] ? 1 : -1); });
        var row = { lista: L[0], ordine: j + 1, paese_cod: p, export_mancante_mln: rc(MP[p] / 1e6), filiere: fm.slice(0, 2).map(function (z) { return N.nomi_filiere[z[1]]; }).join(', ') };
        if (p === P.paese_domanda_da_resto) {
          var tw = 0, sg = 0; fm.forEach(function (z) { var a = resto(z[1], p, 0), b = resto(z[1], p, 2); if (a) { tw += z[0]; sg += z[0] * (b / a - 1) * 100; } });
          row.domanda_pct = tw ? rc(sg / tw) : null; row.quota_italia_pct = null; row.var_quota_punti = null; row.mercato_filiere_mld = null;
        } else {
          var tw2 = 0, sg2 = 0, sq = 0, sd = 0, im1 = 0, n1 = 0;
          fm.forEach(function (z) { var d_ = dom(p, z[1]); if (!d_) return; tw2 += z[0]; sg2 += z[0] * d_.g; sq += z[0] * d_.q; sd += z[0] * d_.dq; if (z[0] >= P.liste_mercato_min_eur) { im1 += d_.im; n1++; } });
          row.domanda_pct = tw2 ? rc(sg2 / tw2) : null; row.quota_italia_pct = tw2 ? rc(sq / tw2, 1) : null; row.var_quota_punti = tw2 ? rc(sd / tw2, 1) : null;
          row.mercato_filiere_mld = n1 ? rc(im1 / 1000, 1) : null;
        }
        out.liste.push(row);
      });
    });
    return out;
  }
  var api = { Dati: Dati, calcola: calcola, rc: rc, rm: rm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MotoreSelezione = api;
})(this);

// Scheda "Selezione di province", v03 (proposta del 4/12/2026, regole v8 sezione 3.7, S1-S27).
// Stessa impaginazione della scheda della DR (S26): riquadri uguali ricalcolati sulla selezione con il motore qui sopra,
// riquadri che valgono solo per DR nascosti con una riga scritta nella pagina. La scheda della DR non cambia.
// Regola della pagina: nei disegni mai hidden sull'elemento disegnato; un elemento che può restare vuoto si svuota e si nasconde con :empty.
(function () {
  const EST = true;   // copia pubblica: true
  const N = LX.N, f = LX.f, fmt = LX.fmt;
  const STELLA = EST ? '' : ' ★';
  const COL = { grigio: 'var(--cds-chart-muted)', scuro: 'var(--color-fg-muted)' };
  const S = LX.sel = { scelte: new Set(), regione: '', paese: '', fil: '', soglia: false, vuoto: '', cresc: false, ord: 'medio', res: null, chiave: '', stato: 'vuota' };
  const SOTTO = 'sotto 1 milione';
  // tabella senza righe: una riga sola con il messaggio
  // v02: la riga del messaggio non ha dati: si toglie prima di ogni ridisegno della tabella (altrimenti la chiave della riga si legge su undefined)
  const pulisci = (tb) => { tb.querySelectorAll('tr.lx-vuota').forEach((x) => x.remove()); };
  const vuota = (tb, n, testo) => { d3.select(tb).selectAll('tr').remove(); const tr = document.createElement('tr'); tr.className = 'row-muted lx-vuota'; const td = document.createElement('td'); td.colSpan = n; td.textContent = testo; tr.append(td); tb.append(tr); };

  // ---------- dati: file nazionale e file per regione (caricati solo quando servono, S22) ----------
  let NAZ = null, NAZsrc = null, DATI = null, ITA = null;
  const REGsrc = {};
  function naz() {
    const s = dash.data('sel_nazionale');
    if (s.status !== 'ok') return null;
    // v03: si rifà solo se il contenuto cambia (numero di righe e chiavi), non per un oggetto nuovo con gli stessi dati
    const firma = s.data.length + '|' + s.data.map((r) => r.chiave).join(',');
    if (NAZsrc !== firma) {
      const o = {}; s.data.forEach((r) => { o[r.chiave] = JSON.parse(r.json); });
      NAZ = o; NAZsrc = firma; DATI = new MotoreSelezione.Dati(o); ITA = null; S.chiave = '';
      Object.keys(REGsrc).forEach((k) => { delete REGsrc[k]; });
    }
    return NAZ;
  }
  const idReg = (rg) => NAZ.regioni[rg].file.replace(/_v\d+\.json$/, '');
  function regione(rg) {
    const s = dash.data(idReg(rg));
    if (s.status !== 'ok') return s.status;
    if (REGsrc[rg] !== s.data.length) {   // v03: una regione si aggiunge una volta; si rifà solo se cambia il numero di righe
      DATI.aggiungiRegione(rg, { righe: s.data.map((r) => [r.a, r.c, r.p, r.v1, r.v2, r.v3]) });
      REGsrc[rg] = s.data.length; S.chiave = '';
    }
    return 'ok';
  }
  const nomeDR = (d) => (NAZ.dr_ordine ? (EST ? NAZ.dr_pubblico[d] : 'DR Imprese ' + NAZ.dr_breve[d]) : (EST ? NAZ.dr[d] : 'DR ' + d + ' - ' + NAZ.dr[d]));   // G12: nuove DR con il nome completo, copia pubblica con il nome del territorio
  const nomeP = (p) => NAZ.nomi_paesi[p] || p;
  const nomeF = (c) => NAZ.nomi_filiere[c] || c;
  const motivo = (m) => (EST ? String(m || '').replace('media trainata da una DR', 'media trainata da un territorio').replace('confronto trainato da una DR', 'confronto trainato da un territorio') : (m || ''));   // S25
  const areeDR = (d) => Object.keys(NAZ.aree).filter((a) => NAZ.aree[a].dr === d);

  // export dell'Italia (somma delle 12 DR) per filiera e anno, sul mondo: serve al resto d'Italia dei tre numeri in testa alle filiere
  function italia() {
    if (ITA) return ITA;
    ITA = {};
    NAZ.dr_righe.forEach((r) => { if (r[2] !== 'WORLD') return; const t = ITA[r[1]] || (ITA[r[1]] = [0, 0, 0]); t[0] += r[3]; t[1] += r[4]; t[2] += r[5]; });
    return ITA;
  }

  // ---------- calcolo e righe nello stesso formato della scheda della DR ----------
  function risultato() {
    if (!naz()) { S.stato = dash.data('sel_nazionale').status === 'error' ? 'errore' : 'carica'; return null; }
    const aree = [...S.scelte].filter((a) => NAZ.aree[a]).sort();
    if (!aree.length) { S.stato = 'vuota'; S.res = null; S.chiave = ''; return null; }
    const st = [...new Set(aree.map((a) => NAZ.aree[a].regione))].map(regione);
    if (st.includes('error')) { S.stato = 'errore'; return null; }
    if (st.some((x) => x !== 'ok')) { S.stato = 'carica'; return null; }
    const k = aree.join(',');
    if (S.chiave === k && S.res) { S.stato = 'ok'; return S.res; }
    // v02: il calcolo non gira dentro un disegno. Si mostra il messaggio, si lascia disegnare il browser, poi si calcola una volta e si ridisegna.
    S.stato = 'calcolo'; S.res = null;
    if (S.inCorso !== k) {
      S.inCorso = k;
      let via = false;   // v03: parte al primo tra disegno dello schermo e 50 ms (a finestra non mostrata il disegno non arriva)
      const parti = (go) => { if (via) return; via = true; setTimeout(go, 0); };
      const go = () => {
        const ora = [...S.scelte].filter((a) => NAZ.aree[a]).sort().join(',');
        if (ora !== k) { if (S.inCorso === k) S.inCorso = ''; return; }   // la scelta e' cambiata nel frattempo: vale l'ultima
        S.res = trasforma(MotoreSelezione.calcola(DATI, aree), aree); S.chiave = k; S.inCorso = ''; S.stato = 'ok';
        setTimeout(() => ridisegna(), 0);   // il disegno in un momento separato dal calcolo
      };
      requestAnimationFrame(() => parti(go)); setTimeout(() => parti(go), 50);
    }
    return null;
  }
  function trasforma(o, aree) {
    const P = NAZ.parametri, rc = MotoreSelezione.rc, t = o.testa, v = t.voci_2025_mld;
    const otto = (p) => (P.otto.indexOf(p) >= 0 ? 'sì' : 'no');
    const testa = Object.assign({}, t, {
      perimetro_cap16_mln: t.perimetro_mln,
      // come nella scheda della DR: voci dalla più grande, senza quelle che arrotondate fanno 0,00
      passaggio_core: `${f.mld(v.ALL)} totale` + [['raffinati', v.CD19], ['farmaci', v.CF21], ['navi', v.CL301], ['oro', v.ORO]].filter((x) => N(x[1]) > 0)
        .sort((x, y) => y[1] - x[1]).map((x) => ` - ${x[0]} ${f.mld(x[1])}`).join('') + ` = ${f.mld(t.core_pmi_mld)} mld`,
    });
    const opp = o.opportunita.map((r) => ({
      chiave: r.cpa + '|' + r.paese_cod, cpa: r.cpa, filiera: nomeF(r.cpa), paese_cod: r.paese_cod, paese: nomeP(r.paese_cod),
      lista_paese: r.lista_paese, paese_sopra_soglia: r.paese_sopra_soglia, otto: r.otto,
      export_dr_medio_mln: r.export_medio_mln, quota_dr_pct: r.quota_sel_pct, quota_resto_italia_pct: r.quota_resto_italia_pct, vuoto_punti: r.vuoto_punti,
      export_mancante_mln: r.export_mancante_mln, escluso_perche: r.escluso_perche || null, import_paese_mln: r.import_paese_mln, crescita_import_pct: r.crescita_import_pct,
      quota_italia_pct: r.quota_italia_pct, var_quota_italia_punti: r.var_quota_italia_punti, var_dr_pct: r.var_sel_pct, var_resto_italia_pct: r.var_resto_italia_pct,
      lettura_dr: r.lettura, mercato_tendenza: r.mercato_tendenza, mostra_valore: r.mostra_valore, mostra_resto: r.mostra_resto, mostra_variazione: r.mostra_variazione,
    }));
    const liste = o.liste.map((r) => Object.assign({}, r, { chiave: r.lista + '|' + r.paese_cod, paese: nomeP(r.paese_cod), otto: otto(r.paese_cod) === 'sì' }));
    const moda = P.moda_regioni ? 'regioni della moda di PMI (' + P.moda_regioni.join(', ') + '), senza le province scelte' : (EST ? 'territori della moda di PMI (' : 'DR della moda di PMI (') + P.dr_moda.map((d) => (EST ? NAZ.dr[d] : nomeDR(d))).join('; ') + ')';
    // export della selezione sul mondo per filiera e anno, valori esatti in euro
    const SEL = {};
    DATI.righeAree(aree).forEach((r) => { if (r[2] !== 'WORLD') return; const s = SEL[r[1]] || (SEL[r[1]] = [0, 0, 0]); s[0] += r[3]; s[1] += r[4]; s[2] += r[5]; });
    const I = italia();
    const anni = new Map(o.filiere_anni.map((a) => {
      const x = Object.assign({}, a);
      NAZ.anni.forEach((y, j) => { x['altre11_' + y + '_mln'] = rc(((I[a.cpa] || [0, 0, 0])[j] - (SEL[a.cpa] || [0, 0, 0])[j]) / 1e6, 3); });
      return [a.cpa, x];
    }));
    const filiere = o.filiere.map((r) => Object.assign({}, r, {
      chiave: r.cpa, quota_pmi_settore_pct: (r.cpa in P.pmi) ? rc(P.pmi[r.cpa] * 100) : null,
      confronto: P.moda.indexOf(r.cpa) >= 0 ? moda : "resto d'Italia",
    }));
    return { aree, dr: o.dr_toccate, regioni: o.regioni_toccate, testa, opp, liste, filiere, anni, mancante: new Map(Object.entries(o.mancante_paese)) };
  }
  LX.selRisultato = risultato;

  // ---------- testi ----------
  // variazione della selezione (S15): solo se 2023 e 2025 sono almeno 1 milione; sopra +100% "oltre +100%"
  const vS = (v, mostra) => (!mostra || N(v) === null ? '' : N(v) > 100 ? 'oltre +100%' : f.pct(N(v)));
  const vSc = (v, mostra) => (!mostra || N(v) === null ? '' : LX.sc(v));
  function nomeSelezione(R) {
    const n = R.aree.length;
    if (R.dr.length === 1) {
      const tutte = areeDR(R.dr[0]);
      if (tutte.length === n) return (EST ? 'Tutte le province del territorio ' : 'Tutte le province della ') + nomeDR(R.dr[0]);
    }
    return 'Selezione di ' + (n === 1 ? '1 provincia' : n + ' province') + (EST ? ', territori: ' : ': ') + R.dr.map(nomeDR).join('; ');
  }

  // ---------- scelta delle province ----------
  const TUTTI = ['sel-regione', 'sel-province', 'sel-scorciatoia', 'sel-scelte', 'sel-nome', 'sel-pesi', 'sel-stato', 'sel-v',
    'sel-liste-c', 'sel-liste-a', 'sel-liste-o', 'sel-sel-vuoto', 'sel-graf-vuoto', 'sel-matrice', 'sel-sopp-paese', 'sel-sopp-fil', 'sel-tab-opp',
    'sel-anni-frase', 'sel-anni-tot', 'sel-anni-var', 'sel-tab-anni', 'sel-scala'];
  const ridisegna = (nomi) => (nomi || TUTTI).forEach((n) => dash.draw(n));
  function cambia() { S.paese = ''; S.fil = ''; S.vuoto = ''; ridisegna(); }

  dash.draw('sel-regione', (sel) => {
    if (!naz()) { sel.replaceChildren(new Option('-', '')); return; }
    const rr = Object.keys(NAZ.regioni).sort((a, b) => a.localeCompare(b, 'it'));
    sel.replaceChildren(new Option('Scegli una regione', ''), ...rr.map((r) => new Option(r, r)));
    sel.value = S.regione;
    sel.onchange = () => { S.regione = sel.value; ridisegna(['sel-province']); };
  });
  dash.draw('sel-province', (el) => {
    el.replaceChildren();
    if (!naz() || !S.regione) return;
    const aa = NAZ.regioni[S.regione].aree.slice().sort((a, b) => NAZ.aree[a].nome.localeCompare(NAZ.aree[b].nome, 'it'));
    aa.forEach((a) => {
      const l = document.createElement('label'), c = document.createElement('input');
      c.type = 'checkbox'; c.value = a; c.checked = S.scelte.has(a);
      c.onchange = () => { if (c.checked) S.scelte.add(a); else S.scelte.delete(a); cambia(); };
      const nome = NAZ.aree[a].nome + (aa.length === 1 && S.regione === 'Sardegna' ? ' (tutta la regione, S2)' : '');
      l.append(c, document.createTextNode(' ' + nome));
      el.append(l);
    });
  });
  dash.draw('sel-scorciatoia', (sel) => {
    if (!naz()) { sel.replaceChildren(new Option('-', '')); return; }
    const dd = NAZ.dr_ordine ? NAZ.dr_ordine.slice() : Object.keys(NAZ.dr).map(Number).sort((a, b) => a - b);
    const voci = dd.map((d) => new Option(nomeDR(d), String(d)));
    if (NAZ.dr_ordine && NAZ.dr_macro && !EST) {   // G18: due gruppi per macro regione, nell'ordine dell'ordine di servizio
      const gr = []; dd.forEach((d, i) => { const m = NAZ.dr_macro[d]; let g = gr.find((x) => x.label === m); if (!g) { g = document.createElement('optgroup'); g.label = m; gr.push(g); } g.append(voci[i]); });
      sel.replaceChildren(new Option('Scegli una DR', ''), ...gr);
    } else sel.replaceChildren(new Option(EST ? 'Scegli un territorio' : 'Scegli una DR', ''), ...voci);
    sel.value = '';
    sel.onchange = () => {
      const d = NAZ.dr_ordine ? sel.value : +sel.value; if (!d) return;
      const aa = areeDR(d); S.scelte = new Set(aa);
      S.regione = NAZ.aree[aa[0]].regione; cambia();
    };
  });
  document.querySelectorAll('#sel-tutta').forEach((b) => b.addEventListener('click', () => {
    if (!naz() || !S.regione) return;
    NAZ.regioni[S.regione].aree.forEach((a) => S.scelte.add(a)); cambia();
  }));
  document.querySelectorAll('#sel-togli').forEach((b) => b.addEventListener('click', () => { S.scelte = new Set(); cambia(); }));

  dash.draw('sel-scelte', (el) => {
    el.replaceChildren();
    if (!naz() || !S.scelte.size) return;
    const nn = [...S.scelte].filter((a) => NAZ.aree[a]).map((a) => NAZ.aree[a].nome).sort((a, b) => a.localeCompare(b, 'it'));
    el.textContent = 'Province scelte (' + nn.length + '): ' + nn.join(', ') + '.';
  });
  dash.draw('sel-nome', (el) => { const R = risultato(); el.replaceChildren(); if (R) el.textContent = nomeSelezione(R); });
  dash.draw('sel-pesi', (el) => {
    const R = risultato(); el.replaceChildren(); if (!R) return;
    const t = R.testa, p = ["Peso della selezione sull'export delle 22 filiere, media 2023-2025: " + f.dec(t.peso_italia_pct) + "% dell'Italia (107 province)"];
    if (t.peso_regione_pct !== null) p.push(f.dec(t.peso_regione_pct) + '% della regione ' + R.regioni[0]);
    if (t.peso_dr_pct !== null) p.push(f.dec(t.peso_dr_pct) + (EST ? '% del territorio ' : '% della ') + nomeDR(R.dr[0]));
    el.textContent = p.join('; ') + '.';
  });
  dash.draw('sel-stato', (el) => {
    risultato(); el.replaceChildren();
    const m = { vuota: 'Scegli almeno una provincia: i riquadri qui sotto si riempiono con i numeri della selezione.', carica: NAZ ? 'Caricamento dei dati della regione...' : 'Caricamento dei dati...', calcolo: 'Calcolo della selezione...', errore: 'Caricamento non riuscito.' }[S.stato];
    if (m) el.textContent = m;
  });

  // ---------- numeri in testa ----------
  dash.draw('sel-v', (el) => {
    const R = risultato();
    const v = R ? R.testa[el.dataset.field] : null;
    if (v === null || v === undefined || v === '') { el.textContent = '-'; return; }
    el.textContent = el.dataset.fmt === 'text' ? String(v) : f[el.dataset.fmt](+v);
  });

  // ---------- le tre liste ----------
  function lista(tb, nome) {
    const R = risultato();
    if (!R) { tb.replaceChildren(); return; }
    const rows = R.liste.filter((r) => r.lista === nome);
    const paese = { text: (r) => r.paese + (r.otto ? STELLA : '') };
    pulisci(tb);
    if (nome === 'Consolidare') {
      rows.sort((a, b) => a.ordine - b.ordine);
      LX.rows(tb, rows, [
        paese,
        { n: 1, text: (r) => (r.mostra_valore ? fmt(r.export_medio_mld, 'mld') : SOTTO) },
        { n: 1, text: (r) => (r.mostra_valore ? fmt(r.peso_pct, 'dec') : '') },
        { n: 1, text: (r) => vS(r.var_23_25_pct, r.mostra_variazione), cls: (r) => vSc(r.var_23_25_pct, r.mostra_variazione) },
        { n: 1, text: (r) => fmt(r.domanda_cons_pct, 'pct'), cls: (r) => LX.sc(r.domanda_cons_pct) },
      ], (r) => encodeURIComponent(r.chiave));
      return;
    }
    rows.sort((a, b) => a.ordine - b.ordine);
    LX.rows(tb, rows, [
      paese,
      { n: 1, text: (r) => fmt(r.export_mancante_mln, 'int') },
      { text: (r) => r.filiere || '' },
      { n: 1, text: (r) => fmt(r.mercato_filiere_mld, 'dec') },
      { n: 1, text: (r) => fmt(r.domanda_pct, 'pct'), cls: (r) => LX.sc(r.domanda_pct) },
      { n: 1, text: (r) => fmt(r.quota_italia_pct, 'dec') },
      { n: 1, text: (r) => fmt(r.var_quota_punti, 'pt'), cls: (r) => LX.sc(r.var_quota_punti) },
    ], (r) => encodeURIComponent(r.chiave));
    if (!rows.length) vuota(tb, 7, 'Nessun Paese sopra la soglia della selezione.');
  }
  dash.draw('sel-liste-c', (tb) => lista(tb, 'Consolidare'));
  dash.draw('sel-liste-a', (tb) => lista(tb, 'Approfondire'));
  dash.draw('sel-liste-o', (tb) => lista(tb, 'Aprire'));

  // ---------- come nasce lo spazio ----------
  const oppR = () => { const R = risultato(); return R ? R.opp : []; };
  const totPer = (rows, k) => d3.rollups(rows, (v) => d3.sum(v, (r) => N(r.export_mancante_mln)), (r) => r[k]).sort((a, b) => b[1] - a[1]).map((d) => d[0]);
  dash.draw('sel-sel-vuoto', (sel) => {
    const R = risultato();
    if (!R) { sel.replaceChildren(); return; }
    const est = R.liste.filter((r) => r.lista !== 'Consolidare').map((r) => r.paese);
    const list = [...new Set(est.concat(totPer(R.opp, 'paese')))];
    if (!S.vuoto || !list.includes(S.vuoto)) S.vuoto = list[0] || '';
    sel.replaceChildren(...[...list].sort((a, b) => a.localeCompare(b, 'it')).map((p) => new Option(p, p)));
    sel.value = S.vuoto;
    sel.onchange = () => { S.vuoto = sel.value; dash.draw('sel-graf-vuoto'); };
  });
  dash.draw('sel-graf-vuoto', (el) => {
    const R = risultato();
    el.replaceChildren();
    if (!R) { el.textContent = '-'; return; }
    if (!S.vuoto) dash.draw('sel-sel-vuoto');
    const rows = R.opp.filter((r) => r.paese === S.vuoto && N(r.export_mancante_mln) > 0)
      .sort((a, b) => N(b.export_mancante_mln) - N(a.export_mancante_mln)).slice(0, 12);
    if (!rows.length) { el.textContent = 'Nessuna filiera con export mancante verso questo Paese.'; return; }
    const W = el.clientWidth || 600, bh = 26, m = { t: 22, r: 70, b: 8, l: 10 };
    const svg = d3.select(el).append('svg').attr('width', '100%').attr('role', 'img').attr('aria-label', "Quota del Paese nell'export della selezione e del resto d'Italia per filiera");
    const labs = svg.append('g').selectAll('text').data(rows).join('text').attr('class', 'lab2').text((r) => r.filiera);
    let lw = 0; labs.each(function () { lw = Math.max(lw, this.getComputedTextLength()); });
    m.l = EST ? Math.min(lw + 14, Math.max(80, W * 0.4)) : Math.min(lw + 14, W * 0.4);
    if (EST) LX.accorcia(labs, m.l - 12);
    const H = m.t + m.b + rows.length * bh;
    svg.attr('viewBox', `0 0 ${W} ${H}`);
    const qd = (r) => (r.mostra_valore ? N(r.quota_dr_pct) : null), qr = (r) => (r.mostra_resto ? N(r.quota_resto_italia_pct) : null);   // S13, S14
    const xm = d3.max(rows, (r) => Math.max(qd(r) || 0, qr(r) || 0)) || 1;
    const x = d3.scaleLinear().domain([0, xm]).nice().range([m.l, W - m.r]);
    const y = d3.scaleBand().domain(rows.map((r) => r.chiave)).range([m.t, H - m.b]).padding(0.3);
    labs.attr('x', m.l - 8).attr('text-anchor', 'end').attr('y', (r) => y(r.chiave) + y.bandwidth() / 2 + 4);
    svg.append('g').attr('transform', `translate(0,${m.t})`).call(d3.axisTop(x).ticks(Math.max(2, Math.floor(EST ? (W - m.l - m.r) / 70 : W / 120))).tickFormat((v) => f.int(v) + '%'))
      .call((g) => g.selectAll('line,path').style('stroke', 'var(--cds-chart-axis)'));
    const tip = LX.tip(el);
    const g = svg.append('g').selectAll('g').data(rows).join('g');
    const cy = (r) => y(r.chiave) + y.bandwidth() / 2;
    g.filter((r) => qd(r) !== null && qr(r) !== null).append('line').attr('x1', (r) => x(qd(r))).attr('x2', (r) => x(qr(r))).attr('y1', cy).attr('y2', cy).style('stroke', 'var(--cds-chart-muted)').style('stroke-width', 3);
    g.filter((r) => qr(r) !== null).append('circle').attr('cx', (r) => x(qr(r))).attr('cy', cy).attr('r', 6).style('fill', 'var(--color-bg)').style('stroke', dash.colors[0]).style('stroke-width', 2);
    g.filter((r) => qd(r) !== null).append('circle').attr('cx', (r) => x(qd(r))).attr('cy', cy).attr('r', 6).style('fill', dash.colors[0]);
    g.append('text').attr('x', W - 4).attr('text-anchor', 'end').attr('y', (r) => cy(r) + 4).text((r) => f.m(N(r.export_mancante_mln)) + ' mln');
    const qTxt = (r) => (qd(r) !== null ? `nel Paese va ${LX.il(f.dec(qd(r)) + '%')} dell'export della selezione` : `l'export della selezione nel Paese è sotto 1 milione`) +
      (qr(r) !== null ? ` e ${LX.il(f.dec(qr(r)) + '%')} di quello del resto d'Italia.` : '.');
    g.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', (r) => y(r.chiave)).attr('height', y.bandwidth()).style('fill', 'transparent')
      .on('pointerenter pointermove', (ev, r) => tip.show(ev, `${r.filiera}, ${r.paese}, media 2023-2025: ${qTxt(r)} Export mancante ${f.m(N(r.export_mancante_mln))} mln l'anno.` + (N(r.import_paese_mln) !== null ? ` Il Paese importa ${f.int(N(r.import_paese_mln))} mln l'anno (media 2023-25), ${f.pctd(N(r.crescita_import_pct))} dal 2023 al 2025.` : '')))
      .on('pointerleave', () => tip.hide());
  });

  // ---------- matrice filiere per Paesi ----------
  const lettura = function (r) {
    const l = r.lettura_dr, vd = N(r.var_dr_pct), vr = N(r.var_resto_italia_pct), g = N(r.crescita_import_pct);
    if (l === 'piccolo' || !l) return ' Export della selezione sotto 10 mln in un anno: troppo piccolo per un confronto.';
    const base = ` Export della selezione 2023-25: ${vS(vd, r.mostra_variazione) || '-'} (resto d'Italia ${f.pct(vr)}` + (g !== null ? `, mercato ${f.pct(g)})` : ')');
    if (l === 'forte') return base + ': variazione molto forte (oltre il 50%), da verificare.';
    if (l === 'peggio') return base + ": la selezione va peggio del resto d'Italia.";
    if (l === 'meglio') return base + ": la selezione va meglio del resto d'Italia.";
    return base + ": la selezione è in linea con il resto d'Italia.";
  };
  dash.draw('sel-matrice', (el) => {
    const R = risultato();
    el.replaceChildren();
    if (!R) { el.textContent = '-'; return; }
    const rows = R.opp.filter((r) => N(r.export_mancante_mln) > 0 && (!S.cresc || LX.tend(r) === 'crescita'));
    if (!rows.length) { el.textContent = S.cresc ? 'Nessuna filiera con export mancante in un mercato in crescita.' : 'Nessun export mancante per questa selezione.'; return; }
    const byP = d3.rollups(rows, (v) => ({ tot: d3.sum(v, (r) => N(r.export_mancante_mln)), sopra: v[0].paese_sopra_soglia === 'sì', otto: v[0].otto === 'sì' }), (r) => r.paese);
    byP.sort((a, b) => (b[1].sopra - a[1].sopra) || (b[1].tot - a[1].tot));
    const paesi = byP.slice(0, 10);
    const fil = d3.rollups(rows, (v) => d3.sum(v, (r) => N(r.export_mancante_mln)), (r) => r.filiera).sort((a, b) => b[1] - a[1]).slice(0, 12).map((d) => d[0]);
    const cell = new Map(rows.map((r) => [r.filiera + '|' + r.paese, r]));
    const max = d3.max(fil, (fl) => d3.max(paesi, ([p]) => N((cell.get(fl + '|' + p) || {}).export_mancante_mln) || 0)) || 1;
    const box = document.createElement('div'); box.className = 'lx-mx'; el.appendChild(box);
    const t = d3.select(box).append('table');
    const hr = t.append('thead').append('tr');
    hr.append('th').text('Filiera');
    paesi.forEach(([p, v]) => hr.append('th').attr('class', 'p' + (v.sopra ? ' sopra' : '')).style('font-weight', v.sopra ? '600' : null).text(p + (v.otto ? STELLA : '')));
    const tb = t.append('tbody');
    const tip = LX.tip(box);
    fil.forEach((fl) => {
      const tr = tb.append('tr');
      tr.append('td').text(fl);
      paesi.forEach(([p]) => {
        const r = cell.get(fl + '|' + p), v = r ? N(r.export_mancante_mln) : 0;
        const pc = Math.round(75 * Math.sqrt(v / max));   // migliorie d'uso 14: casella al massimo al 75%, testo scuro sempre leggibile (contrasto almeno 4,6)
        const td = tr.append('td').attr('class', 'c').text(v >= 1 ? f.int(v) : '')
          .style('background', v >= 1 ? `color-mix(in srgb, ${dash.colors[0]} ${pc}%, transparent)` : null)
          .style('color', null);
        const q = r ? N(r.var_quota_italia_punti) : null;
        if (v >= 1 && r.lettura_dr === 'peggio') td.classed('peggio', true);
        else if (v >= 1 && q !== null && q < -0.2) td.classed('perde', true);
        const g = r ? LX.tend(r) : '';
        if (v >= 1 && g) td.append('span').attr('class', 'fr ' + (g === 'crescita' ? 'su' : g === 'calo' ? 'giu' : 'piatto')).text(g === 'crescita' ? '▲' : g === 'calo' ? '▼' : '●');
        if (r) {
          const qq = (r.mostra_valore ? ` La selezione manda lì ${LX.il(f.dec(N(r.quota_dr_pct)) + '%')} del suo export della filiera` : " L'export della selezione nel Paese è sotto 1 milione") +
            (r.mostra_resto ? `, il resto d'Italia ${LX.il(f.dec(N(r.quota_resto_italia_pct)) + '%')} (media 2023-25).` : ' (media 2023-25).');
          td.on('pointerenter pointermove', (ev) => tip.show(ev, `${fl}, ${p}: export mancante ${f.m(v)} mln l'anno (media 2023-25).` + qq + (N(r.crescita_import_pct) !== null ? ` Import del Paese ${f.int(N(r.import_paese_mln))} mln l'anno (media 2023-25), ${f.pctd(N(r.crescita_import_pct))} dal 2023 al 2025.` + (N(r.var_quota_italia_punti) !== null ? ` Quota dell'Italia ${f.dec(N(r.quota_italia_pct))}% (media 2023-25), ${f.pt(N(r.var_quota_italia_punti))} punti dal 2023 al 2025.` : '') : ' Domanda del Paese non disponibile.') + lettura(r))).on('pointerleave', () => tip.hide());
        }
      });
    });
    const tr = tb.append('tr').attr('class', 'tot');
    tr.append('td').style('text-align', 'left').text(S.cresc ? 'Totale, solo mercati in crescita' : 'Totale, tutte le filiere');
    const cod = new Map(rows.map((r) => [r.paese, r.paese_cod]));
    paesi.forEach(([p, v]) => tr.append('td').text(f.int(!S.cresc && R.mancante.has(cod.get(p)) ? R.mancante.get(cod.get(p)) : v.tot)));
  });
  document.querySelectorAll('#sel-chk-crescita').forEach((c) => c.addEventListener('change', () => { S.cresc = c.checked; dash.draw('sel-matrice'); }));

  // ---------- tutte le opportunità ----------
  dash.draw('sel-sopp-paese', (sel) => {
    const rows = oppR();
    sel.replaceChildren(new Option('Tutti i Paesi', ''), ...totPer(rows, 'paese').sort((a, b) => a.localeCompare(b, 'it')).map((p) => new Option(p, p)));
    sel.value = S.paese;
    sel.onchange = () => { S.paese = sel.value; dash.draw('sel-tab-opp'); };
  });
  dash.draw('sel-sopp-fil', (sel) => {
    const rows = oppR();
    sel.replaceChildren(new Option('Tutte le filiere', ''), ...totPer(rows, 'filiera').sort((a, b) => a.localeCompare(b, 'it')).map((p) => new Option(p, p)));
    sel.value = S.fil;
    sel.onchange = () => { S.fil = sel.value; dash.draw('sel-tab-opp'); };
  });
  dash.draw('sel-tab-opp', (tb) => {
    const R = risultato();
    if (!R) { tb.replaceChildren(); return; }
    const rows = R.opp.filter((r) => (!S.paese || r.paese === S.paese) && (!S.fil || r.filiera === S.fil) && (!S.soglia || r.paese_sopra_soglia === 'sì'))
      .sort((a, b) => N(b.export_mancante_mln) - N(a.export_mancante_mln) || N(b.export_dr_medio_mln) - N(a.export_dr_medio_mln)).slice(0, 60);
    pulisci(tb);
    LX.rows(tb, rows, [
      { text: (r) => r.filiera },
      { text: (r) => r.paese + (r.otto === 'sì' ? STELLA : '') },
      { n: 1, text: (r) => (r.mostra_valore ? fmt(r.export_dr_medio_mln, 'm') : SOTTO) },
      { n: 1, text: (r) => (r.mostra_valore ? fmt(r.quota_dr_pct, 'dec') : '') },
      { n: 1, text: (r) => (r.mostra_resto ? fmt(r.quota_resto_italia_pct, 'dec') : '') },
      { n: 1, text: (r) => (r.mostra_valore && r.mostra_resto ? fmt(r.vuoto_punti, 'pt') : ''), cls: (r) => (r.mostra_valore && r.mostra_resto && N(r.vuoto_punti) > 0 ? 'good' : '') },
      { n: 1, text: (r) => fmt(r.export_mancante_mln, 'm') },
      { n: 1, text: (r) => fmt(r.import_paese_mln, 'int') },
      { n: 1, text: (r) => fmt(r.crescita_import_pct, 'pctd'), cls: (r) => LX.sc(r.crescita_import_pct) },
      { n: 1, text: (r) => fmt(r.quota_italia_pct, 'dec') },
      { n: 1, text: (r) => fmt(r.var_quota_italia_punti, 'pt'), cls: (r) => LX.sc(r.var_quota_italia_punti) },
      { n: 1, text: (r) => vS(r.var_dr_pct, r.mostra_variazione), cls: (r) => (!r.mostra_variazione ? '' : r.lettura_dr === 'peggio' ? 'bad' : r.lettura_dr === 'meglio' ? 'good' : '') },
      { n: 1, text: (r) => (r.mostra_resto ? fmt(r.var_resto_italia_pct, 'pct') : '') },
      { text: (r) => [motivo(r.escluso_perche), r.lettura_dr === 'piccolo' ? 'flusso della selezione sotto 10 mln' : r.lettura_dr === 'forte' ? 'variazione della selezione molto forte' : ''].filter(Boolean).join('; ') },
    ], (r) => encodeURIComponent(r.chiave), (r) => (r.paese_sopra_soglia === 'sì' ? 'row-strong' : null));
    if (!rows.length) vuota(tb, 14, 'Nessuna coppia filiera-Paese per questa scelta.');
  });
  document.querySelectorAll('#sel-chk-soglia').forEach((c) => c.addEventListener('change', () => { S.soglia = c.checked; dash.draw('sel-tab-opp'); }));

  // ---------- le filiere della selezione negli anni ----------
  const scale = {};
  const m = (v) => f.m(v), sgm = (v) => LX.sg(f.m(v));
  const maxDi = (rows, k, lab) => { let b = null; rows.forEach((r) => { const v = N(r[k]); if (v !== null && (b === null || v > N(b[k]))) b = r; }); return b ? { v: N(b[k]), lab: lab(b) } : { v: 0, lab: '' }; };
  function anniRighe() {
    const R = risultato();
    if (!R) return null;
    return R.filiere.filter((r) => R.anni.has(r.cpa)).map((r) => {
      const x = R.anni.get(r.cpa);
      const e23 = N(x.export_2023_mln), e25 = N(x.export_2025_mln), r23 = N(x.resto_2023_mln), r25 = N(x.resto_2025_mln);
      const vr = r23 > 0 ? (r25 / r23 - 1) * 100 : null, vd = e23 > 0 ? (e25 / e23 - 1) * 100 : null;
      let g = '';
      if (r.mostra_variazione && vd !== null && vr !== null) { const dv = vd - vr; g = dv > 5 ? 'meglio' : (dv < -5 ? 'peggio' : 'simile'); }
      return { r, x, dv: e25 - e23, vdS: vS(r.var_23_25_pct, r.mostra_variazione), vrS: vr === null ? '' : f.pct(vr), g };
    });
  }
  function anniScale(rows) {
    scale['anni-2025'] = maxDi(rows.map((y) => ({ v: N(y.x.export_2025_mln), fil: y.r.filiera })), 'v', (b) => b.fil);
    scale['anni-var'] = rows.reduce((acc, y) => (Math.abs(y.dv) > acc.v ? { v: Math.abs(y.dv), lab: y.r.filiera } : acc), { v: 0, lab: '' });
    scale['anni-spazio'] = maxDi(rows.map((y) => ({ v: N(y.r.mancante_tutti_paesi_mln), fil: y.r.filiera })), 'v', (b) => b.fil);
  }
  dash.draw('sel-tab-anni', (tb) => {
    const rows = anniRighe();
    if (!rows) { tb.replaceChildren(); return; }
    anniScale(rows);
    const s25 = scale['anni-2025'].v, sv = scale['anni-var'].v, ss = scale['anni-spazio'].v;
    const ord = S.ord === 'var' ? (a, b) => b.dv - a.dv : (a, b) => N(b.r.export_medio_mln) - N(a.r.export_medio_mln);
    LX.gTab(tb, rows.slice().sort(ord), [
      { text: (y) => y.r.filiera },
      { n: 1, text: (y) => m(N(y.x.export_2023_mln)) },
      { n: 1, text: (y) => m(N(y.x.export_2024_mln)) },
      { cell: (td, y) => LX.gBar(td, N(y.x.export_2025_mln) / s25 * 100, COL.grigio, m(N(y.x.export_2025_mln))) },
      { cell: (td, y) => LX.gDiv(td, y.dv, sv, sgm(y.dv)) },
      { n: 1, text: (y) => y.vdS, cls: (y) => vSc(y.r.var_23_25_pct, y.r.mostra_variazione) },
      { n: 1, text: (y) => y.vrS },
      { n: 1, text: (y) => y.g, cls: (y) => (y.g === 'meglio' ? 'good' : y.g === 'peggio' ? 'bad' : '') },
      { cell: (td, y) => LX.gBar(td, (N(y.r.mancante_tutti_paesi_mln) || 0) / ss * 100, COL.scuro, f.int(N(y.r.mancante_tutti_paesi_mln) || 0)) },
      { n: 1, text: (y) => fmt(y.r.peso_su_perimetro_pct, 'dec') },
      { n: 1, text: (y) => fmt(y.r.quota_pmi_settore_pct, 'int') || '-' },
      { n: 1, text: (y) => fmt(y.r.mancante_paesi_sopra_soglia_mln, 'int') },
      { text: (y) => y.r.concentrata_su || '' },
      { cell: (td, y) => {   // v02: le quattro DR della moda con numero e nome completo, in un elenco che si apre con un clic (come la scheda Filiere)
        const c = y.r.confronto || '', i = c.indexOf(' (');
        if (i < 0) { td.textContent = c; return; }
        const d = document.createElement('details'); d.className = 'lx-elenco';
        const s = document.createElement('summary'); s.textContent = c.slice(0, i);
        const u = document.createElement('div'); u.textContent = c.slice(i + 2, -1);
        d.append(s, u); td.append(d);
      } },
    ], null, 'Nessuna filiera per questa scelta.');
  });
  function anniTot() {
    const R = risultato();
    if (!R) return null;
    const rows = [...R.anni.values()], T = {}, Q = {};
    [2023, 2024, 2025].forEach((y) => { T[y] = d3.sum(rows, (r) => N(r['export_' + y + '_mln'])); Q[y] = d3.sum(rows, (r) => N(r['altre11_' + y + '_mln'])); });
    return { T, R: Q };
  }
  dash.draw('sel-anni-tot', (el) => { const t = anniTot(), y = +el.dataset.anno; el.textContent = t && t.T[y] ? f.int(t.T[y]) : '-'; });
  dash.draw('sel-anni-var', (el) => {
    const t = anniTot(), y = +el.dataset.anno;
    if (!t || !t.T[y]) { el.textContent = '-'; return; }
    el.textContent = y === 2023 ? 'anno di partenza' : f.pctd((t.T[y] / t.T[y - 1] - 1) * 100) + " sull'anno prima; resto d'Italia " + f.pctd((t.R[y] / t.R[y - 1] - 1) * 100);
  });
  dash.draw('sel-anni-frase', (el) => {
    const t = anniTot(), rows = anniRighe();
    el.replaceChildren();
    if (!t || !rows || !rows.length || !t.T[2023]) { el.textContent = '-'; return; }
    const a = (t.T[2025] / t.T[2023] - 1) * 100, b = (t.R[2025] / t.R[2023] - 1) * 100;
    const r1 = "Dal 2023 al 2025 l'export delle filiere della selezione è passato da " + f.int(t.T[2023]) + ' a ' + f.int(t.T[2025]) + ' milioni (' + f.pctd(a) + "); il resto d'Italia " + f.pctd(b) + '.';
    const sp = rows.slice().sort((p, q) => q.dv - p.dv);
    const pos = sp.filter((y) => Math.round(y.dv) > 0).slice(0, 2);
    const neg = sp.slice().reverse().filter((y) => Math.round(y.dv) < 0).slice(0, 2);
    const el2 = (xs) => LX.gUnisci(xs.map((y) => y.r.filiera + ' (' + LX.sg(f.int(y.dv)) + ' milioni)'));
    const r2 = (pos.length ? (pos.length > 1 ? 'Hanno spinto ' : 'Ha spinto ') + el2(pos) + '.' : '') +
      (neg.length ? (pos.length ? ' ' : '') + (neg.length > 1 ? 'Hanno frenato ' : 'Ha frenato ') + el2(neg) + '.' : '');
    LX.gRighe(el, [r1, r2]);
  });
  dash.draw('sel-scala', (el) => {
    const rows = anniRighe(); if (rows) anniScale(rows);
    const x = scale[el.dataset.scala];
    el.textContent = x && x.v > 0 ? m(x.v) + (x.lab ? ' (' + x.lab + ')' : '') : '-';
  });
  document.querySelectorAll('button.lx-sord').forEach((b) => b.addEventListener('click', () => {
    S.ord = b.dataset.k;
    document.querySelectorAll('button.lx-sord').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    dash.draw('sel-tab-anni');
  }));

  // i dati per regione arrivano dopo la scelta: quando arrivano si ridisegna la scheda
  dash.onData(() => { if (S.stato === 'carica' || !NAZ) ridisegna(); });
})();
