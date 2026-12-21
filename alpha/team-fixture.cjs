'use strict';

const TEAMS = Object.freeze({
  tides: Object.freeze({id:'tides',name:'海嶼潮汐',shortName:'潮汐',city:'海嶼',playerTeam:true}),
  hawks: Object.freeze({id:'hawks',name:'山城隼',shortName:'山城',city:'山城',playerTeam:false}),
  storm: Object.freeze({id:'storm',name:'雲港奔雷',shortName:'奔雷',city:'雲港',playerTeam:false}),
  crows: Object.freeze({id:'crows',name:'夜梟電光',shortName:'夜梟',city:'夜梟',playerTeam:false})
});

const PITCHERS = Object.freeze({
  pitcher: Object.freeze({id:'pitcher',name:'江越',teamId:'tides',role:'starter',throws:'R',types:Object.freeze(['fastball','slider']),profile:'candidate-japanese-f-starter'}),
  tides_young: Object.freeze({id:'tides_young',name:'佐藤 迅',teamId:'tides',role:'starter',throws:'L',types:Object.freeze(['fastball','slider']),profile:'candidate-lefty-starter'}),
  tides_reliever: Object.freeze({id:'tides_reliever',name:'白川 誠',teamId:'tides',role:'reliever',throws:'R',types:Object.freeze(['fastball','slider']),profile:'candidate-reliever'}),
  hawks_pitcher: Object.freeze({id:'hawks-pitcher',name:'何岳',teamId:'hawks',role:'starter',throws:'R',types:Object.freeze(['fastball','slider']),profile:'candidate-hawk-starter'}),
  storm_pitcher: Object.freeze({id:'storm-pitcher',name:'雷嶋 極',teamId:'storm',role:'starter',throws:'L',types:Object.freeze(['fastball','slider']),profile:'candidate-storm-starter'}),
  crows_pitcher: Object.freeze({id:'crows-pitcher',name:'烏森 響',teamId:'crows',role:'starter',throws:'R',types:Object.freeze(['fastball','slider']),profile:'candidate-crows-starter'})
});
const CATCHERS = Object.freeze({
  backup: Object.freeze({id:'backup-catcher',name:'葉 進',teamId:'tides',role:'backup',throws:'R',profile:'candidate-backup-catcher'})
});

function scheduleFixture() {
  return Object.freeze([
    Object.freeze({id:'series-1-hawks',number:1,name:'山城系列',opponentTeamId:'hawks',games:Object.freeze([
      Object.freeze({seriesId:'series-1-hawks',seriesGame:1,gameNo:1,opponentTeamId:'hawks',homeTeamId:'tides',awayTeamId:'hawks',startingPitcherId:'pitcher'}),
      Object.freeze({seriesId:'series-1-hawks',seriesGame:2,gameNo:2,opponentTeamId:'hawks',homeTeamId:'hawks',awayTeamId:'tides',startingPitcherId:'tides_young'})
    ])}),
    Object.freeze({id:'series-2-storm',number:2,name:'雲港系列',opponentTeamId:'storm',games:Object.freeze([
      Object.freeze({seriesId:'series-2-storm',seriesGame:1,gameNo:3,opponentTeamId:'storm',homeTeamId:'storm',awayTeamId:'tides',startingPitcherId:'tides_reliever'}),
      Object.freeze({seriesId:'series-2-storm',seriesGame:2,gameNo:4,opponentTeamId:'storm',homeTeamId:'tides',awayTeamId:'storm',startingPitcherId:'tides_young'})
    ])}),
    Object.freeze({id:'series-3-crows',number:3,name:'夜梟系列',opponentTeamId:'crows',games:Object.freeze([
      Object.freeze({seriesId:'series-3-crows',seriesGame:1,gameNo:5,opponentTeamId:'crows',homeTeamId:'tides',awayTeamId:'crows',startingPitcherId:'pitcher'}),
      Object.freeze({seriesId:'series-3-crows',seriesGame:2,gameNo:6,opponentTeamId:'crows',homeTeamId:'crows',awayTeamId:'tides',startingPitcherId:'tides_young'})
    ])}),
    Object.freeze({id:'series-4-continuation',number:4,name:'延續對戰：山城系列',opponentTeamId:'hawks',games:Object.freeze([
      Object.freeze({seriesId:'series-4-continuation',seriesGame:1,gameNo:7,opponentTeamId:'hawks',homeTeamId:'tides',awayTeamId:'hawks',startingPitcherId:'tides_reliever'})
    ])})
  ]);
}

module.exports = {TEAMS,PITCHERS,CATCHERS,scheduleFixture};
