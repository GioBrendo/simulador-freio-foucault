// Página do PROTÓTIPO REAL: cena, interface e laço. Física em brake.js; ficha em coil.js; 3D em model3d.js; números em params.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BOBINAS, pendencias } from './params.js';
import { ficha, regime, rAt } from './coil.js';
import * as BK from './brake.js';
import { buildPrototype } from './model3d.js';
import { materiais } from './textures.js';
import { fxShared } from './fieldfx.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const $ = id => document.getElementById(id);
const f = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '—').replace('.', ',');
const rpmOf = w => w*30/Math.PI;

/* ============================================================ cena */
const app = $('app');
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' }); }
catch (e){ $('err').style.display = 'grid'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x141618);
scene.fog = new THREE.Fog(0x141618, 90, 220);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(38, innerWidth/innerHeight, 0.5, 600);
camera.position.set(62, 38, 50);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 11, -6); controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.minDistance = 8; controls.maxDistance = 140; controls.maxPolarAngle = 1.53;
scene.add(new THREE.HemisphereLight(0xf2f4ff, 0x3a3530, 0.45));
const key = new THREE.DirectionalLight(0xfff4e6, 1.5); key.position.set(35, 60, 30); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left:-45, right:45, top:45, bottom:-45, near:10, far:160 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
scene.add(key);
const fill = new THREE.DirectionalLight(0xcfe3ff, 0.55); fill.position.set(-40, 25, -30); scene.add(fill);
{ // mesa redonda escura (grafite)
  const t = new THREE.Mesh(new THREE.CircleGeometry(75, 96), materiais().mesa); t.rotation.x = -Math.PI/2; t.receiveShadow = true; scene.add(t);
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(75, 75, 2.5, 96, 1, true), new THREE.MeshStandardMaterial({ color:0x24262a, roughness:0.8 }));
  edge.position.y = -1.25; scene.add(edge);
}

// pós-processamento: bloom só no que passa do limiar (as linhas de campo em HDR); o resto da cena praticamente não brilha
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.85, 0.55, 0.92);
composer.addPass(bloom); composer.addPass(new OutputPass());
const setViewH = () => { fxShared.uViewH.value = innerHeight*renderer.getPixelRatio(); };
setViewH();

/* ============================================================ modelo */
const cfg = BK.defaultCfg();
const ctl = BK.ctlPadrao();
let M = BK.derive(cfg), s = BK.novoEstado(M, ctl.Tamb), model = buildPrototype(M);
scene.add(model.root);
s.trace = [];
function rederive(){ M = BK.derive(cfg); refreshStatic(); }
function rebuild(){ M = BK.derive(cfg); model.dispose(); model = buildPrototype(M); scene.add(model.root); applyVisual(); refreshStatic(); }

/* ============================================================ UI: fonte */
let onToggle = false, hold = false;
const btnOn = $('btnOn');
const syncOn = () => { ctl.on = onToggle || hold; btnOn.classList.toggle('on', ctl.on); btnOn.setAttribute('aria-pressed', ctl.on);
  btnOn.textContent = ctl.on ? 'BOBINAS ENERGIZADAS' : 'ENERGIZAR BOBINAS'; };
btnOn.addEventListener('click', () => { onToggle = !onToggle; syncOn(); });
const typing = t => t.closest && t.closest('input,select,textarea');
addEventListener('keydown', e => { if (e.code === 'Space' && !typing(e.target)){ e.preventDefault(); if (!e.repeat){ hold = true; syncOn(); } } });
addEventListener('keyup', e => { if (e.code === 'Space'){ hold = false; syncOn(); } });
addEventListener('blur', () => { hold = false; syncOn(); });

// Esconder/mostrar o painel (botão no cabeçalho ou tecla H); o cabeçalho com rpm e B continua visível.
function setPanelMin(min){
  $('panel').classList.toggle('min', min);
  $('btnTog').setAttribute('aria-expanded', String(!min));
  $('btnTog').title = (min ? 'Mostrar' : 'Esconder') + ' painel (H)';
  try { localStorage.setItem('protoPanelMin', min ? '1' : '0'); } catch {}
}
$('btnTog').addEventListener('click', () => setPanelMin(!$('panel').classList.contains('min')));
addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.target)) setPanelMin(!$('panel').classList.contains('min')); });
try { if (localStorage.getItem('protoPanelMin') === '1') setPanelMin(true); } catch {}

