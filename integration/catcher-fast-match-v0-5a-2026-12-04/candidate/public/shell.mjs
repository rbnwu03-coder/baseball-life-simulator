// Presentation-only layer manager. No transport, storage, RNG or Runtime imports.
export function createLayerManager({onOpen=()=>{}}={}){
 const dialogs=[...document.querySelectorAll('dialog[data-layer]')];let active=null,opener=null;
 const close=({restore=true}={})=>{
  if(!active)return;const current=active,back=opener;active=null;opener=null;current.close();delete document.body.dataset.layer;
  if(restore&&back?.isConnected&&!back.disabled)back.focus({preventScroll:true});
 };
 const open=(name,trigger)=>{
  const dialog=dialogs.find(d=>d.dataset.layer===name);if(!dialog)return;
  close({restore:false});opener=trigger||document.activeElement;active=dialog;dialog.showModal();dialog.querySelector('.layer-scroll')?.scrollTo(0,0);document.body.dataset.layer=name;
  dialog.querySelector('[autofocus],button,select,textarea,[tabindex="0"]')?.focus({preventScroll:true});onOpen(name);
 };
 for(const button of document.querySelectorAll('[data-open]'))button.addEventListener('click',()=>open(button.dataset.open,button));
 for(const dialog of dialogs){
  dialog.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>close()));
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('click',event=>{if(event.target===dialog){const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)close();}});
  dialog.addEventListener('keydown',event=>{
   if(event.key!=='Tab')return;
   const focusable=[...dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')].filter(node=>node.getClientRects().length);
   const first=focusable[0],last=focusable.at(-1);
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  });
 }
 const reduced=document.getElementById('reduced');
 const applyMotion=()=>document.body.classList.toggle('reduce-motion',reduced?.checked===true);
 reduced?.addEventListener('change',applyMotion);applyMotion();
 return Object.freeze({open,close,get active(){return active?.dataset.layer||null;}});
}
