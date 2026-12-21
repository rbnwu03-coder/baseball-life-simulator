'use strict';
const fs=require('node:fs');
const path=require('node:path');
const N=require('../../alpha/series-native.cjs');
const {fixtureLineups}=require('../../alpha/series-roster.cjs');
const {PITCHERS}=require('../../alpha/team-fixture.cjs');

const specs=[PITCHERS.pitcher,PITCHERS.tides_young,PITCHERS.tides_reliever];
const groups={};
for(const spec of specs){
  const tally={pitcherId:spec.id,name:spec.name,throws:spec.throws,handedness:{throws:spec.throws},
    PA:0,pitches:0,heldClass:0,hits:0,walks:0,strikeouts:0,inMiddleCell:0,outMiddleCell:0};
  for(let seed=1;seed<=120;seed++){
    const scheduleGame={homeTeamId:'tides',awayTeamId:'hawks',startingPitcherId:spec.id};
    const roster=fixtureLineups(seed,scheduleGame);
    const m=N.createMatch('cal-'+spec.id+'-'+seed,seed,roster,{homeTeamId:'tides',awayTeamId:'hawks',
      playerTeamId:'tides',scheduleContext:scheduleGame});
    while(m.paCount===0 && !m.completed){
      const row=N.pitch(m,{type:'slider',zone:'low-away',intent:'challenge'},'manual');
      tally.pitches++;
      tally.heldClass+=Number(row.actual.pitchClass===row.accepted.pitchClass);
      tally.inMiddleCell+=Number(row.actual.region.vertical==='middle' && row.actual.region.horizontal==='middle');
      tally.outMiddleCell+=Number(row.actual.region.vertical!=='middle' || row.actual.region.horizontal!=='middle');
    }
    const pa=m.simulationLog.find(e=>e.type==='plateAppearance');
    tally.PA++;
    if(pa){
      tally.hits+=Number(['single','double','triple','homeRun'].includes(pa.result));
      tally.walks+=Number(pa.result==='walk');
      tally.strikeouts+=Number(pa.result==='strikeout');
    }
  }
  groups[spec.id]={...tally,heldClassRate:tally.heldClass/tally.pitches,
    middleCellRate:tally.inMiddleCell/tally.pitches,
    outOfMiddleCellRate:tally.outMiddleCell/tally.pitches,pitchesPerPA:tally.pitches/tally.PA};
}
const report={fixture:'v1.1-1-canonical-roster-120',seedRange:'1-120',
  sameRoster:true,sameOpponent:true,sameCall:true,
  paired:false,condition:'same seed range and policy, not true pitch-paired',
  mode:'detailed challenge slider low-away',
  zoneDefinition:'coarse 3x3 requested/actual region; middle-middle only is middleCell, not a complete official strike-zone authority',
  officialOutOfZoneConsumer:false,groups};
const dir=path.join(__dirname,'../../docs/game-design/behind-home-plate/team-career-integration-v1-1');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'pitcher-calibration-v1-1-1.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
