import {watchLabel,riverRadius,mistPockets,mistRadius} from './river-watch';
import type { Game } from './game';
import { closestLane, laneRoutes, lanes, type LaneCall } from './practice-lanes';
import type { Lane, Point, Team } from './types';
import './lane-map.css';

type Scene = ReturnType<Game['sceneState']>;
type Marker = Pick<Scene['units'][number], 'id'|'kind'|'team'|'dead'|'pos'|'player'|'hp'|'maxHp'>;
export type MapScene = {world:Scene['world'];units:readonly Marker[];player:Marker;watch?:Scene['watch']};
type Status = ReturnType<Game['laneStatus']>;
const names = { top: 'Top', mid: 'Mid', bottom: 'Bottom' };
const gold = '#ffe29a', blue = '#60deff', red = '#ff7678';
const title = (order: LaneCall) => (order.intent === 'push' ? 'Push ' : 'Defend ') + names[order.lane];

export function drawLaneMap(ctx: CanvasRenderingContext2D, scene: MapScene, status: Status | null, selected?: Lane) {
  const large = !!selected, order = status?.order;
  const lane = status ? selected ?? order?.lane : undefined;
  const focus = status?.lanes.find(row => row.lane === lane);
  const active = order && status?.lanes.find(row => row.lane === order.lane)?.[order.intent === 'push' ? 'red' : 'blue'];
  // Both canvases use the same normalized terrain. Reserve a margin on the
  // large map so a tower's HP bar stays visible even at the edge of a lane.
  const inset = large ? 21 : 0;
  const coord = (v: number, max: number) => Math.max(9, Math.min(391, inset + v / max * (400 - 2 * inset)));
  const x = (p: Point) => coord(p.x, scene.world.width), y = (p: Point) => coord(p.y, scene.world.height);
  ctx.save();
  ctx.scale(ctx.canvas.width / 400, ctx.canvas.height / 400);
  ctx.fillStyle = large ? '#06172994' : '#06172944';
  ctx.fillRect(0,0,400,400);
  if (scene.watch) {
    // Nonzero fill unites overlapping friendly vision circles.
    ctx.fillStyle=large?'#010a1988':'#010a19b8';ctx.fillRect(0,0,400,400);
    ctx.beginPath();
    for(const s of scene.watch.sight) {
      const r=s.radius*(400-2*inset)/scene.world.height;
      ctx.moveTo(x(s.pos)+r,y(s.pos));ctx.arc(x(s.pos),y(s.pos),r,0,2*Math.PI);
    }
    ctx.fillStyle='#76ced844';ctx.fill();
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const name of lanes) {
    if (!large && name !== lane) continue;
    ctx.beginPath();
    for (const point of laneRoutes.blue[name]) ctx.lineTo(x(point), y(point));
    ctx.strokeStyle = name === lane ? '#ffcc5952' : '#a3d7f326';
    ctx.lineWidth = large ? 16 : 11;
    ctx.stroke();
    ctx.strokeStyle = name === lane ? gold : '#abcede96';
    ctx.setLineDash([4,7]); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  }
  function circle(px: number, py: number, radius: number) {
    ctx.beginPath(); ctx.arc(px,py,radius,0,Math.PI * 2);
  }
  if (scene.watch) {
    for (const field of scene.watch.fields) {
      circle(x(field.pos),y(field.pos),field.radius*(400-2*inset)/scene.world.height);
      ctx.strokeStyle=field.team==='blue'?blue:red;ctx.lineWidth=2;ctx.stroke();
    }
    for (const mist of mistPockets) {
      circle(x(mist),y(mist),mistRadius*(400-2*inset)/scene.world.height);
      ctx.fillStyle='#9983f68a';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#ddccff';ctx.stroke();
    }
    const w=scene.watch,p=w.site.pos,px=x(p),py=y(p);
    const color=w.owner==='blue'?blue:w.owner==='red'?red:w.contested?'#ff9668':gold;
    const size=riverRadius*(400-2*inset)/scene.world.height;
    ctx.strokeStyle=color;ctx.lineWidth=3;circle(px,py,size);ctx.stroke();
    ctx.fillStyle='#081826';ctx.fill();
    ctx.fillStyle=color;ctx.font='bold 21px sans-serif';ctx.textAlign='center';
    ctx.fillText(w.active?'✦':w.owner?'◉':'◇',px,py+7);
    if(w.progress && !w.owner) {
      ctx.beginPath();ctx.arc(px,py,size+5,-Math.PI/2,-Math.PI/2+2*Math.PI*w.progress/100);
      ctx.strokeStyle=w.leading==='blue'?blue:red;ctx.stroke();
    }
    if(w.guestTarget) {
      const d=w.guestTarget;
      ctx.strokeStyle='#a8fd83';ctx.lineWidth=2;circle(x(d),y(d),10);ctx.stroke();
      ctx.beginPath();ctx.moveTo(x(d)-5,y(d));ctx.lineTo(x(d)+5,y(d));
      ctx.moveTo(x(d),y(d)-5);ctx.lineTo(x(d),y(d)+5);ctx.stroke();
    }
  }
  function marker(unit: Marker) {
    const px = x(unit.pos), py = y(unit.pos), color = unit.team === 'blue' ? blue : red;
    ctx.strokeStyle = '#041321'; ctx.lineWidth = 2;
    ctx.fillStyle = unit.player ? '#c2ff70' : color;
    if (unit.kind === 'hero' || unit.kind === 'minion') {
      const radius = unit.kind === 'minion' ? (large ? 3.6 : 4.5) : unit.player ? 10 : 8;
      circle(px,py,radius); ctx.fill(); ctx.stroke();
      if (large && unit.kind==='hero' && unit.hp<unit.maxHp) {
        ctx.fillStyle='#05101e'; ctx.fillRect(px-11,py-radius-9,22,5);
        ctx.fillStyle=unit.player?'#c2ff70':color;ctx.fillRect(px-10,py-radius-8,20*unit.hp/unit.maxHp,3);
      }
      if (unit.player || order?.allies.includes(unit.id)) {
        circle(px,py,radius+2); ctx.strokeStyle = unit.player ? '#fff' : gold; ctx.stroke();
      }
      return;
    }
    const size = unit.kind === 'base' ? 12 : 8;
    if (active?.id === unit.id || (large && (focus?.blue?.id === unit.id || focus?.red?.id === unit.id))) {
      circle(px,py,size+7); ctx.strokeStyle = active?.id === unit.id ? gold : color;
      ctx.lineWidth = 2.5; ctx.stroke(); ctx.strokeStyle = '#041321';
    }
    ctx.beginPath();
    ctx.moveTo(px,py-size); ctx.lineTo(px+size,py); ctx.lineTo(px,py+size); ctx.lineTo(px-size,py);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (unit.kind === 'base') {
      ctx.fillStyle = '#081c2d';
      ctx.fillRect(px-3,py-3,6,6);
    }
    if (large) {
      ctx.fillStyle = '#061323'; ctx.fillRect(px-15,py+size+3,30,6);
      ctx.fillStyle = color; ctx.fillRect(px-14,py+size+4,28 * unit.hp / unit.maxHp,4);
    }
  }
  // Keep heroes above waves and the local player above clustered allies.
  for (const kind of ['minion','base','tower','hero']) {
    for (const unit of scene.units) if (!unit.dead && !unit.player && unit.kind === kind) marker(unit);
  }
  if (!scene.player.dead) marker(scene.player);
  ctx.restore();
}

