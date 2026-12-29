import { decodeBlueprint, encodeBlueprint, type Blueprint } from '../simulation/blueprints';
import type { GameState } from '../domain/types';

const KEY='node.blueprints.personal.v1';
export type Entry={name:string;code:string};
export function readLibrary():Entry[]{
  const data:unknown=JSON.parse(localStorage.getItem(KEY)??'[]');
  if(!Array.isArray(data)||!data.every(e=>e&&typeof e.name==='string'&&typeof e.code==='string'))
    throw Error('Cannot read the personal library.');
  return data;
}
export function savePersonal(t:Blueprint){
  const list=readLibrary();
  let name=t.name;
  for(let i=2;list.some(e=>e.name===name);i++){
    const suffix=' ('+i+')';
    name=t.name.slice(0,40-suffix.length)+suffix;
  }
  localStorage.setItem(KEY,JSON.stringify([{name,code:encodeBlueprint({...t,name})},...list]));
}
export function deletePersonal(entry:Entry){
  const list=readLibrary();
  localStorage.setItem(KEY,JSON.stringify(list.filter(e=>e.name!==entry.name||e.code!==entry.code)));
}
export function personalDesigns(game:GameState) {
  try{
    const items=readLibrary().map(entry=>{
      try{return {entry,design:decodeBlueprint(game,entry.code)}}
      catch(error){return {entry,reason:error instanceof Error?error.message:'Incompatible blueprint.'}}
    });
    return {items,error:''};
  }catch{return {items:[],error:'Personal library unavailable. You can still use this factory and share codes.'};}
}
