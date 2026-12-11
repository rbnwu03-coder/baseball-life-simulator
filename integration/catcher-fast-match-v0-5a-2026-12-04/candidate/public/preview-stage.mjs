

// Presentation coordinates only. No Runtime, Tactical, RNG or command inputs.
// The future pitch-target 3×3 UI must be a sibling of .field-art; never project it here.
const stagePresentation = {
 width:1200, height:500, vanishingX:600, horizon:90,
 focalLength:560, cameraHeight:320, gridSpacing:160, depthSpacing:200, horizonGap:18,
 actors:{
  // sourceScale normalizes the existing silhouettes to world units per SVG pixel.
  pitcher:{x:0,depth:1150,sourceScale:.9*1150/560,anchor:[602,334],label:[-20,12]},
  batter:{x:165,depth:500,sourceScale:.84*500/560,anchor:[885,607],label:[72,-110]},
  catcher:{x:-100,depth:470,sourceScale:.87*470/560,anchor:[469,630],label:[-150,-15]}
 }
};
function renderStage(config){
 const {width,height,vanishingX,horizon,focalLength,cameraHeight,gridSpacing,depthSpacing,horizonGap,actors}=config;
 const project=(x,depth)=>[vanishingX+focalLength*x/depth,horizon+focalLength*cameraHeight/depth];
 const near=focalLength*cameraHeight/(height-horizon),far=focalLength*cameraHeight/horizonGap;
 const svgNS='http://www.w3.org/2000/svg',grid=document.getElementById('ground-grid');
 const line=(x1,y1,x2,y2)=>{const n=document.createElementNS(svgNS,'line');for(const [key,value] of Object.entries({x1,y1,x2,y2}))n.setAttribute(key,value);n.setAttribute('vector-effect','non-scaling-stroke');grid.append(n);};
 grid.replaceChildren();
 // Equal world-space intervals projected through a single camera. Distant rows converge.
 for(let x=-gridSpacing*16;x<=gridSpacing*16;x+=gridSpacing){const end=project(x,near);line(vanishingX,horizon,...end);}
 for(let depth=near;depth<=far;depth+=depthSpacing){const y=project(0,depth)[1];line(-width*5,y,width*6,y);}
 for(const id of ['ground-plane','grid-mask']){const n=document.getElementById(id);n.setAttribute('y',horizon);n.setAttribute('height',height-horizon);}
 for(const [role,actor] of Object.entries(actors)){
  const [x,y]=project(actor.x,actor.depth);
  document.getElementById('actor-'+role).setAttribute('transform',`translate(${x} ${y}) scale(${focalLength*actor.sourceScale/actor.depth}) translate(${-actor.anchor[0]} ${-actor.anchor[1]})`);
 }
 const art=document.querySelector('.field-art');
 const positionLabels=()=>{
  const scale=Math.min(art.clientWidth/width,art.clientHeight/height),left=(art.clientWidth-width*scale)/2,top=art.clientHeight-height*scale;
  for(const [role,actor] of Object.entries(actors)){
   const [x,y]=project(actor.x,actor.depth),tag=document.querySelector('.'+role+'-tag');
   tag.style.left=(left+(x+actor.label[0])*scale)+'px';tag.style.top=(top+(y+actor.label[1])*scale)+'px';
  }
 };
 new ResizeObserver(positionLabels).observe(art);positionLabels();
}
renderStage(stagePresentation);