function bindRange(id, out, get, set, fmt){
  const el = $(id), o = $(out), upd = () => { o.textContent = fmt(get()); };
  el.value = get(); upd(); el.addEventListener('input', () => { set(+el.value); upd(); });
  return { el, upd };
}
bindRange('inV', 'oV', () => ctl.V, v => ctl.V = v, v => f(v, 1) + ' V');
bindRange('inI', 'oI', () => ctl.I, v => ctl.I = v, v => f(v, 2) + ' A');
bindRange('inVca', 'oVca', () => ctl.Vca, v => ctl.Vca = v, v => f(v, 1) + ' V');
bindRange('inF', 'oF', () => ctl.f, v => ctl.f = v, v => f(v, 0) + ' Hz');
bindRange('inTa', 'oTa', () => ctl.Tamb, v => ctl.Tamb = v, v => f(v, 1) + ' °C');
const selFonte = $('selFonte'), selLig = $('selLig');
const showRows = () => { const m = ctl.fonte; $('rowV').hidden = m !== 'V'; $('rowI').hidden = m !== 'I'; $('rowVca').hidden = $('rowF').hidden = m !== 'CA'; $('inVmax').disabled = m !== 'I'; };
selFonte.value = ctl.fonte; selLig.value = ctl.ligacao; showRows();
selFonte.addEventListener('change', () => { ctl.fonte = selFonte.value; showRows(); });
selLig.addEventListener('change', () => { ctl.ligacao = selLig.value; });
for (const slot of ['A', 'B']){
  const sel = $('sel' + slot);
  for (const [k, b] of Object.entries(BOBINAS)) sel.add(new Option(`${b.nome}${b.real ? '' : ' (ref.)'}`, k));
  sel.value = cfg.slots[slot].id;
  sel.addEventListener('change', () => { cfg.slots[slot] = { ...BOBINAS[sel.value] }; rebuild(); });
}
$('inLs').addEventListener('change', e => { const v = parseFloat(String(e.target.value).replace(',', '.')); cfg.Lserie = v > 0 ? v/1e3 : null; rederive(); });
$('inVmax').value = ctl.Vmax; $('inVmax').addEventListener('change', e => { ctl.Vmax = Math.max(1, +e.target.value || 30); });

/* ============================================================ UI: motor, térmico, geometria */
const motorFields = [['mVn', 'Vn'], ['mK', 'k'], ['mRa', 'Ra'], ['mRs', 'Rs'], ['mJ', 'J'], ['mTc', 'tc'], ['mB', 'b']];
const inVm = bindRange('inVm', 'oVm', () => ctl.Vm, v => ctl.Vm = v, v => f(v, 1) + ' V');
const syncVmMax = () => { inVm.el.max = (cfg.motor.Vn*1.25).toFixed(1); };
for (const [id, k] of motorFields){ const el = $(id); el.value = cfg.motor[k];
  el.addEventListener('change', () => { const v = +el.value; if (v >= 0 && (v > 0 || k === 'tc' || k === 'b' || k === 'Rs')){ cfg.motor[k] = v; syncVmMax(); rederive(); } }); }
syncVmMax();
$('tMotor').addEventListener('change', e => { ctl.motorOn = e.target.checked; });
$('selWarp').addEventListener('change', e => { ctl.warp = +e.target.value; });
$('inRth').value = cfg.prem.Rth; $('inRth').addEventListener('change', e => { const v = +e.target.value; if (v > 0){ cfg.prem.Rth = v; rederive(); } });
$('btnCool').addEventListener('click', () => { s.Tc.A = s.Tc.B = s.Td = ctl.Tamb; });

