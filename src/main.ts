import './style.css';
import type { Game } from './game';
import {HEROES} from './heroes';
import {pickHero, riverDraft, riverRoster, type PickId} from './river-roster';
import type { InputState, Point } from './types';
import type { NativeBattlefield } from './native-battlefield';

const app = document.querySelector<HTMLDivElement>('#app')!;
let selectedHero: PickId = 'arthur';
let previewAbility = 0;
let mode: 'practice' | 'river' = new URLSearchParams(location.search).has('river') ? 'river' : 'practice';
if(mode==='river' && new URLSearchParams(location.search).get('hero')==='oriel')selectedHero='oriel';
let game: Game | null = null;
let animationFrame = 0;
let matchEvents: AbortController | null = null;
let matchGeneration = 0;
let nativeBattlefield: NativeBattlefield | null = null;
const diagnosticsEnabled = new URLSearchParams(location.search).has('diagnostics');

function heroEmblem(heroId: PickId) {
  const hero = pickHero(heroId);
  return `<img src="${hero.portrait}" alt="" draggable="false" />`;
}

function landingTemplate() {
  const hero = pickHero(selectedHero);
  const choices=mode==='river'?riverRoster:HEROES;
  const draft=mode==='river'?riverDraft(selectedHero):undefined;
  const abilities = [hero.passive, ...hero.skills];
  const ability = abilities[previewAbility];
  return `<main class="hero-selection" data-match="${mode}" style="--hero-color:${hero.color};--hero-art:url('${hero.splash}')">
    <div class="selection-background" aria-hidden="true"></div>
    <header class="selection-header">
      <div class="selection-heading"><span class="hok-symbol" aria-hidden="true">♜</span><div><small>HONOR OF KINGS</small><h1>Hero Selection</h1></div></div>
      <div class="mode-pick" role="group" aria-label="Match mode"><button data-mode="practice" aria-pressed="${mode==='practice'}">Practice</button><button data-mode="river" aria-pressed="${mode==='river'}">River Watch</button></div>
      <div class="selection-actions"><button class="icon-button" data-action="help" aria-label="Show controls">?</button></div>
    </header>
    <aside class="draft-team" aria-label="Your team">
      ${Array.from({ length: 5 }, (_, index) => { const teammate = draft ? pickHero(draft[index].id) : index === 0 ? hero : HEROES[index % HEROES.length]; return `<div class="draft-team-member ${index === 0 ? 'is-player' : ''}"><span class="team-member-portrait">${heroEmblem(teammate.id)}</span><span><b>${index === 0 ? 'You' : `Teammate ${index}`}</b><small>${teammate.name}</small></span><i>${index === 0 ? '✓' : '·'}</i></div>`; }).join('')}
    </aside>
    <section class="selected-hero-detail" aria-labelledby="selected-hero-name">
      <span class="hero-role-label">${hero.role} <i>·</i> ${hero.lane}</span>
      <h2 id="selected-hero-name">${hero.name}</h2><span class="hero-chinese-name" lang="zh">${hero.chineseName}</span>
      <div class="hero-ability-tabs" aria-label="Hero abilities">${abilities.map((skill, index) => `<button data-preview="${index}" class="${previewAbility === index ? 'selected' : ''}" aria-label="${skill.name}" aria-pressed="${previewAbility === index}"><img src="${skill.icon}" alt=""/><small>${index === 0 ? 'PASSIVE' : index === 3 ? 'ULTIMATE' : `SKILL ${index}`}</small></button>`).join('')}</div>
      <article class="ability-detail"><span>${previewAbility === 0 ? 'PASSIVE' : previewAbility === 3 ? 'ULTIMATE' : `SKILL ${previewAbility}`}</span><h3>${ability.name}</h3><p>${ability.description}</p></article>
    </section>
    <section class="hero-roster" aria-label="Hero roster"><header><h2>Heroes</h2><span>${choices.length}</span></header><div class="hero-cards" role="radiogroup" aria-label="Choose your hero">${choices.map((choice) => `<button class="hero-card ${selectedHero === choice.id ? 'selected' : ''}" data-hero="${choice.id}" role="radio" aria-checked="${selectedHero === choice.id}" style="--card-color:${choice.color}"><img src="${choice.portrait}" alt=""/><span><strong>${choice.name}</strong><small>${choice.role}</small></span><i>${selectedHero === choice.id ? '✓' : ''}</i></button>`).join('')}</div><button class="confirm-hero" data-action="start">${mode==='river'?'Play River Watch':'Confirm'}</button><p class="selection-control-hint">${mode==='river'?'4 heroes · Private 5v5 rooms':'WASD move · Q E R skills'}</p></section>
    <footer class="selection-footer"><span>HONOR OF KINGS <i>王者荣耀</i></span><button data-action="help">Controls</button></footer>
    <div class="modal-backdrop hidden" id="help-modal"><section class="dialog help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-title"><button class="dialog-close" data-action="close-help" aria-label="Close">×</button><small class="dialog-kicker">PRACTICE</small><h2 id="help-title">Controls</h2><div class="guide-grid"><div><b>01</b><h3>Move and attack</h3><p>WASD or the joystick moves your hero. Aim with the mouse. Hold click or Space for basic attacks. Hold Z for minions, C for structures.</p></div><div><b>02</b><h3>Use your skills</h3><p>Q, E and R cast skills. On touch, drag a skill to aim and release to cast. Use + to learn skills as you level up.</p></div><div><b>03</b><h3>Push to the crystal</h3><p>Tap the map or press M to send two allies. Push behind minions, clear a lane and destroy the crystal. B buys gear.</p></div></div><button class="primary-small" data-action="close-help">Close</button></section></div>
  </main>`;
}

