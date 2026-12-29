import {it,expect} from 'vitest';
import {example,capture,drain,stage,encode,decode,openPorts,factory,prepare,addNode} from './model';

it('runs both branches through the normal simulation and discards delivered Cores',()=>{
  const e=example();
  for(let i=0;i<660;i++)e.tick(100);
  expect(e.getState().globalPool?.['automata-core']).toBeGreaterThan(0);
  drain(e);
  expect(e.getState().globalPool).toEqual({});
});
it('copies only the real line, previews a collision, and exposes the unwired sockets',()=>{
  const e=example();
  const p=capture(e,'Assembly Δ');
  expect(p.parts.length).toBe(4);
  expect(p.wires.length).toBe(3);
  expect(decode(encode(p).replace('.', '.\n'))).toEqual(p);
  stage(e,p);
  expect(e.getTemplatePreview(0,1360,890)?.valid).toBe(false);
  const target=factory();stage(target,p);
  expect(target.placeFactoryTemplate(0,500,500)).toBe(true);
  expect(openPorts(target,target.getSector().nodes.map(n=>n.id))).toHaveLength(4);
  expect(target.getSector().nodes.every(n=>!n.progressMs&&!Object.keys(n.input).length)).toBe(true);
});
it('rejects broken codes, disallowed nodes, overlaps and invalid ports',()=>{
  const p=capture(example(),'Parts');
  expect(()=>decode(encode(p).slice(0,-2)+'xx')).toThrow();
  const bad=structuredClone(p);
  bad.parts[0][0]='devSource';
  expect(()=>decode(encode(bad))).toThrow();
  const clash=structuredClone(p);clash.parts.push(p.parts[0]);
  expect(()=>prepare(clash)).toThrow();
  p.wires[0][1]=9;
  expect(()=>prepare(p)).toThrow();
});
it('keeps multiple sinks isolated and supports individual selections',()=>{
  const e=example();
  expect(addNode(e,'storage',2680,1750).name).toBe('Test output');
  const refiner=e.getSector().nodes.find(n=>n.recipeId==='brick')!;
  const pick=capture(e,'Brick',[refiner.id]);
  expect(pick.parts).toHaveLength(1);
  expect(pick.wires).toEqual([]);
  expect(prepare(pick).nodes[0].recipeId).toBe('brick');
  expect(()=>capture(e,'Test only',e.getSector().nodes.filter(n=>n.kind==='devSource').map(n=>n.id))).toThrow();
});