const GEO_FIELDS = [   // [caminho em cfg.geom, rótulo, passo]
  ['disco.D', 'Ø disco (mm)', 1], ['disco.t', 'espessura disco (mm)', 0.1], ['disco.mat', 'material do disco'],
  ['polo.gap', 'entreferro/lado (mm)', 0.1], ['polo.r', 'raio do polo (mm)', 1], ['polo.ang', 'ângulo do polo (°)', 1],
  ['nucleo.a', 'núcleo: altura a (mm)', 0.5], ['nucleo.e', 'núcleo: empilh. e (mm)', 0.5], ['nucleo.tLam', 'espessura lâmina (mm)', 0.05],
  ['carretel.aba', 'aba do carretel (mm)', 1], ['carretel.abaT', 'espessura da aba (mm)', 0.5], ['carretel.janela', 'janela b (mm)', 0.1],
  ['eixo.altura', 'altura do eixo (mm)', 1], ['eixo.d', 'Ø barra roscada (mm)', 1], ['cubo.D', 'Ø cubo (mm)', 1],
  ['mancal.z', 'mancal: z (mm)', 1], ['motor.D', 'motor: Ø (mm)', 1], ['motor.L', 'motor: comprimento (mm)', 1], ['motor.z', 'motor: z centro (mm)', 1],
];
const gget = p => p.split('.').reduce((o, k) => o[k], cfg.geom);
const gset = (p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], cfg.geom)[last] = v; };
const geoBox = $('geo');
for (const [p, lab, st] of GEO_FIELDS){
  const grp = p.split('.')[0], L = document.createElement('label'); L.className = 'fld';
  const sp = document.createElement('span'); sp.textContent = lab; if (cfg.geom[grp].pendente) sp.className = 'p'; L.append(sp);
  let el;
  if (p === 'disco.mat'){ el = document.createElement('select'); for (const [k, m] of Object.entries(BK.MATS)) el.add(new Option(m.name, k)); }
  else { el = document.createElement('input'); el.type = 'number'; el.step = st; }
  el.value = gget(p); el.dataset.p = p; L.append(el); geoBox.append(L);
}
$('btnGeo').addEventListener('click', () => {
  for (const el of geoBox.querySelectorAll('[data-p]')){ const p = el.dataset.p; gset(p, p === 'disco.mat' ? el.value : +el.value); }
  cfg.prem.aNuc = cfg.geom.nucleo.a; cfg.prem.eNuc = cfg.geom.nucleo.e;   // a ficha (B no núcleo, A_fe) usa o mesmo pacote
  cfg.geom.carretel.janela = Math.max(10, cfg.geom.carretel.janela);
  for (const k of ['A', 'B']) cfg.slots[k].b = cfg.geom.carretel.janela;
  rebuild();
});

/* ============================================================ visual */
const applyVisual = () => { model.fx.visible = $('tField').checked; model.eddy.visible = $('tEddy').checked; key.castShadow = $('tShadow').checked; };
$('tField').addEventListener('change', applyVisual);
$('tShadow').addEventListener('change', applyVisual);
$('tEddy').addEventListener('change', applyVisual);