function showLanding() {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  matchEvents?.abort(); matchGeneration++; nativeBattlefield?.dispose(); nativeBattlefield = null;
  animationFrame = 0; game = null;
  app.innerHTML = landingTemplate();
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-mode]')) {
    button.onclick=()=>{ mode=button.dataset.mode==='river'?'river':'practice';if(mode==='practice' && selectedHero==='oriel')selectedHero='arthur';showLanding(); };
  }
  app.querySelectorAll<HTMLButtonElement>('[data-hero]').forEach((button) => button.addEventListener('click', () => {
    selectedHero = button.dataset.hero as PickId; previewAbility = 0;
    showLanding();
    requestAnimationFrame(() => document.querySelector(`[data-hero="${selectedHero}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }));
  }));
  app.querySelectorAll<HTMLButtonElement>('[data-preview]').forEach((button) => button.addEventListener('click', () => { previewAbility = Number(button.dataset.preview); showLanding(); }));
  app.querySelectorAll<HTMLElement>('[data-action]').forEach((element) => element.addEventListener('click', () => {
    const action = element.dataset.action;
    if (action === 'start') { startMatch(selectedHero); }
    if (action === 'help') document.querySelector('#help-modal')?.classList.remove('hidden');
    if (action === 'close-help') document.querySelector('#help-modal')?.classList.add('hidden');
  }));
  app.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((button) => button.addEventListener('click', () => {
    if (button.dataset.nav === 'heroes') document.querySelector('#hero-select')?.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }));
}

function gameTemplate(heroId: PickId) {
  const hero = pickHero(heroId);
  return `<main class="game-shell">
    <canvas id="game-canvas" aria-label="Honor of Kings battlefield"></canvas>
    <div class="game-topbar">
      <button class="hud-icon" data-game-action="pause" aria-label="Pause game">Ⅱ</button>
      <div class="match-score"><div class="team-score blue"><span>BLUE</span><b id="blue-score">0</b></div><div class="match-clock"><small>HONOR OF KINGS</small><b id="match-time">00:00</b></div><div class="team-score red"><b id="red-score">0</b><span>RED</span></div></div>
      <div class="hud-actions"><button class="hud-icon score-toggle" data-game-action="scores" aria-label="Open scoreboard">≡</button><span class="fps" id="fps">60 FPS</span><button class="hud-icon" data-game-action="help" aria-label="Show controls">?</button></div>
    </div>
    <button class="minimap-frame" data-game-action="lanes" aria-label="Open lane commands (M)" aria-haspopup="dialog"><canvas id="minimap" width="320" height="320" aria-label="Battlefield minimap"></canvas><strong class="lane-chip"><svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 18V2l12 3-4 3 4 4-12-2"/></svg><span><b class="lane-label">Lane command</b><small class="lane-detail"></small></span><kbd>M</kbd></strong></button>
    ${mode==='river'?'<button data-game-action="river" class="river-banner"><b>River Watch</b><small>Find the ford</small><i></i></button>':''}
    <div class="team-portraits" id="team-portraits" aria-label="Allied heroes"></div><div class="objective-strip"><span id="tower-count">♜ 9 : 9</span><span id="wave-time">Wave in 10s</span></div>
    <div class="announcement" id="announcement"><b></b><span></span></div>
    <div class="player-panel">
      <div class="player-portrait" style="--hero-color:${hero.color}">${heroEmblem(heroId)}<span id="player-level">1</span></div>
      <div class="player-bars"><div class="player-name"><b>${hero.name}</b><span>${hero.title}</span></div><div class="bar health"><i id="health-fill"></i><span id="health-text">${hero.health} / ${hero.health}</span></div><div class="bar mana"><i id="mana-fill"></i><span id="mana-text">${hero.mana} / ${hero.mana}</span></div><div class="xp-track"><i id="xp-fill"></i></div></div>
    </div>
    <div class="joystick-zone" id="joystick"><div class="joystick-ring"><img class="joystick-border-indicator" src="/assets/native/hud-sprites/joystick-borderindicator-image-quad.png" alt="" draggable="false"/><div class="joystick-knob" id="joystick-knob"></div></div><span>MOVE</span></div>
    <div class="economy-panel"><button class="shop-toggle" data-game-action="shop" aria-label="Open equipment shop"><span>◈</span><b id="gold-count">300</b><small>SHOP <kbd>B</kbd></small></button><div class="inventory" id="inventory" aria-label="Your equipment"></div></div>
    <div class="utility-controls"><button data-game-action="recall" id="recall-button" aria-label="Recall"><span><img src="/assets/native/utility-icons/900050.png" alt="" draggable="false"/></span><b>Recall</b><kbd>F</kbd></button><button data-game-action="recover" id="recovery-button" aria-label="Recovery"><span><img src="/assets/native/utility-icons/HEAL1.png" alt="" draggable="false"/></span><b>Recovery</b><kbd>G</kbd><i id="recovery-timer"></i></button><button data-game-action="flash" id="flash-button" aria-label="Flash"><span><img src="/assets/native/utility-icons/flash.png" alt="" draggable="false"/></span><b>Flash</b><kbd>H</kbd><i id="flash-timer"></i></button></div>
    <div class="recall-progress hidden" id="recall-progress"><span>RETURNING TO BASE</span><div><i id="recall-fill"></i></div><small>Moving, attacking, or taking damage cancels recall</small></div>
    <div class="combat-controls">
      <div class="skill-row">${hero.skills.map((skill, index) => `<div class="skill-slot"><button class="upgrade-skill hidden" data-upgrade="${index}" aria-label="Upgrade ${skill.name}"><img src="/assets/native/hud-sprites/image-quad-Btatlea_dd_cIon--52316743540618401.png" alt="" draggable="false"/></button><button class="skill-button" data-skill="${index}" style="--skill-color:${hero.color}" aria-label="${skill.name}: ${skill.description}"><span class="skill-key">${['Q', 'E', 'R'][index]}</span><span class="skill-icon"><img src="${skill.icon}" alt=""/></span><span class="skill-cooldown" id="cooldown-${index}"></span><small>${skill.name}</small><span class="skill-rank" id="rank-${index}"></span></button></div>`).join('')}</div>
      <div class="target-controls"><button data-target="minion" aria-label="Attack minions">♟<kbd>Z</kbd></button><button data-target="structure" aria-label="Attack structures">♜<kbd>C</kbd></button></div><button class="attack-button" id="attack-button" aria-label="Basic attack"><img src="/assets/native/hud-sprites/image-quad-Btatlec_ommnoAttcak-6935403216497822851.png" alt="" draggable="false"/><small>ATTACK</small></button>
    </div>
    <div class="controls-hint">WASD MOVE <span>·</span> HOLD CLICK ATTACK <span>·</span> Q E R SKILLS <span>·</span> B SHOP <span>·</span> F RECALL</div>
    <div class="death-overlay hidden" id="death-overlay"><small>YOU HAVE FALLEN</small><b id="respawn-time">7</b><span>Return to the fight. </span></div>
    <div class="shop-overlay hidden" id="shop-panel"></div>
    <div class="modal-backdrop hidden" id="score-modal"><section class="dialog scoreboard-dialog" role="dialog" aria-modal="true" aria-labelledby="score-title"><button class="dialog-close" data-game-action="close-scores" aria-label="Close scoreboard">×</button><small class="dialog-kicker">5 vs 5 · HONOR OF KINGS</small><h2 id="score-title">Battle overview</h2><div id="scoreboard"></div><p>Clear a full lane of towers, then destroy the enemy crystal.</p></section></div>
    <div class="modal-backdrop hidden" id="pause-modal"><section class="dialog pause-dialog"><small class="dialog-kicker">${mode==='river'?'RIVER WATCH':'PRACTICE'} PAUSED</small><h2>Paused</h2>${mode==='river'?'<div class="invite"><button class="invite-action">Host 5v5</button><div class="invite-links" hidden><label>Blue<input readonly aria-label="Blue invite link"/></label><label>Red<input readonly aria-label="Red invite link"/></label></div><span class="invite-status">Invite four allies and five opponents. Bots fill open seats.</span></div>':'<p>The practice match is paused.</p>'}<button class="primary-small" data-game-action="resume">Resume</button><button class="secondary-small" data-game-action="restart">Restart</button><button class="text-button" data-game-action="quit">Hero selection</button><div class="pause-controls">WASD · Move &nbsp; Q E R · Skills &nbsp; Click · Attack</div></section></div>
    <div class="modal-backdrop hidden" id="result-modal"><section class="dialog result-dialog"><small class="dialog-kicker">MATCH COMPLETE</small><h2 id="result-title">VICTORY</h2><p id="result-copy">The Red Crystal has been destroyed.</p><div class="result-stats"><div><b id="result-kills">0</b><span>TEAM KILLS</span></div><div><b id="result-time">00:00</b><span>MATCH TIME</span></div><div><b id="result-level">1</b><span>HERO LEVEL</span></div></div><button class="primary-small" data-game-action="restart">PLAY AGAIN</button><button class="text-button" data-game-action="quit">Choose another hero</button></section></div>
    <div class="modal-backdrop hidden" id="game-help-modal"><section class="dialog help-dialog" role="dialog" aria-modal="true"><button class="dialog-close" data-game-action="close-help">×</button><small class="dialog-kicker">${hero.role.toUpperCase()}</small><h2>${hero.name}'s abilities</h2><p>Earn XP near defeated enemies. Tap + to learn or upgrade a skill. Your ultimate unlocks at level 4. On touch, drag a skill to aim and release to cast.</p><div class="ability-guide">${hero.skills.map((skill, index) => `<div><span style="color:${hero.color}"><img src="${skill.icon}" alt=""/></span><section><small>${['Q', 'E', 'R'][index]} · ${skill.cooldown}s cooldown</small><h3>${skill.name}</h3><p>${skill.description}</p></section></div>`).join('')}</div><button class="primary-small" data-game-action="close-help">BACK TO BATTLE</button></section></div>
  </main>`;
}

async function startMatch(heroId: PickId) {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  matchEvents?.abort(); nativeBattlefield?.dispose(); nativeBattlefield = null; matchEvents = new AbortController();
  const signal = matchEvents.signal;
  const orientationGuard=document.getElementById('orientation-guard')!;
  orientationGuard.hidden=true;
  signal.addEventListener('abort',()=>{orientationGuard.hidden=false;},{once:true});
  const generation = ++matchGeneration;
  selectedHero = heroId;
  game = null;
  app.innerHTML = '<main class="game-shell"><div class="battlefield-loading"><div><p role="status">Preparing match…</p><div class="battlefield-loading-actions"><button class="primary-small" hidden>Reload game</button><button class="secondary-small">Back to heroes</button></div></div></div></main>';
  app.querySelector('.secondary-small')!.addEventListener('click', () => {if(generation===matchGeneration)showLanding();}, {signal});
  const reloadMatch=app.querySelector<HTMLButtonElement>('.primary-small')!;
  reloadMatch.addEventListener('click',()=>{if(generation===matchGeneration)location.reload();},{signal});
  let runtime: typeof import('./match-runtime');
  try {runtime = await import('./match-runtime');}
  catch (error) {
    if (generation !== matchGeneration) return;
    console.error('Match runtime could not load', error);
    app.querySelector('[role="status"]')!.textContent = 'Could not prepare the match. Reload the game or return to heroes.';
    reloadMatch.hidden=false;reloadMatch.focus();
    return;
  }
  if (generation !== matchGeneration) return;
  const {Game,getEquipment,mountNativeEquipmentShop,layoutNativeHud,mountNativeJoystick,PracticeKillQueue,mountNativeKillBanner,browserAngelaS1ActiveTouchAxes,BrowserNativeFrameClock,BrowserPresentationGate,mountSkillControls,mountCombatControls,mountLaneMap} = runtime;
  app.innerHTML = gameTemplate(heroId);
  game = new Game(heroId,mode);
  const jungleTemplateKeys=game.nativeJungleTemplateKeys;
  const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
  const ctx = canvas.getContext('2d')!;
  let battlefieldLoading = true;
  let battlefieldFailed = false;
  const presentationGate = new BrowserPresentationGate();
  const loading = document.createElement('div'); loading.className = 'battlefield-loading';
  const loadingPanel = document.createElement('div'), loadingLabel = document.createElement('p');
  loadingLabel.setAttribute('role', 'status'); loadingLabel.textContent = 'Loading battlefield…';
  const cancelLoading = document.createElement('button'); cancelLoading.className = 'secondary-small'; cancelLoading.textContent = 'Back to heroes';
  cancelLoading.addEventListener('click', () => {if(generation===matchGeneration)showLanding();}, {signal});
  let nativeCodeReady=false;
  const retryLoading=document.createElement('button');retryLoading.className='primary-small';retryLoading.textContent='Try again';retryLoading.hidden=true;
  retryLoading.addEventListener('click',()=>{if(generation===matchGeneration){if(nativeCodeReady)void startMatch(heroId);else location.reload();}},{signal});
  const loadingActions=document.createElement('div');loadingActions.className='battlefield-loading-actions';loadingActions.append(retryLoading,cancelLoading);
  loadingPanel.append(loadingLabel,loadingActions);loading.append(loadingPanel);canvas.after(loading);
  void import('./native-battlefield').then(async ({ NativeBattlefield }) => {
    if (generation !== matchGeneration) return;
    nativeCodeReady=true;
    const battlefield = new NativeBattlefield(); nativeBattlefield = battlefield;
    canvas.before(battlefield.canvas); battlefield.resize(canvas.clientWidth, canvas.clientHeight);
    presentationGate.invalidate();
    battlefield.canvas.addEventListener('webglcontextrestored', () => presentationGate.invalidate(), {signal});
    await battlefield.load(() => { if (generation === matchGeneration) loadingLabel.textContent = 'Loading battlefield…'; });
    if (generation !== matchGeneration) return;
    await battlefield.loadJungleTemplates(jungleTemplateKeys,() => { if (generation === matchGeneration) loadingLabel.textContent = 'Loading jungle camps…'; });
    if (generation !== matchGeneration) return;
    battlefieldLoading = false; loading.remove();orientationGuard.hidden=false;
    presentationGate.invalidate();
  }).catch((error: unknown) => {
    if (generation !== matchGeneration) return;
    console.error('Native battlefield could not load', error);
    nativeBattlefield?.dispose(); nativeBattlefield = null;
    battlefieldFailed = true;
    loadingLabel.textContent='Could not load the battlefield. Try again or return to heroes.';
    retryLoading.textContent=nativeCodeReady?'Try again':'Reload game';retryLoading.hidden=false;retryLoading.focus();
  });
  const minimap = document.querySelector<HTMLCanvasElement>('#minimap')!;
  const minimapCtx = minimap.getContext('2d')!;
  const input: InputState = { move: { x: 0, y: 0 }, aim: { x: 1, y: 0 }, pointerWorld: { x: 0, y: 0 }, attack: false };
  const keys = new Set<string>();
  let helpVisible = false;
  let pointerAimed = false;
  let resultShown = false;
  let lastTime = performance.now();
  const nativeFrameClock=new BrowserNativeFrameClock();
  let frame = 0;
  type Overlay = 'shop' | 'scores' | 'lanes';
  let overlay: Overlay | null = null;
  const laneMap = mountLaneMap(game, minimapCtx, closeOverlay);
  if(game.watch)runtime.mountHost(game,app.querySelector('.invite')!,signal,laneMap.terrain);
  let inventoryKey = 'initial';
  const ui = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  let equipmentShop:ReturnType<typeof mountNativeEquipmentShop>|null=null;
  let shopStateKey = '';
  signal.addEventListener('abort', () => equipmentShop?.dispose(), { once: true });
  const killQueue = new PracticeKillQueue();
  const killBanner = mountNativeKillBanner(canvas.parentElement!);
  signal.addEventListener('abort', () => killBanner.dispose(), { once: true });


  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio); canvas.height = Math.round(canvas.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    nativeBattlefield?.resize(canvas.clientWidth, canvas.clientHeight);
    layoutNativeHud(canvas.parentElement!, canvas.clientWidth, canvas.clientHeight);
    killBanner.resize(canvas.clientWidth, canvas.clientHeight);
    presentationGate.invalidate();
  };
  resize(); window.addEventListener('resize', resize, { signal });

  function canRunMatch(){return !!game&&!game.isPaused&&!game.matchResult&&!battlefieldLoading&&!(window.innerWidth<900&&window.innerHeight>window.innerWidth);}
  function canUseControls(){return canRunMatch()&&!overlay&&!helpVisible;}
  const aimFromScreen = (clientX: number, clientY: number) => {
    if (!game || !canUseControls()) return;
    const bounds = canvas.getBoundingClientRect();
    const point = { x: clientX - bounds.left, y: clientY - bounds.top };
    input.pointerWorld = nativeBattlefield?.screenToWorld(point, game.sceneState()) ?? game.screenToWorld(point, canvas.clientWidth, canvas.clientHeight);
    pointerAimed = true;
  };
  canvas.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') aimFromScreen(event.clientX, event.clientY); });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const keyChange = (event: KeyboardEvent, down: boolean) => {
    if (['INPUT', 'TEXTAREA'].includes((event.target as HTMLElement).tagName)) return;
    const key = event.key.toLowerCase();
    if (overlay === 'lanes') {
      if (down && !event.repeat && (key === 'm' || key === 'escape')) { event.preventDefault(); closeOverlay(); }
      return;
    }
    if (key === 'm' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (down && !event.repeat && canUseControls()) toggleOverlay('lanes');
      return;
    }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'e', 'r', '1', '2', '3', ' ', 'escape', 'b', 'f', 'g', 'h', 'z', 'c', 'tab'].includes(key)) event.preventDefault();
    if (battlefieldLoading && key !== 'escape') return;
    // Cancellation requires a fresh press, just like held attack input. OS
    // repeats after resize/focus/menu transitions must not rearm movement.
    if (!down) keys.delete(key); else if (!event.repeat && canUseControls()) keys.add(key);
    combatControls.keyChange(key,down,event.repeat);
    if (down && !event.repeat) {
      if (event.shiftKey && /^Digit[123]$/.test(event.code)) combatControls.queueUpgrade(Number(event.code.slice(-1)) - 1);
      else {
        if (['q', '1'].includes(key)) castSkill(0);
        if (['e', '2'].includes(key)) castSkill(1);
        if (['r', '3'].includes(key)) castSkill(2);
      }
      if (key === 'escape') { if (helpVisible) closeHelp(); else if (overlay) closeOverlay(); else togglePause(); }
      if (key === 'b' && !game?.isPaused) toggleOverlay('shop');
      if (key === 'tab' && !game?.isPaused) toggleOverlay('scores');
      if (key === 'f') combatControls.queueUtility('recall');
      if (key === 'g') combatControls.queueUtility('recovery');
      if (key === 'h') combatControls.queueUtility('flash');
    }
  };
  window.addEventListener('keydown', (event) => keyChange(event, true), { signal });
  window.addEventListener('keyup', (event) => keyChange(event, false), { signal });
  window.addEventListener('blur', () => { resetInput(); if (game && !game.matchResult) togglePause(true); }, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { resetInput(); togglePause(true); } }, { signal });

  function castSkill(index: number) {
    if (!game || !canUseControls()) return;
    combatControls.queueSkill(index);
  }
  function skillResult(index:number,accepted:boolean){
    if(!accepted)return;
    document.querySelector(`[data-skill="${index}"]`)?.classList.add('cast');
    setTimeout(() => { if (generation === matchGeneration) document.querySelector(`[data-skill="${index}"]`)?.classList.remove('cast'); }, 180);
  }

  const skillControls=mountSkillControls(app.querySelectorAll<HTMLButtonElement>('[data-skill]'),{
    canUse:canUseControls,preview:(index,direction)=>game?.previewSkill(index,direction)??false,cast:castSkill,
    // Existing press-origin mapping stays explicit; native activation/camera
    // selection remains separate from this browser ownership adapter.
    dragDirection:(index,pixels)=>heroId==='angela'&&index===0
      ?browserAngelaS1ActiveTouchAxes(pixels,{width:canvas.clientWidth,height:canvas.clientHeight})
      :{x:pixels.x/85,y:pixels.y/85},
  },signal);
  const combatControls=mountCombatControls(canvas,app.querySelectorAll<HTMLButtonElement>('#attack-button,[data-target]'),input,{
    canUse:canUseControls,aim:aimFromScreen,captureSkill:index=>game?.captureSkillInput(index),captureUtility:kind=>game?.captureUtilityInput(kind),
    advanceLogic:(deltaMs,commands)=>game!.updateNativeLogic(deltaMs,commands,skillResult),advanceActors:deltaMs=>game!.updateNativeActors(deltaMs),
  },signal);

  const joystick = document.querySelector<HTMLDivElement>('#joystick')!;
  const joystickControl = mountNativeJoystick(joystick, input, signal, canUseControls);
  function resetInput(){keys.clear();combatControls.cancel();skillControls.cancel();joystickControl.release();input.move={x:0,y:0};}
  window.addEventListener('resize',resetInput,{signal});signal.addEventListener('abort',resetInput,{once:true});


  function closeOverlay() {
    const previous = overlay;
    overlay = null; game?.previewSkill(null);
    if (previous === 'lanes') laneMap.close();
    ui('shop-panel').classList.add('hidden'); ui('score-modal').classList.add('hidden');
    resetInput();
    if (previous) app.querySelector<HTMLButtonElement>(`[data-game-action="${previous}"]`)?.focus({ preventScroll: true });
  }
  function refreshEquipmentShop() {
    if (!game || !equipmentShop) return;
    const state = game.snapshot();
    equipmentShop.update({ gold: state.gold, inventory: state.inventory.map(Number) });
    shopStateKey = `${state.gold}:${state.inventory.join('|')}:${state.result ?? ''}`;
  }
  function toggleOverlay(kind: Overlay) {
    if (!game || game.isPaused || game.snapshot().result) return;
    if (overlay === kind) { closeOverlay(); return; }
    closeOverlay(); overlay = kind;
    if (kind === 'lanes') { laneMap.open(); return; }
    ui(kind === 'shop' ? 'shop-panel' : 'score-modal').classList.remove('hidden');
    if (kind === 'shop') {
      // Hidden image elements still fetch. Build the shop only on first use,
      // then retain its category/selection and DOM for later openings.
      equipmentShop??=mountNativeEquipmentShop(ui('shop-panel'), {
        close: () => closeOverlay(),
        buy: id => { if (game?.buyItem(String(id))) refreshEquipmentShop(); },
        sell: index => { if (game?.sellItem(index)) refreshEquipmentShop(); },
        quote: id => game?.getEquipmentQuote(String(id)),
      });
      refreshEquipmentShop();
      ui('shop-panel').querySelector<HTMLButtonElement>('.native-equip-close')?.focus();
    } else app.querySelector<HTMLButtonElement>('[data-game-action="close-scores"]')?.focus({ preventScroll: true });
  }
  app.querySelectorAll<HTMLButtonElement>('[data-upgrade]').forEach((button) => button.addEventListener('pointerdown', (event) => {
    event.preventDefault(); event.stopPropagation();
    if(event.pointerType!=='mouse'||event.button===0)combatControls.queueUpgrade(Number(button.dataset.upgrade));
  }));

  function closeHelp() {
    helpVisible = false; ui('game-help-modal').classList.add('hidden'); game?.setPaused(false);
  }
  function togglePause(force?: boolean) {
    if (helpVisible) { if (!force) closeHelp(); return; }
    if (!game || game.snapshot().result) return;
    const paused = force ?? !game.isPaused;
    closeOverlay(); keys.clear(); input.attack = false;
    game.setPaused(paused);
    document.querySelector('#pause-modal')?.classList.toggle('hidden', !paused);
  }
  app.querySelectorAll<HTMLElement>('[data-game-action]').forEach((element) => element.addEventListener('click', () => {
    const action = element.dataset.gameAction;
    if ((action === 'lanes' || action === 'river') && canUseControls()) toggleOverlay('lanes');
    if (action === 'shop') toggleOverlay('shop');
    if (action === 'scores') toggleOverlay('scores');
    if (action === 'close-shop' || action === 'close-scores') closeOverlay();
    if (action === 'recall') combatControls.queueUtility('recall');
    if (action === 'recover') combatControls.queueUtility('recovery');
    if (action === 'flash') combatControls.queueUtility('flash');
    if (action === 'pause') togglePause(true);
    if (action === 'resume') togglePause(false);
    if (action === 'restart') startMatch(selectedHero);
    if (action === 'quit') showLanding();
    if (action === 'help') { closeOverlay(); helpVisible = true; game?.setPaused(true); document.querySelector('#game-help-modal')?.classList.remove('hidden'); }
    if (action === 'close-help') closeHelp();
  }));

  const updateBar = (id: string, value: number, max: number, text: string) => {
    const fill = document.querySelector<HTMLElement>(`#${id}-fill`); const label = document.querySelector(`#${id}-text`);
    if (fill) fill.style.width = `${Math.max(0, (max > 0 ? value / max * 100 : 0))}%`;
    if (label) label.textContent = text;
  };
  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

  let lastHudUpdate = -Infinity, lastMinimapUpdate = -Infinity;
  const loop = (now: number) => {
    if (!game) return;
    if(battlefieldFailed){animationFrame=0;return;}
    const uiDelta = Math.max(0, (now - lastTime) / 1000);
    lastTime = now;
    const horizontal = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    const vertical = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
    combatControls.sample();
    if (!canUseControls()) { input.move = { x: 0, y: 0 }; input.attack = false; }
    else if (horizontal || vertical) input.move = { x: horizontal, y: vertical };
    else if (!joystickControl.active) input.move = { x: 0, y: 0 };
    if (!pointerAimed && Math.hypot(input.move.x, input.move.y) > 0.05) {
      const direction: Point = { x: input.move.x, y: input.move.y };
      input.aim = direction;
    }
    game.setInput(input);
    const running=canRunMatch();
    game.observeRenderDelta(uiDelta);
    for(const event of nativeFrameClock.advance(now,running).events){
      if(event.kind==='logic')combatControls.advanceLogic(event.delta!);
      else if(event.kind==='micro')combatControls.advanceActors(event.delta!);
    }
    // Consume after the clock flushes any pending Actor phase on pause. Keep
    // one final image, including cleared aim guides and the latest minimap.
    if (presentationGate.consume(running)) {
      const renderState=diagnosticsEnabled?game.renderState():game.sceneState();
      if (nativeBattlefield) nativeBattlefield.render(ctx, renderState,running?uiDelta:0);
      else game.render(ctx, canvas.clientWidth, canvas.clientHeight);
      if (!running || now - lastMinimapUpdate >= 1000 / 8) {
        lastMinimapUpdate = now;
        if ('jungle' in renderState) {
          canvas.dataset.jungleCamps=JSON.stringify(renderState.jungle);
          if('structureProtection' in renderState)canvas.dataset.structureProtection=JSON.stringify(renderState.structureProtection);
          if('minionAttacks' in renderState)canvas.dataset.minionAttacks=JSON.stringify(renderState.minionAttacks);
          canvas.dataset.jungleActors=JSON.stringify(renderState.units.filter(u=>u.nativeJungleSpawnId).map(u=>({id:u.id,key:u.nativeJungleKey,spawnId:u.nativeJungleSpawnId,pos:u.pos,elevation:u.nativeElevation,hp:u.hp,maxHp:u.maxHp})));
        }
        if (nativeBattlefield) {
          const terrain = nativeBattlefield.renderMinimap(minimapCtx, minimap.width, minimap.height, renderState);
          laneMap.update(renderState, terrain);
        }
        else game.renderMinimap(minimapCtx, minimap.width, minimap.height);
      }
    }
    killQueue.enqueue(game.drainHeroKillEvents());
    // Browser pause freezes presentation. Native UnityCache.Time time-scale and
    // priority merging remain unobserved; this clock is independent of sim ms.
    if (!game.isPaused) killQueue.update(uiDelta);
    if (killQueue.current && !game.matchResult) {
      killBanner.show(killQueue.current); killBanner.sampleTime(killQueue.animationSeconds);
    }
    else killBanner.hide();
    // Touch input, simulation and animation remain frame driven. HUD text and
    // bars need only ten updates per second, independent of display refresh rate.
    if (now - lastHudUpdate >= 100 || (game.matchResult && !resultShown)) {
      lastHudUpdate = now;
      const state = game.snapshot();
      ui('gold-count').textContent = String(state.gold);
      const nextShopKey = `${state.gold}:${state.inventory.join('|')}:${state.result ?? ''}`;
      if (overlay === 'shop' && shopStateKey !== nextShopKey) { shopStateKey = nextShopKey; equipmentShop?.update({ gold: state.gold, inventory: state.inventory.map(Number) }); }
      ui('tower-count').textContent = `♜ ${state.blueTowers} : ${state.redTowers}`;
      ui('wave-time').textContent = `Wave in ${Math.ceil(state.nextWave)}s`;
      ui('recall-progress').classList.toggle('hidden', state.recall <= 0);
      ui('recall-fill').style.width = `${(1 - state.recall / state.recallDuration) * 100}%`;
      ui<HTMLButtonElement>('recovery-button').disabled = state.recoveryCooldown > 0 || !state.playerAlive;
      ui<HTMLButtonElement>('flash-button').disabled = state.flashCooldown > 0 || !state.playerAlive;
      ui('flash-timer').textContent = state.flashCooldown > 0 ? `${Math.ceil(state.flashCooldown)}` : '';
      ui('recovery-timer').textContent = state.recoveryCooldown > 0 ? `${Math.ceil(state.recoveryCooldown)}` : '';
      if (inventoryKey !== state.inventory.join('|')) {
        inventoryKey = state.inventory.join('|');
        ui('inventory').replaceChildren(...Array.from({ length: 6 }, (_, index) => {
          const item = getEquipment(state.inventory.filter(id => getEquipment(id)?.slot === 'common')[index]);
          const slot = document.createElement('span'); slot.className = `inventory-slot ${item ? 'filled' : ''}`; slot.title = item ? `${item.name}: ${item.description}` : 'Empty equipment slot';
          if (item) { const image = document.createElement('img'); image.src = item.icon; image.alt = ''; slot.append(image); } else slot.textContent = '·'; return slot;
        }));
      }
      if (frame++ % 2 === 0) {
        ui('team-portraits').innerHTML = state.scores.filter((score) => score.team === 'blue' && !score.player).map((score) => `<span class="${score.alive ? '' : 'is-dead'} ${laneMap.isAssigned(score.id) ? 'is-assigned' : ''}" title="${score.name}">${heroEmblem(score.oriel?'oriel':score.heroId)}</span>`).join('');
        if (overlay === 'scores') {
          const watch=game.watch?.snapshot();
          ui('scoreboard').innerHTML = (['blue', 'red'] as const).map(team => {
            const rows=state.scores.filter(score=>score.team===team).map(score=>{
              const items=watch ? score.inventory.map(id=>{
                const item=getEquipment(id);
                return item ? `<img src="${item.icon}" alt="${item.name}" title="${item.name}"/>` : '';
              }).join('') : '';
              const role=score.player?' · YOU':watch?.humans.includes(score.id)?' · LIVE':'';
              return `<div class="score-row ${score.player ? 'is-player' : ''} ${score.alive ? '' : 'is-dead'}">
                <span>${heroEmblem(score.oriel?'oriel':score.heroId)}</span><b>${score.name}${role}<span class="score-items">${items}</span></b>
                <small>${score.level}</small><strong>${score.kills} / ${score.deaths}</strong><em>${score.gold}</em>
              </div>`;
            });
            return `<div class="score-team ${team}"><h3>${team.toUpperCase()}${watch?' · '+watch.totals[team]+' captures':''}<span>LVL &nbsp; K / D &nbsp; GOLD</span></h3>${rows.join('')}</div>`;
          }).join('');
        }
      }
      document.querySelector('#blue-score')!.textContent = String(state.blueKills);
      document.querySelector('#red-score')!.textContent = String(state.redKills);
      document.querySelector('#match-time')!.textContent = formatTime(state.time);
      document.querySelector('#player-level')!.textContent = String(state.playerLevel);
      document.querySelector('#fps')!.textContent = `${Math.round(state.fps)} FPS`;
      updateBar('health', state.playerHealth, state.playerMaxHealth, `${Math.ceil(state.playerHealth)} / ${state.playerMaxHealth}`);
      updateBar('mana', state.playerMana, state.playerMaxMana, `${Math.floor(state.playerMana)} / ${state.playerMaxMana}`);
      const xp = document.querySelector<HTMLElement>('#xp-fill')!; xp.style.width = `${Math.min(100, state.playerXp / state.playerXpNext * 100)}%`;
      state.cooldowns.forEach((cooldown, index) => {
        const overlay = document.querySelector(`#cooldown-${index}`)!;
        overlay.textContent = cooldown > 0.05 ? String(Math.ceil(cooldown)) : '';
        overlay.parentElement?.classList.toggle('cooling', cooldown > 0.05);
        const rank = state.skillRanks[index];
        overlay.parentElement?.classList.toggle('locked', !rank);
        if (!rank) overlay.textContent = index === 2 && state.playerLevel < 4 ? 'LV 4' : 'LOCKED';
        ui(`rank-${index}`).textContent = rank ? '•'.repeat(rank) : '';
        app.querySelector(`[data-upgrade="${index}"]`)?.classList.toggle('hidden', !game!.canUpgradeSkill(index));
      });
      const announcement = game.getAnnouncement();
      const announcementElement = document.querySelector<HTMLElement>('#announcement')!;
      announcementElement.classList.toggle('visible', announcement.life > 0 && !state.result && !killQueue.current);
      announcementElement.querySelector('b')!.textContent = announcement.text;
      announcementElement.querySelector('span')!.textContent = announcement.subtext;
      document.querySelector('#death-overlay')?.classList.toggle('hidden', state.playerAlive);
      if (!state.playerAlive) document.querySelector('#respawn-time')!.textContent = String(Math.ceil(state.respawn));
      if (state.result && !resultShown) {
        resultShown = true; closeOverlay();
        document.querySelector('#result-title')!.textContent = state.result === 'blue' ? 'VICTORY' : 'DEFEAT';
        document.querySelector('#result-copy')!.textContent = state.result === 'blue' ? 'The Red Crystal has been destroyed. Victory.' : 'The Blue Crystal has been destroyed. Defeat.';
        if(game.watch) {
          const {totals}=game.watch.snapshot();
          ui('result-copy').textContent+=' River captures · Blue '+totals.blue+' – '+totals.red+' Red';
        }
        document.querySelector('#result-kills')!.textContent = String(state.blueKills);
        document.querySelector('#result-time')!.textContent = formatTime(state.time);
        document.querySelector('#result-level')!.textContent = String(state.playerLevel);
        setTimeout(() => { if (generation === matchGeneration) document.querySelector('#result-modal')?.classList.remove('hidden'); }, 900);
      }
    }
    animationFrame = requestAnimationFrame(loop);
  };
  animationFrame = requestAnimationFrame(loop);
}

const nativeInspection = new URLSearchParams(location.search).get('inspectNative');
if (nativeInspection || ['inspectBeam','inspectSparkforged','inspectProjectile','inspectBody'].some(key=>new URLSearchParams(location.search).has(key)))
  await import('./native-loading-manager');
if (new URLSearchParams(location.search).has('inspectSparkforged')) {
  document.getElementById('orientation-guard')!.hidden=true;
  void import('./native-sparkforged-viewer').then(({mountNativeSparkforgedViewer})=>mountNativeSparkforgedViewer(app)).catch((error:unknown)=>{console.error(error);app.textContent='Sparkforged preview could not load; inspect browser diagnostics.';});
} else if (new URLSearchParams(location.search).has('inspectBeam')) {
  void import('./native-angela-s3-viewer').then(({mountNativeAngelaS3Viewer})=>mountNativeAngelaS3Viewer(app)).catch((error:unknown)=>{console.error(error);app.textContent='Native ultimate preview could not load; inspect browser diagnostics.';});
} else if (new URLSearchParams(location.search).has('inspectProjectile')) {
  void import('./native-projectile-viewer').then(({mountNativeProjectileViewer})=>mountNativeProjectileViewer(app)).catch((error:unknown)=>{console.error(error);app.textContent='Native particle preview could not load; inspect browser diagnostics.';});
} else if (new URLSearchParams(location.search).has('inspectBody')) {
  void import('./native-body-viewer').then(({ mountNativeBodyViewer }) => mountNativeBodyViewer(app, new URLSearchParams(location.search).get('inspectBody') ?? 'arthur'));
} else if (new URLSearchParams(location.search).has('inspectKill')) {
  void import('./native-kill-banner-viewer').then(({ mountNativeKillBannerViewer }) => mountNativeKillBannerViewer(app));
} else if (new URLSearchParams(location.search).has('inspectFonts')) {
  void import('./native-font-viewer').then(({ mountNativeFontViewer }) => mountNativeFontViewer(app));
} else if (new URLSearchParams(location.search).has('inspectAudio')) {
  void import('./native-audio-viewer').then(({ mountNativeAudioViewer }) => mountNativeAudioViewer(app, new URLSearchParams(location.search).get('inspectAudio') ?? 'hou-yi'));
} else if (nativeInspection?.startsWith('hero-')) {
  void import('./native-roster-viewer').then(({ mountNativeRosterViewer }) => mountNativeRosterViewer(app, nativeInspection));
} else if (nativeInspection) {
  void import('./native-viewer').then(({ mountNativeViewer }) => mountNativeViewer(app, nativeInspection));
} else if (/^#join=[a-f0-9]{32}$/.test(location.hash)) {
  const {mountCompanion}=await import('./river-room');
  mountCompanion(app,location.hash.slice(6));
} else showLanding();
