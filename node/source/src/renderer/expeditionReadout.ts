import { Container, Graphics } from 'pixi.js';
import { ITEM_COLORS, ITEM_NAMES } from '../content/items';
import { getNodeSize, getPortAnchor } from '../domain/nodeGeometry';
import type { GameState, MachineNode } from '../domain/types';
import { expeditionCards } from './expeditionCenterView';
import { centerMaterialLabel, centerStatusLabel, drawCenterStatus, nodeProgressLabel } from './playfieldDrawing';

export function createExpeditionReadout(node: MachineNode) {
  const root = new Container();
  root.eventMode = 'none';
  const width = getNodeSize(node).w - 36;
  root.position.set(-width / 2, getPortAnchor(node, 'input', 0).y - 11);
  const plates = new Graphics();
  root.addChild(plates);
  // Two dispatches, each with one heading and up to three requirements.
  const lines = Array.from({length:8}, (_,i) => {
    const heading = i % 4 === 0;
    const name = heading ? centerStatusLabel() : centerMaterialLabel(0xf3f5f7);
    const count = heading ? centerStatusLabel() : nodeProgressLabel('');
    name.anchor.set(0,.5);
    count.anchor.set(1,.5);
    root.addChild(name,count);
    return {name,count};
  });
  return {root,plates,lines,width,signature:''};
}
export type ExpeditionReadout = ReturnType<typeof createExpeditionReadout>;

export function updateExpeditionReadout(view: ExpeditionReadout, node: MachineNode, game: GameState, scale: number) {
  const cards = expeditionCards(node,game);
  const signature = JSON.stringify([cards,scale]);
  if (view.signature === signature) return;
  view.signature = signature;
  const {width,lines,plates} = view;
  plates.clear();
  lines.forEach(({name,count}) => {name.visible = count.visible = false;});
  function line(i:number, y:number, title:string, value:string, color:number) {
    const {name,count} = lines[i];
    name.visible = count.visible = true;
    name.text = title;
    name.style.fill = color;
    count.text = value;
    name.position.set(9,y);
    count.position.set(width-9,y);
    count.scale.set(scale);
    name.scale.set(1);
    name.scale.set(Math.min(scale,(width-32-count.width)/Math.max(1,name.width)));
  }
  cards.forEach(({title,status,rows,hint},index) => {
    const top = index*120;
    const active = status !== 'Idle' && !!status;
    drawCenterStatus(plates, top, width, active);
    line(index*4,top+11,title,status,active ? 0xe6c571 : 0xbec8ce);
    const spacing = cards.length > 1 ? 27 : rows.length === 2 && !hint ? 74 : 54;
    rows.forEach(({item,have,need},j) => {
      const y = top+25+spacing*(j+.5);
      line(index*4+j+1,y,ITEM_NAMES[item],have+' / '+need,have===need?0x91e5c2:0xf3f5f7);
      if (cards.length===1) {
        plates.roundRect(9,y+16,width-18,6,3).fill(0x10181e);
        if (have) plates.roundRect(9,y+16,(width-18)*have/need,6,3).fill(ITEM_COLORS[item]);
      }
    });
    if (hint) line(3,top+55+spacing*rows.length,hint,'',0xbec8ce);
  });
}
