import {PresentationDirector} from './director.mjs';
import {actualLocation, reaction, resultNames, typeNames} from './scene.mjs';

export function bindPitch(before, after) {
  if(before.alpha.sessionId!==after.alpha.sessionId || before.alpha.generation!==after.alpha.generation)return null;
  const events=after.events.events.filter(e=>e.sequence>before.events.throughSequence && e.paId===before.decision.paId);
  const event=events.find(e=>e.type==='pitchCountResolved' && e.pitchWindowId===before.decision.pitchWindowId);
  const pitch=after.observation.pitches.find(p=>p.eventId===event?.eventId && p.paId===before.decision.paId);
  if(!pitch)return null;
  const pa=events.some(e=>e.eventId===after.observation.paOutcome?.eventId)?after.observation.paOutcome:null;
  return {event,pitch,pa,events,batter:before.matchup.batter,before,after};
}

export function verdict({pitch,pa,events}){
  if(pa?.result==='strikeout')return pitch.pitchResult==='swingingStrike'?'揮空三振':pitch.pitchResult==='calledStrike'?'見逃三振':'三振';
  if(events.some(e=>e.type==='flyBallCatchResolution'))return '飛球接殺';
  if(pa?.defenseKind==='groundout')return '滾地出局';
  return resultNames[pa?.result]||resultNames[pitch.pitchResult]||'';
}

export function commentaryLine(frame) {
  const {pitch,pa}=frame;
  const action={take:'放過',swing:reaction(pitch)}[pitch.batterAction];
  const count=pitch.countAfter;
  return [actualLocation(pitch.actualPitch?.location).replace('分類','')+'的'+(typeNames[pitch.actualPitch?.pitchType]||'投球'),
    action, pa?null:resultNames[pitch.pitchResult],pa?verdict(frame):count && `${count.balls} 壞 ${count.strikes} 好`].filter(Boolean).join('，')+'。';
}

// Post-commit motion, reading and recovery use their own clock.
// The sign is sent in parallel with the RPC and never predicts its outcome.
const tempo=[
  null, // L0 is automatic observation, never a manual pitch.
  {motion:1,read:960,reset:165},
  {motion:1.18,read:1150,reset:180},
  {motion:1.75,read:1300,reset:210}
];
export class PitchDirector extends PresentationDirector {
  async pitch(frame,{beat,reveal,end,replay=false}) {
    this.cancel();const run=this.run;
    this.active=true;this.skipping=false;
    this.history.push({eventIds:frame.events.map(e=>e.eventId),replay});
    const {event,pitch,pa}=frame;
    const beats=[];
    const level=Math.max(1,frame.before.importance?.level||0,frame.after.importance?.level||0);
    const timing=tempo[level];
    beats.push([event.acceptedTacticalDecision?.accepted===true?'accept':'set',280]);
    beats.push(['lift',340],['stride',240],['accelerate',100],['release',100]);
    if(['take','swing'].includes(pitch.batterAction))beats.push([pitch.batterAction,170]);
    beats.push(['plate',pitch.countBefore?.strikes===2?250:200]);
    beats.push(['follow',200]);
    const defense=frame.events.find(e=>['defensivePlay','flyBallCatchResolution'].includes(e.type));
    if(defense)beats.push([defense.type==='defensivePlay'?'groundout':'flyout',320]);
    else if(pitch.pitchResult==='ballInPlay' && pa?.result==='single')beats.push(['single',230]);
    for(const [name,delay] of beats) {
      if(!this.skipping)beat(name);
      await this.wait(Math.round(delay*timing.motion),run);
      if(this.run!==run)return;
    }
    reveal();await this.wait(timing.read,run,true);
    if(this.run!==run)return;
    if(!this.skipping)beat('reset');await this.wait(timing.reset,run);if(this.run!==run)return;this.active=false;end();
  }
}

export function createAudio(voiceEnabled, soundEnabled, fast) {
  const playing=new Set();
  let context=null, speaker=null;
  const synth=globalThis.speechSynthesis;
  function voices(){
    const zh=(synth?.getVoices()||[]).filter(v=>/^zh[-_](TW|HK|MO|Hant)/i.test(v.lang));
    speaker=zh.find(v=>v.localService && /TW/i.test(v.lang))||zh.find(v=>v.localService)||zh[0]||null;
  }
  voices();synth?.addEventListener('voiceschanged',voices);
  return {
    cancel(){synth?.cancel();for(const osc of playing)osc.stop();playing.clear();},
    unlock(){
      if(!soundEnabled() || !globalThis.AudioContext)return;
      try{context ||= new AudioContext();void context.resume().catch(()=>{});}catch{}
    },
    impact(kind){
      if(!soundEnabled()||fast()||context?.state!=='running')return;
      const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime;
      const [start,end,duration,wave]={bat:[1240,230,.105,'triangle'],mitt:[280,49,.10,'sine'],miss:[620,190,.14,'triangle'],call:[392,523,.16,'sine']}[kind];
      osc.type=wave;osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
      gain.gain.setValueAtTime(kind==='miss'?.025:.12,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
      playing.add(osc);osc.connect(gain);gain.connect(context.destination);osc.start(t);osc.stop(t+duration);
      osc.onended=()=>{playing.delete(osc);osc.disconnect();gain.disconnect();};
    },
    speak(line){
      if(!voiceEnabled()||fast()||!speaker||!globalThis.SpeechSynthesisUtterance)return;
      const u=new SpeechSynthesisUtterance(line);u.lang=speaker.lang;u.voice=speaker;synth.cancel();synth.speak(u);
    }
  };
}
