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
  return { setStance(stance) {
    // From behind home plate RHB stands to the catcher's left. S remains unknown.
    actor('batter',stance === 'L' ? 210 : -220,500,.84,[885,607],stance !== 'L');
    document.body.dataset.stance = stance || 'unknown';
    document.querySelector('.batter-label').classList.toggle('left-handed', stance === 'L');
    $('actor-batter').setAttribute('opacity', ['R','L'].includes(stance) ? '1' : '.35');
  } };
}
