import {useState} from 'react';
import type {GameEngine} from '../simulation/engine';
import {captureDesign,hasBlueprints,hasWorkshop,type Blueprint} from '../simulation/blueprints';
import {createWorkshop} from '../simulation/blueprintWorkshop';
import {BlueprintLibrary} from './BlueprintLibrary';

export function FactoryTemplates({engine,selectedIds,onStart,onPaste}:{
  engine:GameEngine;selectedIds:string[];onStart?(lab:GameEngine):void;onPaste():void
}){
  const [library,show]=useState<true|Blueprint>();
  const [message,say]=useState('');
  const game=engine.getState();
  if(!hasBlueprints(game))return null;
  const start=(plan?:Blueprint)=>onStart?.(createWorkshop(game,plan));
  const attempt=(fn:()=>void)=>{try{say('');fn()}catch(err){say((err as Error).message)}};
  const capture=()=>captureDesign(engine.getSector(),selectedIds,'Factory line');
  return <div className="bp-launch">
    <div className="bp-row">
      <button className="bp-main" data-tooltip="Blueprints" data-tooltip-detail="Place a saved layout or import a blueprint code." onClick={()=>show(true)}>Blueprints</button>
      <button disabled={!selectedIds.length} data-tooltip="Save selection" data-tooltip-detail={selectedIds.length?'Save the selected nodes and their internal cables.':'Select nodes on the field first.'} onClick={()=>attempt(()=>show(capture()))}>Save selection</button>
      {hasWorkshop(game)&&onStart&&<>
        <button data-tooltip="Blueprint Workshop" data-tooltip-detail="Build and test a layout with your unlocked machines." onClick={()=>attempt(()=>start())}>Blueprint Workshop</button>
        {!!selectedIds.length&&<button data-tooltip="Test selection" data-tooltip-detail="Open a copy of this selection in the Workshop." onClick={()=>attempt(()=>start(capture()))}>Test selection</button>}
      </>}
    </div>
    {message&&<p role="status">{message}</p>}
    {library&&<BlueprintLibrary campaign={engine} initial={library===true?undefined:library} onClose={()=>show(undefined)}
      onPlace={t=>{engine.holdBlueprint(t);onPaste()}} onWorkshop={onStart?start:undefined}/>}
  </div>
}