/* ============================================================ tabelas estáticas (ficha, circuito, título) */
const tr = (k, v, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><td>${k}</td><td>${v}</td></tr>`;
const hd = k => `<tr class="h"><td colspan="2">${k}</td></tr>`;
function refreshFicha(){
  const slot = $('selFicha').value, b = cfg.slots[slot], F = slot === 'A' ? M.fA : M.fB, P = cfg.prem;
  $('tFicha').innerHTML =
    hd(`${b.nome} · ${f(b.R, 2)} Ω a ${P.Tmed} °C`) +
    tr('fio AWG / Ø nu / seção', `${b.awg} · ${f(F.dNu, 4)} mm · ${f(F.A, 4)} mm²`) +
    tr('comprimento de fio ℓ', `${f(F.ell, 1)} m`) + tr('espiras N (a T_med) / a 20 °C', `${f(F.N, 1)} / ${f(F.N20, 1)}`) +
    tr('espiras/camada · camadas · c', `${F.Ncam} · ${F.nCamInt} · ${f(F.c, 2)} mm`) + tr('massa de cobre (nu / esmaltado)', `${f(F.mCu, 0)} / ${f(F.mEsm, 0)} g`) +
    tr('fator de ocupação k_u', f(F.ku, 3)) +
    hd('ELÉTRICO · TRANSITÓRIO') +
    tr('τ = L/R · 5τ', `${f(F.tau*1e3, 2)} ms · ${f(F.tau5*1e3, 2)} ms`) + tr('f_c (X_L = R) · com carga ' + P.Rcarga + ' Ω', `${f(F.fc, 2)} Hz · ${f(F.fcCarga, 1)} Hz`) +
    tr(`X_L · |Z| em ${P.fop} Hz`, `${f(F.XL, 2)} Ω · ${f(F.Z, 2)} Ω`) + tr('φ · Q · FP', `${f(F.phi, 1)}° · ${f(F.Q, 2)} · ${f(F.FP, 3)}`) +
    tr('δ pelicular a 10 kHz', `${f(F.delta10k, 3)} mm`) +
    hd(`TÉRMICO · α = ${P.alpha20}/°C · R_th = ${f(P.Rth, 1)} °C/W`) +
    tr(`R_quente (${P.Top} °C)`, `${f(F.Rq, 3)} Ω (+${f(F.dRq*100, 1)} %)`) +
    tr(`I_nom (J = ${P.Jproj} A/mm²)`, `${f(F.Inom, 3)} A`) + tr('P frio / quente', `${f(F.Pfrio, 2)} / ${f(F.Pq, 2)} W`) +
    tr('ΔT em I_nom (a quente)', `${f(F.dT, 1)} °C`) + tr('V p/ I_nom: CC quente / CA quente', `${f(F.Vcc, 2)} V / ${f(F.Vca, 2)} Vef`) +
    tr(`em ${P.Vref} Vcc a frio: I · P · J`, `${f(F.I12, 2)} A · ${f(F.P12, 1)} W · ${f(F.J12, 2)} A/mm²`) +
    hd('MAGNÉTICO (bobina sozinha, núcleo aberto)') +
    tr('FMM em I_nom / em ' + P.Vref + ' V', `${f(F.FMMnom, 0)} / ${f(F.FMM12, 0)} A·esp`) +
    tr('B no núcleo em I_nom: CC / pico CA', `${f(F.Bcc, 3)} / ${f(F.Bca, 3)} T`) +
    tr('energia · fluxo concatenado (I_nom)', `${f(F.E*1e3, 2)} mJ · ${f(F.lambda*1e3, 2)} mWb·e`) +
    tr('A_L · ℜ_m', `${f(F.AL*1e9, 1)} nH/e² · ${f(F.Rm/1e6, 2)} MA·e/Wb`) +
    tr('L no ar (Wheeler) · ganho do núcleo', `${f(F.Lar*1e3, 2)} mH · ${f(F.ganho, 2)}×`) +
    tr('A_fe · μ_ef · entreferro equiv.', `${f(F.Afe*1e4, 2)} cm² · ${f(F.muEff, 1)} · ${f(F.lgEq*1e3, 1)} mm`) +
    tr('I_sat (aberto) · V_máx CA', `${f(F.Isat, 1)} A · ${f(F.VmaxCA, 0)} Vef`) +
    tr('se o núcleo fosse fechado: L · I_sat', `${f(F.Lfech, 2)} H · ${f(F.IsatFech, 2)} A`);
}
$('selFicha').addEventListener('change', refreshFicha);
function refreshStatic(){
  refreshFicha();
  $('tMag').innerHTML =
    tr('polo: a × e · A_fe', `${f(M.a*1e3, 1)} × ${f(M.e*1e3, 1)} mm · ${f(M.Afe*1e4, 2)} cm²`) +
    tr('franjamento F (Roters) · a_ef', `${f(M.F, 3)} · ${f(M.aE*1e3, 1)} mm`) +
    tr('caminho sem ferro 2g₀ + d/μr', `${f(M.gNF*1e3, 2)} mm`) +
    tr('ℜ entreferros · ℜ ferro', `${f(M.Rgap/1e6, 2)} · ${f(M.RFe/1e6, 3)} MA/Wb`) +
    tr('ℜ 1 bobina sozinha (medida, média A/B)', `${f(M.R1/1e6, 2)} MA/Wb`) +
    tr('ℜ retorno pelo ar do par (calibrada)', `${f(M.Rret/1e6, 2)} MA/Wb (×${f(M.geoRet, 3)})`) +
    tr('ℜ total do par', `${f(M.Rpar/1e6, 2)} MA/Wb${M.calibradoSerie ? ' · L série MEDIDA' : ''}`) +
    tr('L série montada ' + (M.calibradoSerie ? '(medida)' : '(estimada)'), `${f(M.Lpar*1e3, 2)} mH`) +
    tr('medido ÷ esferoide (1 bobina)', f(M.kCal, 2)) +
    tr('K_T (T_máx/B²) · borda K_G', `${f(M.KT, 2)} N·m/T² · ${f(M.kG, 3)}`) +
    tr('inércia total (disco + cubo + eixo + rotor)', `${f(M.Jtot*1e3, 3)} g·m²`) +
    tr('massa do disco', `${f(M.mDisc, 3)} kg`);
  $('motorInfo').textContent = `em vazio a ${cfg.motor.Vn} V: ${f(rpmOf(M.w0n), 0)} rpm · partida: ${f(cfg.motor.Vn/M.Ra, 1)} A, ${f(M.kM*cfg.motor.Vn/M.Ra, 3)} N·m · τ_mec (só rotor) = ${f(cfg.motor.J*M.Ra/M.kM**2*1e3, 0)} ms`;
  const G = cfg.geom, A = cfg.slots.A, B = cfg.slots.B;
  $('specs').innerHTML = [
    `disco <b>${BK.MATS[G.disco.mat].name}</b> Ø${G.disco.D} × ${f(G.disco.t, 1)} mm`,
    `bobina A <b>${f(A.L*1e3, 2)} mH · ${f(A.R, 1)} Ω · N ≈ ${Math.round(M.NA)}</b>`,
    `bobina B <b>${f(B.L*1e3, 2)} mH · ${f(B.R, 1)} Ω · N ≈ ${Math.round(M.NB)}</b>`,
    `núcleo aberto aço-Si <b>${G.nucleo.a} × ${G.nucleo.e} mm</b> · entreferro ${f(G.polo.gap, 1)} mm/lado`,
    `polo a r = <b>${G.polo.r} mm</b> do eixo · motor CC 12 V Ø${G.motor.D} × ${G.motor.L}`,
  ].map(x => `<li>${x}</li>`).join('');
  const pd = pendencias();
  $('pend').textContent = pd.length ? `Medidas provisórias: ${pd.join(', ')}.` : '';
  $('pend').hidden = !pd.length;
  const r = model.info, ok = M.r + M.aE < M.Rd;
  $('geoInfo').textContent = `polo em (x, y) = (${f(r.xp, 0)}, ${f(r.yp, 0)}) mm · altura das bases ${f(r.hbA, 0)} mm · ${ok ? 'polo dentro do disco' : '⚠ polo passa da borda do disco'}`;
}
refreshStatic();

/* ============================================================ leituras ao vivo */
function liveTable(){
  const ac = ctl.fonte === 'CA', P = cfg.prem, used = ctl.ligacao === 'serie' || ctl.ligacao === 'paralelo' ? ['A', 'B'] : [ctl.ligacao];
  const RA = rAt(cfg.slots.A.R, s.Tc.A, P), RB = rAt(cfg.slots.B.R, s.Tc.B, P);
  const rgA = regime(s.JA), rgB = regime(s.JB);
  const Tinf = k => ctl.Tamb + (k === 'A' ? s.PjA : s.PjB)*P.Rth;
  $('tLive').innerHTML =
    hd('ELÉTRICO') +
    tr(ac ? 'tensão da fonte (instantânea)' : 'tensão da fonte', `${f(s.V, 2)} V`) +
    tr('corrente A (ef.) · B (ef.)', `${f(s.iArms, 3)} A · ${f(s.iBrms, 3)} A`) +
    tr('R(T) A · B', `${f(RA, 3)} Ω · ${f(RB, 3)} Ω`) +
    tr('J no fio A · B', `<span class="lv${rgA.nivel}">${f(s.JA, 2)}</span> · <span class="lv${rgB.nivel}">${f(s.JB, 2)}</span> A/mm²`) +
    tr('τ elétrico · L vista pela fonte', `${f(s.tau*1e3, 2)} ms · ${f(s.Leq*1e3, 2)} mH`) +
    hd('MAGNÉTICO') +
    tr('FMM total (Σ N·i)', `${f(s.FMM, 0)} A·esp`) + tr('fluxo Φ', `${f(s.Phi*1e6, 1)} µWb`) +
    tr('B no entreferro (polo equiv.) · ef.', `${f(s.B*1e3, 1)} · ${f(s.Brms*1e3, 1)} mT`) + tr('B no núcleo', `${f(s.Bcore*1e3, 1)} mT`) +
    tr('atração axial por face (disco de aço)', `${f(s.Fax, 2)} N`) +
    hd('FRENAGEM') +
    tr('rotação', `${f(rpmOf(s.w), 0)} rpm`) +
    tr('torque Foucault · histerese', `${f(s.Te*1e3, 2)} · ${f(s.Th*1e3, 3)} mN·m`) +
    tr('potência de frenagem (→ calor no disco)', `${f(s.Pb, 2)} W`) +
    tr('ω_c (pico de torque) · δ no disco', `${f(rpmOf(s.wc), 0)} rpm · ${Number.isFinite(s.delta) ? f(s.delta*1e3, 2) + ' mm' : '∞'}`) +
    tr('motor: corrente · torque', `${f(s.Im, 2)} A · ${f(s.Tm*1e3, 1)} mN·m`) +
    tr('motor: P elétrica · P no eixo', `${f(s.Pel, 1)} W · ${f((s.Tm - M.Tf*Math.tanh(Math.abs(s.w)/3)*Math.sign(s.w) - M.bv*s.w)*s.w, 1)} W`) +   // eixo = k·I·ω − atrito interno
    hd('TÉRMICO') +
    tr('bobina A: T · P_J · regime T∞', `${f(s.Tc.A, 1)} °C · ${f(s.PjA, 2)} W · ${f(Tinf('A'), 0)} °C`) +
    tr('bobina B: T · P_J · regime T∞', `${f(s.Tc.B, 1)} °C · ${f(s.PjB, 2)} W · ${f(Tinf('B'), 0)} °C`) +
    tr('disco', `${f(s.Td, 1)} °C`);
  // avisos
  const lv = Math.max(used.includes('A') ? rgA.nivel : 0, used.includes('B') ? rgB.nivel : 0), J = Math.max(s.JA, s.JB);
  const hot = Math.max(s.Tc.A, s.Tc.B);
  let msg = ctl.on || J > 0.05 ? `J máx = ${f(J, 2)} A/mm² → <b>${regime(J).txt}</b>.` : 'Bobinas sem corrente.';
  if (hot > 105) msg += ` <b>Bobina a ${f(hot, 0)} °C: acima da classe A (105 °C) do esmalte.</b>`;
  if (ctl.fonte === 'I' && ctl.on && Math.abs(s.V) >= ctl.Vmax - 1e-6) msg += ` Fonte no limite de ${ctl.Vmax} V: não alcança ${f(ctl.I, 2)} A.`;
  if (ac) msg += ` <br>CA: nunca ligar direto em 127/220 V — |Z| ≈ 5 Ω por bobina → ≈ 25/44 A (destrutivo).`;
  const w = $('warnSrc'); w.className = 'warn l' + (hot > 105 ? 4 : lv); w.innerHTML = msg;
  $('stDot').classList.toggle('on', ctl.on);
  $('stTxt').textContent = ctl.on ? `${ctl.fonte === 'CA' ? 'CA ' + f(ctl.Vca, 1) + ' V' : ctl.fonte === 'I' ? 'CC ' + f(ctl.I, 2) + ' A' : 'CC ' + f(ctl.V, 1) + ' V'} · ${selLig.selectedOptions[0].text.toUpperCase()}` : 'BOBINAS DESLIGADAS';
  $('hRpm').textContent = f(rpmOf(s.w), 0); $('hB').textContent = f(Math.abs(s.B)*1e3, 1);
}

/* ============================================================ gráficos */
function fitCanvas(c){ const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(r.width*d)){ c.width = Math.round(r.width*d); c.height = Math.round(r.height*d); } return c.getContext('2d'); }
function axes(x, W, H, lab){
  x.clearRect(0, 0, W, H); x.strokeStyle = '#1f2429'; x.lineWidth = 1;
  for (let k = 1; k < 4; k++){ x.beginPath(); x.moveTo(0, k*H/4); x.lineTo(W, k*H/4); x.stroke(); }
  for (let k = 1; k < 6; k++){ x.beginPath(); x.moveTo(k*W/6, 0); x.lineTo(k*W/6, H); x.stroke(); }
  x.fillStyle = '#6a7076'; x.font = `${Math.round(H/14)}px IBM Plex Mono, monospace`; x.fillText(lab, 6, H - 6);
}
function line(x, pts, col, W, H, ymin, ymax, dash){
  x.strokeStyle = col; x.lineWidth = Math.max(1.4, W/300); x.setLineDash(dash || []); x.beginPath();
  pts.forEach(([u, v], k) => { const X = u*W, Y = H - (v - ymin)/(ymax - ymin)*H; k ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); x.setLineDash([]);
}
let scopeMode = 'el';
const mec = [], MEC_T = 30;
$('btnScope').addEventListener('click', e => { scopeMode = scopeMode === 'el' ? 'mec' : 'el'; e.target.textContent = scopeMode === 'el' ? 'ELÉTRICO 60 ms' : 'MECÂNICO 30 s'; });
const nice = v => { const p = 10**Math.floor(Math.log10(v)), m = v/p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10)*p; };
function drawScope(){
  const c = $('scope'), x = fitCanvas(c), W = c.width, H = c.height;
  if (scopeMode === 'el'){
    const tr3 = s.trace, n = tr3.length/3; if (!n) return;
    let vm = 1, im = 0.1; for (let k = 0; k < n; k++){ vm = Math.max(vm, Math.abs(tr3[3*k])); im = Math.max(im, Math.abs(tr3[3*k + 1])); }
    vm = nice(vm); im = nice(im);
    axes(x, W, H, `60 ms · V ±${f(vm, 0)} V · i ±${f(im, im < 1 ? 2 : 1)} A`);
    const V = [], I = []; for (let k = 0; k < n; k++){ V.push([k/(n - 1), tr3[3*k]]); I.push([k/(n - 1), tr3[3*k + 1]]); }
    line(x, V, '#63c7d6', W, H, -vm, vm); line(x, I, '#ffb454', W, H, -im, im);
    $('legScope').innerHTML = `<span><b style="color:var(--cyan)">━</b> tensão da fonte</span><span><b style="color:var(--amber2)">━</b> corrente total</span><span>τ = ${f(s.tau*1e3, 2)} ms</span>`;
  } else {
    if (mec.length < 2) return;
    const t0 = mec[mec.length - 1][0] - MEC_T; let rm = 100, tm = 1e-3, cm = 30;
    for (const p of mec){ rm = Math.max(rm, p[1]); tm = Math.max(tm, p[2]); cm = Math.max(cm, p[3]); }
    rm = nice(rm); tm = nice(tm); cm = nice(cm);
    axes(x, W, H, `30 s · rpm 0–${f(rm, 0)} · T 0–${f(tm*1e3, 1)} mN·m · °C 0–${f(cm, 0)}`);
    line(x, mec.map(p => [(p[0] - t0)/MEC_T, p[1]]), '#e8e6df', W, H, 0, rm);
    line(x, mec.map(p => [(p[0] - t0)/MEC_T, p[2]]), '#ffb454', W, H, 0, tm);
    line(x, mec.map(p => [(p[0] - t0)/MEC_T, p[3]]), '#ff5c45', W, H, 0, cm);
    $('legScope').innerHTML = `<span><b>━</b> rpm</span><span><b style="color:var(--amber2)">━</b> torque de frenagem</span><span><b style="color:var(--red)">━</b> T bobina (máx.)</span>`;
  }
}
// B² de regime para a fonte ajustada (prévia tracejada da curva)
function b2Regime(){
  const T = s.Tc, el = BK.eletrico(M, ctl.ligacao, T);
  if (ctl.fonte === 'CA'){ const Z = Math.hypot(el.Req, 2*Math.PI*ctl.f*el.Leq), I = ctl.Vca/Z, V = I*el.Req; const r = BK.regimeCC(M, ctl.ligacao, V, T); return r.B**2; }
  const V = ctl.fonte === 'I' ? Math.min(ctl.Vmax, ctl.I*el.Req) : ctl.V;
  return BK.regimeCC(M, ctl.ligacao, V, T).B**2;
}
function drawCurve(){
  const c = $('curve'), x = fitCanvas(c), W = c.width, H = c.height, fB = ctl.fonte === 'CA' ? ctl.f : 0;
  const wMax = Math.max(1.3*Math.abs(s.w), 1.1*M.w0n*Math.max(ctl.Vm, 0.3*cfg.motor.Vn)/cfg.motor.Vn, 50), N = 70;
  const b2now = s.Brms**2, b2pre = b2Regime(), nH = 1.6;
  const curveOf = b2 => Array.from({ length:N + 1 }, (_, k) => { const w = k/N*wMax; return [k/N, BK.torque(M, w, b2, Math.sqrt(b2)**nH, s.Td, fB)]; });
  const cNow = curveOf(b2now), cPre = curveOf(b2pre);
  const mot = ctl.motorOn ? Array.from({ length:N + 1 }, (_, k) => { const w = k/N*wMax; return [k/N, M.kM*(ctl.Vm - M.kM*w)/M.Ra - M.Tf*Math.tanh(w/3) - M.bv*w]; }) : [];
  let ym = 1e-3; for (const p of [...cNow, ...cPre]) ym = Math.max(ym, p[1]); ym = nice(ym*1.15);
  axes(x, W, H, `ω 0–${f(rpmOf(wMax), 0)} rpm · T 0–${f(ym*1e3, 1)} mN·m`);
  line(x, cPre, 'rgba(255,180,84,.45)', W, H, 0, ym, [5, 5]);
  line(x, cNow, '#ffb454', W, H, 0, ym);
  if (mot.length) line(x, mot.filter(p => p[1] > -ym*0.05), '#63c7d6', W, H, 0, ym);
  const px = Math.abs(s.w)/wMax*W, py = H - (Math.abs(s.Te) + s.Th)/ym*H;
  x.fillStyle = '#fff'; x.beginPath(); x.arc(px, Math.max(4, Math.min(H - 4, py)), Math.max(3, W/120), 0, 2*Math.PI); x.fill();
}

/* ============================================================ tooltip */
const PART = {
  disco: () => [`DISCO · ${BK.MATS[cfg.geom.disco.mat].name}`, `Ø${cfg.geom.disco.D} × ${f(cfg.geom.disco.t, 1)} mm · σ = ${f(M.mat.sigma/1e6, 1)} MS/m · μr ef. = ${M.mat.mur} · ${f(M.mDisc, 2)} kg · as correntes de Foucault fecham sob o polo e o aquecem`],
  cubo: () => ['CUBO DO DISCO', `PLA Ø${cfg.geom.cubo.D} × ${cfg.geom.cubo.t} mm · flange Ø${cfg.geom.cubo.flD} · ${cfg.geom.cubo.parafusos} × M4`],
  eixo: () => ['EIXO DE EXTENSÃO', `aço SAE 1045 Ø${cfg.geom.eixo.d} h6 · ponta roscada M${cfg.geom.eixo.d} · eixo a ${cfg.geom.eixo.altura} mm da mesa`],
  acopl: () => ['LUVA DE ACOPLAMENTO RÍGIDA', `aço SAE 1020 Ø${cfg.geom.acopl.D} × ${cfg.geom.acopl.L} mm · furo Ø8 H7 · 2 × M4 sem cabeça`],
  mancal: () => ['MANCAL AUXILIAR (TORRE)', `PETG + rolamento 608-2Z (8 × 22 × 7) · ${cfg.geom.mancal.t} mm de espessura`],
  motor: () => ['MOTOR CC DE ÍMÃ PERMANENTE 12 V', `carcaça Ø${cfg.geom.motor.D} × ${cfg.geom.motor.L} mm · 3 abas M5 em PCD ${cfg.geom.motor.pcd} · 608-2Z · T = k(V − kω)/(Ra + Rs) · k = ${f(M.kM, 4)} V·s/rad · I = ${f(s.Im, 2)} A`],
  berco: () => ['BERÇO DO MOTOR', `PETG impresso · sela R38,2 · ${cfg.geom.berco.L} mm de largura`],
};
for (const k of ['A', 'B']){
  PART['bobina' + k] = () => { const b = cfg.slots[k], F = k === 'A' ? M.fA : M.fB;
    return [`BOBINA ${k} · ${f(b.L*1e3, 2)} mH`, `${b.nota} · N ≈ ${Math.round(F.N)} · ${F.nCamInt} camadas × ${F.Ncam} esp. · c = ${f(F.c, 2)} mm · T = ${f(s.Tc[k], 1)} °C`]; };
  PART['nucleo' + k] = () => [`NÚCLEO ${k} · AÇO-SILÍCIO LAMINADO`, `barra I (aberta) ${cfg.geom.nucleo.a} × ${cfg.geom.nucleo.e} mm · ${Math.round(cfg.geom.nucleo.e/cfg.geom.nucleo.tLam)} lâminas de ${cfg.geom.nucleo.tLam} mm · B = ${f(s.Bcore*1e3, 1)} mT`];
  PART['carretel' + k] = () => [`CARRETEL ${k}`, `PLA preto impresso · abas ${cfg.geom.carretel.aba} × ${cfg.geom.carretel.aba} mm · janela b = ${f(cfg.geom.carretel.janela, 1)} mm`];
  PART['base' + k] = () => [`BASE ${k}`, `bloco impresso · altura ${f(k === 'A' ? model.info.hbA : model.info.hbB, 0)} mm (derivada da posição do polo)`];
}
const tip = $('tip'), ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
renderer.domElement.addEventListener('pointermove', e => {
  mouse.set(e.clientX/innerWidth*2 - 1, -e.clientY/innerHeight*2 + 1); ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(model.pick, false).find(h => h.object.userData.part);
  if (!hit || !PART[hit.object.userData.part]){ tip.style.display = 'none'; return; }
  const [n, t] = PART[hit.object.userData.part]();
  tip.querySelector('.n').textContent = n; tip.querySelector('.s').textContent = t;
  tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - 320, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
});
renderer.domElement.addEventListener('pointerleave', () => { tip.style.display = 'none'; });

/* ============================================================ laço */
let last = performance.now(), hudT = 0;
const TRACE_N = Math.round(0.06/BK.H_SUB)*3;
function frame(now){
  const dt = Math.max(0, Math.min(0.05, (now - last)/1000)); last = Math.max(last, now);
  if (dt === 0){ requestAnimationFrame(frame); return; }   // o 1º timestamp do rAF pode ser anterior ao performance.now() inicial
  BK.step(M, s, ctl, dt);
  if (s.trace.length > TRACE_N) s.trace.splice(0, s.trace.length - TRACE_N);
  mec.push([s.t, Math.abs(rpmOf(s.w)), Math.abs(s.Te) + s.Th, Math.max(s.Tc.A, s.Tc.B)]);
  while (mec.length && mec[0][0] < s.t - MEC_T) mec.shift();
  model.update(s, dt);
  controls.update();
  if ($('tBloom').checked) composer.render(dt); else renderer.render(scene, camera);
  if ((hudT += dt) > 0.1){ hudT = 0; liveTable(); drawCurve(); }
  drawScope();
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); setViewH(); });
liveTable();
requestAnimationFrame(frame);
// acesso pelo console do navegador (depuração / ensaios): proto.s (estado), proto.ctl (controles), proto.M (constantes), proto.cfg
Object.defineProperty(window, 'proto', { get:() => ({ s, ctl, M, cfg, camera, controls, model }) });