export function mountLaneMap(game: Game, mini: CanvasRenderingContext2D, close: () => void) {
  const shell = mini.canvas.closest('.game-shell')!;
  const dialog = document.createElement('dialog');
  dialog.className = 'lane-map';
  dialog.setAttribute('aria-labelledby','lane-heading');
  const icons = {
    blue: '<path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z"/><path d="M12 6v11"/>',
    red: '<path d="m5 13 7-7 7 7M5 20l7-7 7 7"/>',
  };
  const action = (team: Team, label: string) => `
    <button class="lane-action ${team}" data-order="${team === 'blue' ? 'defend' : 'push'}">
      <svg viewBox="0 0 24 24" aria-hidden="true">${icons[team]}</svg>
      <span class="lane-caption"><b>${label}</b><small></small></span><span class="lane-health"><i></i></span>
      <span class="lane-condition"></span>
    </button>`;
  dialog.innerHTML = `
    <div class="lane-layout">
      <div class="lane-chart">
        <canvas width="800" height="800" aria-label="Live lane map"></canvas>
        <div class="lane-legend"><span>◆ Tower</span><span>● Hero</span><span>• Minion</span></div>
      </div>
      <div class="lane-orders">
        <button class="lane-close" aria-label="Close lane commands">×</button>
        <header><small>5v5 &nbsp; / &nbsp; LIVE</small><h2 id="lane-heading">Lane command</h2></header>
        <div class="lane-picks">${lanes.map(l => `<button data-lane="${l}">${names[l]}</button>`).join('')}</div>
        <p>${game.watch?'Hold ✦ for 5s for team gold and sight. Violet mist hides heroes until they deal damage or enemies close in.':'Send two allies to a lane. Orders stay active until changed or released.'}</p>
        ${action('red','Push')}${action('blue','Defend')}
        <footer><span></span><button class="lane-release">Release</button></footer>
      </div>
    </div>`;
  shell.append(dialog);
  const chart = dialog.querySelector('canvas')!, ctx = chart.getContext('2d')!;
  const label = shell.querySelector<HTMLElement>('.lane-label')!;
  const detail = shell.querySelector<HTMLElement>('.lane-detail')!;
  let assigned: number[] = [];
  const release = dialog.querySelector<HTMLButtonElement>('.lane-release')!;
  const picks = [...dialog.querySelectorAll<HTMLButtonElement>('[data-lane]')];
  let selected: Lane = 'mid';
  const river=shell.querySelector<HTMLElement>('.river-banner');
  let latest: Scene | undefined;
  let terrain: HTMLCanvasElement | undefined;

  function paint(refreshMini = false) {
    const status = game.laneStatus(), order = status.order;
    if(river && latest?.watch) {
      const w=latest.watch;
      river.dataset.team=w.owner ?? w.leading ?? 'neutral';
      river.querySelector('b')!.textContent=(w.concealed?'Concealed':w.site.name) + (w.humans.length ? ' · '+(w.humans.length+1)+'/10' : '');
      river.querySelector('small')!.textContent=watchLabel(w);
      river.querySelector('i')!.style.width=(w.active?w.progress:0)+'%';
    }
    assigned = order?.allies ?? [];
    const current = order ? title(order) : 'Lane command';
    const alert = status.lanes.find(row => row.blue?.pressure);
    const text = !order && alert ? names[alert.lane] + ' under siege' : current;
    if (label.textContent !== text) label.textContent = text;
    const selectedFront = status.lanes.find(row => row.lane === order?.lane);
    const note = !order ? '' : alert ? names[alert.lane] + ' under siege'
      : order.intent === 'push' ? (selectedFront?.red?.pressure ? 'Wave in range' : 'Awaiting wave')
      : 'Guarding ' + (selectedFront?.blue?.name.toLowerCase() ?? 'base');
    if (detail.textContent !== note) detail.textContent = note;
    label.classList.toggle('threat', !!alert && !order);
    detail.classList.toggle('threat', !!alert);
    if (refreshMini && latest) drawLaneMap(mini, latest, status);
    if (!dialog.open || !latest) return;
    ctx.fillStyle = '#0d2232'; ctx.fillRect(0,0,800,800);
    if (terrain) ctx.drawImage(terrain,42,42,716,716);
    drawLaneMap(ctx,latest,status,selected);
    const row = status.lanes.find(r => r.lane === selected)!;
    for (const [i, button] of picks.entries()) {
      button.setAttribute('aria-pressed', String(button.dataset.lane === selected));
      button.classList.toggle('threat', !!status.lanes[i].blue?.pressure);
    }
    for (const team of ['blue','red'] as const) {
      const target = row[team], button = dialog.querySelector<HTMLButtonElement>('.lane-action.'+team)!;
      button.disabled = !target;
      if (!target) continue;
      const percent = Math.ceil(target.hp / target.maxHp * 100);
      button.querySelector('small')!.textContent = target.name + ' · ' + percent + '%';
      button.querySelector('i')!.style.width = percent + '%';
      button.querySelector('.lane-condition')!.textContent = team === 'blue'
        ? (target.pressure ? 'Enemy wave in range' : 'Hold this position')
        : (target.pressure ? 'Allied wave in range' : 'Wait for minion cover');
    }
    dialog.querySelector('footer span')!.textContent = order ? current : 'No active order';
    release.hidden = !order;
  }
  function choose(lane: Lane) { selected = lane; paint(); }
  function send(intent: LaneCall['intent'] | null) {
    if (game.issueLaneCall(intent && { lane: selected, intent })) { close(); paint(); }
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.querySelector('.lane-close')!.addEventListener('click',close);
  release.onclick = () => send(null);
  picks.forEach((button,i) => button.onclick = () => choose(lanes[i]));
  for (const intent of ['push','defend'] as const) {
    dialog.querySelector<HTMLButtonElement>('[data-order="'+intent+'"]')!.onclick = () => send(intent);
  }
  chart.onclick = event => {
    if (!latest) return;
    const rect = chart.getBoundingClientRect();
    const map = (n: number) => (n * 400 - 21) / 358;
    choose(closestLane({ x: map((event.clientX - rect.left)/rect.width) * latest.world.width,
      y: map((event.clientY - rect.top)/rect.height) * latest.world.height }));
  };
  return {
    terrain:()=>terrain,
    isAssigned(id: number) { return assigned.includes(id); },
    open() {
      selected = game.laneStatus().order?.lane ?? latest?.player.lane ?? 'mid';
      dialog.showModal(); paint();
      picks[lanes.indexOf(selected)].focus({ preventScroll: true });
    },
    close() { dialog.close(); },
    update(scene: Scene, image?: HTMLCanvasElement) {
      latest = scene; terrain = image; paint(true);
    },
  };
}
