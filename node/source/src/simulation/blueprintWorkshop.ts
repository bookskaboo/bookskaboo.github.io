import type { GameState } from '../domain/types';
import { GameEngine } from './engine';
import { hasWorkshop, type Blueprint } from './blueprints';
import { getWorldFieldSize } from './worldGeneration';
import { applyCartUpgrades } from '../content/cartUpgrades';

// Mirror earned projects and upgrades, with no active research or payment in the lab.
function workshopResearch(game:GameState){
  const r=structuredClone({...game.research,expeditions:undefined});
  r.selected=undefined;r.queue=[];r.contributed={};r.projectContributions={};r.paused=true;
  return r;
}

export function createWorkshop(game:GameState, initial?:Blueprint) {
  if(!hasWorkshop(game))throw Error('Research Blueprint Workshop first.');
  const home=game.sectors['5,5'];
  const lab=new GameEngine({
    ...game,activeSectorId:home.id,isTraining:true,paused:false,playTimeMs:0,
    research:workshopResearch(game),sectors:{[home.id]:{...home,nodes:[],connections:[],controlGroups:[]}},
    produced:{},extracted:{},inFlightTransfers:[],globalPool:{},events:[],researchLog:[],factoryTemplates:[]
  },{autosave:false,workshop:true});
  if(initial){
    lab.holdBlueprint(initial);
    const field=getWorldFieldSize(lab.getState());
    if(!lab.pasteNodes({x:field.width/2,y:field.height/2}).length)throw Error('This layout needs more space. Try a smaller selection.');
  }
  return lab;
}

// Refresh after a background research completion, including after a test undo.
export function syncWorkshop(game:GameState,lab:GameEngine) {
  const target=lab.getState();
  target.research=workshopResearch(game);
  applyCartUpgrades(target);
}

export function workshopClocks(campaign:GameEngine,lab:GameEngine,pause:boolean) {
  const running=pause?[lab]:[campaign,lab];
  running.forEach(e=>e.startRealtimeClock());
  let signature='';
  let research=lab.getState().research;
  const step=()=>{
    if(!pause)campaign.tickRealtime();
    const game=campaign.getState();
    const next=JSON.stringify([game.research.completed,game.research.unlocked,game.research.repeatableCompletions]);
    if(next!==signature||lab.getState().research!==research){
      syncWorkshop(game,lab);
      signature=next;research=lab.getState().research;
    }
    lab.tickRealtime();
  };
  const timer=setInterval(step,100);
  return ()=>{clearInterval(timer);running.forEach(e=>e.stopRealtimeClock());campaign.getState()};
}
