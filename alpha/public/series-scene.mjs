import {articulate} from './scene.mjs';

const $=id=>document.getElementById(id);
const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>t*t*(3-2*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const pose=(actor,x,y,k,ax,ay,mirror=false)=>actor.setAttribute('transform',
  'translate('+x+' '+y+') scale('+(mirror?-k:k)+' '+k+') translate('+(-ax)+' '+(-ay)+')');
const turn=(el,degrees,x,y)=>el?.setAttribute('transform','rotate('+degrees+' '+x+' '+y+')');
const point=(x,y)=>new DOMPoint(x,y);
export async function setupField(){
  await articulate();
  const field=$('field'), p=$('actor-pitcher'), b=$('actor-batter'), c=$('actor-catcher'), ball=$('ball');
  const arm=p.querySelector('.throw-arm'),leg=p.querySelector('.lead-leg'), arms=b.querySelector('.bat-arms'),
    barrel=b.querySelector('.barrel'),mitt=c.querySelector('.mitt'), sign=c.querySelector('.sign-hand');
  // The original catcher path contains both arms. Keep the signing arm and
  // articulate the receiving elbow and wrist with the mitt in local art space.
  const catchingArms=c.querySelector('path[d^="M406 443"]');
  const forearm=catchingArms?.cloneNode();
  if(forearm){catchingArms.setAttribute('d','M406 443L372 467 357 506 378 514 400 488 423 476Z');mitt.before(forearm);}
  function reach(x,y){
    if(!forearm)return;
    const ex=(512+x)/2-5,ey=(452+y)/2+19;
    forearm.setAttribute('d','M506 444Q'+ex+' '+(ey-9)+' '+(x-5)+' '+(y-9)+'L'+(x+3)+' '+(y+7)+'Q'+ex+' '+(ey+11)+' 498 472Z');
  }
  const inField=(el,x,y)=>point(x,y).matrixTransform(field.getScreenCTM().inverse().multiply(el.getScreenCTM()));
  const local=(el,pt)=>pt.matrixTransform(el.getScreenCTM().inverse().multiply(field.getScreenCTM()));
  let skip=false;
  function ready(bats='R'){
    pose(p,450,175,.50,602,334,true);
    pose(b,bats==='L'?569:331,332,.55,885,607,bats==='R');
    pose(c,382,382,.62,469,630);
    for(const g of [arm,leg,arms,barrel,mitt,sign,p.firstElementChild,c.firstElementChild])g?.removeAttribute('transform');
    if(armShape)armShape.setAttribute('d',restingArms);
    reach(575,497);turn(arm,128,617,229);ball.setAttribute('visibility','hidden');
  }
  const armShape=arms?.querySelector('path'),restingArms=armShape?.getAttribute('d');
  ready();
  function position(pt,r){ball.setAttribute('cx',pt.x);ball.setAttribute('cy',pt.y);ball.setAttribute('r',r);}
  function aimAt(zone,bats){
    const [height,side]=zone.split('-');
    const target=point(450+({inside:-1,middle:0,away:1}[side])*(bats==='L'?-25:25),249+({high:-29,middle:0,low:29}[height]));
    $('aim-box').setAttribute('x',target.x-11.5);$('aim-box').setAttribute('y',target.y-13.5);
    return target;
  }
  async function play(e,{reduced=false,quick=false,audio}={}){
    ready(e.bats);skip=false;
    const r=e.actual.region;
    const col={inner:-1,middle:0,outer:1}[r.horizontal],row={high:-1,middle:0,low:1}[r.vertical];
    const outside=['chasePitch','clearBall'].includes(r.pitchLocationClass);
    const impact=point(450+col*(outside?45:25),249+row*(outside?55:29)+(outside&&!row&&!col?56:0));
    const glove=point(impact.x+col*2,impact.y+9);
    const aim=aimAt(e.requested.zone,e.bats);
    const contact=['ballInPlay','foul','foulTip'].includes(e.pitchResult);
    turn(p.firstElementChild,-7,613,327);turn(arm,-30,617,229);
    const origin=arm?inField(arm,640,194):point(435,111);
    let sounded=false,called=false;
    function step(t){
      if(t>=.8&&!sounded){sounded=true;audio?.impact(contact?'bat':'mitt');}
      const lift=ease(clamp((t-.12)/.20)),stride=ease(clamp((t-.32)/.16)),release=ease(clamp((t-.48)/.08)),follow=ease(clamp((t-.56)/.22));
      const attack=ease(clamp((t-.63)/.17));
      turn(p.firstElementChild,5*lift-12*stride-6*follow,613,327);
      turn(sign,18*Math.sin(Math.PI*clamp(t/.18)),374,505);
      turn(leg,30*lift-54*stride,600,278);
      turn(arm,128-205*lift+112*stride-65*release-115*follow,617,229);
      const stretch=ease(clamp((t-.55)/.26));
      if(mitt){
        c.firstElementChild.setAttribute('transform','translate('+((glove.x-450)*.34*stretch)+' '+((glove.y-258)*.18*stretch)+')');
        const target=local(mitt.parentElement,point(lerp(aim.x,glove.x,stretch),lerp(aim.y,glove.y,stretch)));
        mitt.setAttribute('transform','translate('+(target.x-590)+' '+(target.y-499)+')');
        reach(target.x-14,target.y);
      }
      if(arms && e.action==='swing'){
        // Aim the bat in the hitter's own frame so mirroring also moves the hands.
        const swingTarget=contact?impact:point(impact.x,impact.y+24);
        const target=local(arms.parentElement,swingTarget), dx=target.x-815,dy=target.y-272;
        const angle=Math.atan2(dy,dx)*180/Math.PI+29;
        const length=Math.hypot(dx,dy), fraction=Math.min(1,193/length);
        const tx=(1-fraction)*dx*attack,ty=(1-fraction)*dy*attack;
        arms.setAttribute('transform','translate('+tx+' '+ty+') rotate('+(angle*attack+25*ease(clamp((t-.80)/.18)))+' 815 272)');
        barrel?.setAttribute('transform','translate(815 272) scale('+lerp(1,Math.min(1,length/203),attack)+') translate(-815 -272)');
        if(armShape){
          const left=local(arms,inField(arms.parentElement,834,340)),right=local(arms,inField(arms.parentElement,925,342));
          armShape.setAttribute('d','M'+left.x+' '+left.y+'Q790 328 809 285L825 281Q814 307 '+(left.x+16)+' '+(left.y+12)+'Z M'+right.x+' '+right.y+'Q890 321 856 285L873 280Q900 310 '+(right.x+9)+' '+(right.y+15)+'Z');
        }
      }else turn(arms,-7*Math.sin(Math.PI*clamp((t-.46)/.42)),820,310);
      $('beat').textContent=t<.12?'捕手給暗號':t<.32?'投手抬腿':t<.56?'跨步出手':t<.80?(e.action==='swing'?'打者啟動揮棒':'打者追視來球'):
        e.pitchResult==='ballInPlay'?'擊球進場':e.pitchResult==='foul'?'界外球':e.pitchResult==='foulTip'?'擦棒被捕':'球進手套';
      if(t<.56)return;
      ball.setAttribute('visibility','visible');
      const f=clamp((t-.56)/.24),s=f*(.52+.48*f);
      let x=lerp(origin.x,impact.x,s),y=lerp(origin.y,impact.y,s);
      if(e.actual.type==='slider')x-=8*Math.sin(Math.PI*f);
      if(t>.80){
        const tail=clamp((t-.80)/.18);
        if(contact && e.pitchResult!=='foulTip'){
          const dir={leftSide:-1,middle:0,rightSide:1}[e.defense?.direction]??(e.bats==='L'?1:-1);
          x=impact.x+dir*tail*(e.pitchResult==='foul'?240:145);
          y=impact.y-(e.defense?.ballType==='groundBall'?35:145)*tail+(e.defense?.ballType==='groundBall'?12:45)*tail*tail;
        }else {x=lerp(impact.x,glove.x,clamp(tail*3));y=lerp(impact.y,glove.y,clamp(tail*3));if(tail>.35)ball.setAttribute('visibility','hidden');}
      }
      position(point(x,y),2.4+3.2*s);
    }
    if(reduced || quick){step(.99);return;}
    const level=e.defense?3:e.beforeCount.strikes===2||e.beforeCount.balls===3?2:1;
    const motion=[0,1800,2150,3060][level],hold=[0,960,1100,1300][level];
    $('skip').hidden=false;const start=performance.now();
    await new Promise(resolve=>{function frame(now){const t=clamp((now-start)/motion);
      step(skip?1:t);if(t===1)$('beat').textContent=({ball:'壞球',calledStrike:'好球',swingingStrike:'揮空',foul:'界外',ballInPlay:'擊球進場'})[e.pitchResult]||$('beat').textContent;
      if(t===1&&!called){called=true;audio?.speak($('beat').textContent);}
      if(skip||now-start>=motion+hold)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
    $('skip').hidden=true;
  }
  return {ready,aimAt,play,skip(){skip=true;}};
}
