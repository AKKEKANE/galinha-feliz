/* ===== Config ===== */
let CHALLENGE_SECONDS = 20;     // ajustável pelo slider
const GALINHA_W = 96;
const GALINHA_H = 96;
const STORAGE_KEY = 'galinha_feliz_historico_v1';

/* ===== Estado ===== */
let contador = 0;
let tempoRestante = 0;
let jogoAtivo = false;
let intervaloId = null;
let galinhaEl = null;
let audioCtx = null;
let soundOn = true;

/* ===== Elementos ===== */
const timerEl = document.getElementById('timer');
const contadorEl = document.getElementById('contador');
const gameArea = document.getElementById('game-area');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const resultadoEl = document.getElementById('resultado');
const listaHistoricoEl = document.getElementById('lista-historico');
const soundBtn = document.getElementById('sound-btn');
const tempoRange = document.getElementById('tempo');
const tempoVal = document.getElementById('tempo-val');

/* ===== Áudio gerado no código ===== */
function ensureAudioCtx(){
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
function playPop(){
  if (!soundOn) return;
  ensureAudioCtx();
  const t0 = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(580, t0);
  o.frequency.exponentialRampToValueAtTime(220, t0 + 0.12);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(t0); o.stop(t0 + 0.16);
}

/* ===== Helpers ===== */
function createGalinhaElement(){
  const wrap = document.createElement('div');
  wrap.className = 'galinha';
  wrap.innerHTML = `
    <div class="body"></div>
    <div class="head"><div class="eye"></div></div>
    <div class="beak"></div>
    <div class="wing"></div>
    <div class="comb"></div>
  `;
  return wrap;
}
function createOvoElement(){
  const d = document.createElement('div');
  d.className = 'ovo';
  return d;
}
function spawnGalinhaAndEgg(){
  if (!jogoAtivo) return;

  // remove galinha anterior
  if (galinhaEl){ galinhaEl.remove(); galinhaEl = null; }

  const areaW = gameArea.clientWidth;
  const areaH = gameArea.clientHeight;

  const maxX = Math.max(0, areaW - GALINHA_W - 8);
  const maxY = Math.max(0, areaH - GALINHA_H - 38);

  const x = Math.round(Math.random() * maxX);
  const y = Math.round(Math.random() * maxY);

  galinhaEl = createGalinhaElement();
  galinhaEl.style.left = x + 'px';
  galinhaEl.style.top  = y + 'px';
  gameArea.appendChild(galinhaEl);

  const ovo = createOvoElement();
  ovo.style.left = (x + Math.round(GALINHA_W * 0.35)) + 'px';
  ovo.style.top  = (y + Math.round(GALINHA_H * 0.78)) + 'px';
  gameArea.appendChild(ovo);

  contador++;
  contadorEl.innerText = `Ovos: ${contador}`;

  if (navigator.vibrate) navigator.vibrate(25);
  playPop();

  // esconder dica após primeira jogada
  const hint = gameArea.querySelector('.hint');
  if (hint) hint.remove();
}
function limparGameArea(){
  gameArea.querySelectorAll('.ovo, .galinha').forEach(n => n.remove());
  galinhaEl = null;
}

/* ===== Histórico ===== */
function saveHistorico(pontos){
  const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  arr.push({ score: pontos, at: new Date().toISOString() });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}
function atualizarHistoricoUI(){
  const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  listaHistoricoEl.innerHTML = '';
  arr.slice().reverse().forEach(e=>{
    const d = new Date(e.at);
    const li = document.createElement('li');
    li.textContent = `${d.toLocaleString()}: ${e.score} ovos`;
    listaHistoricoEl.appendChild(li);
  });
}
function clearHistorico(){
  localStorage.removeItem(STORAGE_KEY);
  atualizarHistoricoUI();
}

/* ===== Fluxo do Jogo ===== */
function startChallenge(){
  // desbloqueia áudio no primeiro toque/press
  ensureAudioCtx();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  clearInterval(intervaloId);
  limparGameArea();
  contador = 0;
  tempoRestante = CHALLENGE_SECONDS;
  contadorEl.innerText = `Ovos: ${contador}`;
  timerEl.innerText = `Tempo: ${tempoRestante}`;
  resultadoEl.innerText = '';
  jogoAtivo = true;
  startBtn.style.display = 'none';

  intervaloId = setInterval(()=>{
    tempoRestante--;
    timerEl.innerText = `Tempo: ${tempoRestante}`;
    if (tempoRestante <= 0){
      endChallenge();
    }
  }, 1000);
}
function endChallenge(){
  jogoAtivo = false;
  clearInterval(intervaloId);
  saveHistorico(contador);
  resultadoEl.innerText = `⏰ Tempo acabou! Você botou ${contador} ovos.`;
  limparGameArea();
  startBtn.style.display = 'inline-block';
  atualizarHistoricoUI();
}

/* ===== Entradas (um ovo por press/click) ===== */
// Space: apenas no keydown sem repetição
window.addEventListener('keydown', ev=>{
  if (ev.code === 'Space' && !ev.repeat){
    ev.preventDefault();
    spawnGalinhaAndEgg();
  }
});
// Pointer: 1 por pointerup, apenas botão primário/touch
gameArea.addEventListener('pointerup', ev=>{
  if (ev.pointerType === 'mouse' && ev.button !== 0) return;
  spawnGalinhaAndEgg();
});
// Evitar menu de contexto e seleção acidental
gameArea.addEventListener('contextmenu', ev=> ev.preventDefault());

/* ===== Botões ===== */
startBtn.addEventListener('click', startChallenge);
resetBtn.addEventListener('click', ()=>{
  if (confirm('Limpar todo o histórico?')) clearHistorico();
});
soundBtn.addEventListener('click', ()=>{
  soundOn = !soundOn;
  soundBtn.setAttribute('aria-pressed', String(soundOn));
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
});
tempoRange.addEventListener('input', ()=>{
  CHALLENGE_SECONDS = Number(tempoRange.value);
  tempoVal.textContent = CHALLENGE_SECONDS;
});

/* ===== Init ===== */
tempoVal.textContent = CHALLENGE_SECONDS;
atualizarHistoricoUI();
timerEl.innerText = `Tempo: 0`;
contadorEl.innerText = `Ovos: 0`;
