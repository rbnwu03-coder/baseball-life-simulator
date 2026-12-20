// Reuses Perspective Grid camera/actor scale. Only presentation coordinates;
// the flat zone controls are a sibling and never use this camera transform.
export const screenColumns = stance => stance === 'L' ? ['away','middle','inside'] : stance === 'R' ? ['inside','middle','away'] : null;
export const zoneRows = ['high','middle','low'];
export const zoneNames = { 'high-inside':'高內角','high-middle':'高中央','high-away':'高外角','middle-inside':'中內角','middle-middle':'正中央','middle-away':'中外角','low-inside':'低內角','low-middle':'低中央','low-away':'低外角' };
export const typeNames = {fastball:'速球',slider:'滑球',changeup:'變速球',curveball:'曲球'};
export const resultNames = {ball:'壞球',calledStrike:'見逃好球',swingingStrike:'揮棒落空',foul:'界外球',foulTip:'擦棒被捕',ballInPlay:'擊球進場',single:'一壘安打',double:'二壘安打',triple:'三壘安打',homeRun:'全壘打',walk:'四壞保送',strikeout:'三振',out:'出局',productiveOut:'推進出局',doublePlay:'雙殺'};
export function locationZone(location) {
  const legacy = {'middle-middle':'middle-middle','outer-middle':'middle-away','outer-low':'low-away'};
  if (legacy[location]) return legacy[location];
  const m = /^(inner|middle|outer)-(high|middle|low)-(core|strike|edge)$/.exec(location || '');
  return m ? `${m[2]}-${({inner:'inside',middle:'middle',outer:'away'})[m[1]]}` : null;
}
export function actualLocation(location) {
  const z = locationZone(location);
  return z ? `${zoneNames[z]}分類` : typeof location === 'string' && /below|outside|chase|ball/.test(location) ? '帶外分類（未標示精準落點）' : '位置分類尚未取得';
}
export function reaction(pitch) {
  if (pitch?.batterAction === 'take') return '放過';
  if (pitch?.batterAction !== 'swing') return '';
  if (pitch.pitchResult === 'swingingStrike') return '揮空';
  if (['foul','foulTip','ballInPlay'].includes(pitch.pitchResult)) return '碰棒';
  return '出棒';
}
export function pitchSummary(pitch, pa, verdict) {
  const requested = [typeNames[pitch.typeCalling?.requestedPitchType],zoneNames[pitch.targetCalling?.requested?.targetZone]].filter(Boolean).join('・');
  const actual = [typeNames[pitch.actualPitch?.pitchType],actualLocation(pitch.actualPitch?.location)].filter(Boolean).join('・');
  const call = verdict || [resultNames[pitch.pitchResult],resultNames[pa?.result]].filter(Boolean).join('，');
  const count=c=>Number.isInteger(c?.balls)&&Number.isInteger(c?.strikes)?`${c.balls} 壞 ${c.strikes} 好`:'';
  const speed=pitch.actualPitch?.velocity;
  const change=count(pitch.countBefore)&&count(pitch.countAfter)
    ? count(pitch.countBefore)+' → '+count(pitch.countAfter)+(pa?'（打席結束）':'') : '';
  return [`第 ${pitch.pitchNumber} 球`,`要求 ${requested || '未指定'}`,`實投 ${actual}`+(Number.isFinite(speed)?` · ${speed} mph`:''),
    reaction(pitch) && '打者 '+reaction(pitch),`判決 ${call || '尚無紀錄'}`,change].filter(Boolean).join('　');
}
// Art coordinates are the existing figures' joints, independent of pitch location.
export async function articulate() {
  const response = await fetch('/stage.svg');
  if (!response.ok) return;
  const art = new DOMParser().parseFromString(await response.text(),'image/svg+xml');
  for (const [role, joints] of Object.entries({
    pitcher:{'glove-arm':[5,6],'pitch-head':[8,9,10,11]},
    batter:{'bat-arms':[5,6,7,8]},
    catcher:{'mitt':[10,11],'sign-hand':[9]}
  })) {
    const figure = document.importNode(art.getElementById(role),true);
    figure.removeAttribute('id'); figure.setAttribute('fill','none');
    const parts = [...figure.children];
    if(role==='batter'){
      const barrel=document.createElementNS(figure.namespaceURI,'g');
      barrel.classList.add('barrel');
      parts[7].before(barrel);barrel.append(parts[7],parts[8]);
      parts[7]=barrel;joints['bat-arms']=[5,6,7];
    }
    if (role==='pitcher') {
      const arm=parts[5].cloneNode();
      arm.setAttribute('d','M617 225L630 203 640 208 628 243Z');
      parts[5].setAttribute('d','M581 228L562 210 570 199 595 224Z');
      const throwing=document.createElementNS(figure.namespaceURI,'g');
      throwing.classList.add('throw-arm');parts[7].before(throwing);throwing.append(arm,parts[7]);
      const knee=parts[1].cloneNode();
      knee.setAttribute('d','M589 270L583 295 579 319 589 327 598 298 603 284Z');
      parts[1].setAttribute('d','M603 277L609 325 624 327 619 269Z');
      const foot=parts[2].cloneNode();
      foot.setAttribute('d','M582 319L572 329 594 332 596 324');
      parts[2].setAttribute('d','M609 325L614 334 636 333 626 325');
      const leg=document.createElementNS(figure.namespaceURI,'g');leg.classList.add('lead-leg');
      parts[1].before(leg);leg.append(knee,foot);
    }
    for (const [name,indices] of Object.entries(joints)) {
      const g=document.createElementNS(figure.namespaceURI,'g');
      g.classList.add(name);parts[indices[0]].before(g);g.append(...indices.map(i=>parts[i]));
    }
    const use=document.getElementById('actor-'+role);
    const actor=document.createElementNS(figure.namespaceURI,'g');
    for(const key of ['id','transform','opacity'])if(use.hasAttribute(key))actor.setAttribute(key,use.getAttribute(key));
    actor.append(figure);use.replaceWith(actor);
  }
}
export function createScene() {
  const $ = id => document.getElementById(id), ns = 'http://www.w3.org/2000/svg';
  const width = 1200, height = 500, vanishingX = 600, horizon = 90, focalLength = 560, cameraHeight = 320;
  const project = (x, depth) => [vanishingX + focalLength * x / depth, horizon + focalLength * cameraHeight / depth];
  const near = focalLength * cameraHeight / (height - horizon), far = focalLength * cameraHeight / 18;
  $('ground-plane').setAttribute('x', -6000); $('ground-plane').setAttribute('width', 12000);
  const line = (...values) => { const e = document.createElementNS(ns, 'line'); ['x1','y1','x2','y2'].forEach((key,i) => e.setAttribute(key, values[i])); $('ground-grid').append(e); };
  for (let x = -2560; x <= 2560; x += 160) line(vanishingX, horizon, ...project(x, near));
  for (let depth = near; depth <= far; depth += 200) { const y = project(0, depth)[1]; line(-width * 5, y, width * 6, y); }
  const actor = (role, x, depth, scale, anchor, mirror = false) => {
    const [sx,sy] = project(x,depth);
    $('actor-'+role).setAttribute('transform', `translate(${sx} ${sy}) scale(${mirror ? -scale : scale} ${scale}) translate(${-anchor[0]} ${-anchor[1]})`);
  };
  actor('pitcher',0,1150,.9,[602,334]); actor('catcher',-100,470,.87,[469,630]);
  void articulate().catch(()=>{}); // Original silhouettes remain available while art loads.
  return { target(zone,stance,key="aim") {
    const col=screenColumns(stance)?.indexOf(zone?.split("-")[1]),row=zoneRows.indexOf(zone?.split("-")[0]);
    const style=$("actor-catcher").style;
    style.setProperty("--"+key+"-x",(col>=0?(col-1)*32:0)+"px");
    style.setProperty("--"+key+"-y",(row>=0?(row-1)*26:0)+"px");
  }, zone(pitch,stance) {
    const columns=screenColumns(stance), request=pitch.targetCalling?.requested?.targetZone, actual=locationZone(pitch.actualPitch?.location);
    this.target(request,stance);this.target(actual,stance,'receive');
    const grid=$('zone-cells');grid.replaceChildren();
    for(const [i,z] of (columns?zoneRows.flatMap(r=>columns.map(c=>r+'-'+c)):[]).entries()) {
      const cell=document.createElementNS(ns,'rect');
      cell.setAttribute('x',542+(i%3)*38);cell.setAttribute('y',288+Math.floor(i/3)*29);
      cell.setAttribute('width',38);cell.setAttribute('height',29);
      if(z===actual)cell.classList.add('actual');if(z===request)cell.classList.add('requested');
      grid.append(cell);
      if(z===actual){
        const mark=document.createElementNS(ns,'path');
        mark.setAttribute('d',`M${550+i%3*38} ${309+Math.floor(i/3)*29}l9-12m1 12 9-12`);
        mark.setAttribute('stroke','#152630');mark.setAttribute('stroke-width','3');grid.append(mark);
      }
    }
  },setStance(stance,throws) {
    actor('pitcher',0,1150,.9,[602,334],throws==='R');
    $('field').style.setProperty('--release-side',throws==='R'?'-25px':throws==='L'?'25px':'0px');
    // From behind home plate RHB stands to the catcher's left. S remains unknown.
    actor('batter',stance === 'L' ? 262 : -272,500,.84,[885,607],stance !== 'L');
    document.body.dataset.stance = stance || 'unknown';
    document.querySelector('.batter-label').classList.toggle('left-handed', stance === 'L');
    $('actor-batter').setAttribute('opacity', ['R','L'].includes(stance) ? '1' : '.35');
  } };
}
