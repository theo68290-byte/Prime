import {groups,recipes,themes} from './data.js';
import * as C from './core.js';
export const APP_VERSION='1.1.1';
export const mealSlots={breakfast:'Petit-déjeuner',morning:'Collation du matin',lunch:'Déjeuner',afternoon:'Collation de l’après-midi',dinner:'Dîner',evening:'Collation du soir',other:'Autre / non classé'};
export const recipeCategories={breakfast:'Petits-déjeuners',shake:'Shakers & gainers',lunch:'Déjeuners',dinner:'Dîners',snack:'Collations'};
export const slotForRecipe=r=>({breakfast:'breakfast',lunch:'lunch',dinner:'dinner',shake:'afternoon',snack:'afternoon'})[r?.category]||'other';
export const mealSlot=m=>Object.hasOwn(mealSlots,m.slot)?m.slot:'other';
export function mealsForDay(s,d){return Object.keys(mealSlots).map(slot=>({slot,items:s.meals.filter(m=>m.date===d&&mealSlot(m)===slot)}))}
export function recipeResults(s,filters={}){return recipes.map((x,i)=>({x,i})).filter(({x})=>
 (!filters.category||filters.category==='all'||x.category===filters.category)&&
 (!filters.favorites||(s.settings.recipeFavorites||[]).includes(x.name))&&
 (!filters.quick||x.minutes<=10)&&(!filters.protein||x.protein>=25)&&
 (!filters.budget||x.budget==='low')&&(!filters.calories||x.kcal>=500)&&
 (!filters.search||x.name.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'').includes(filters.search.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,''))))
 .sort((a,b)=>s.profile.goal==='loss'?a.x.kcal-b.x.kcal:s.profile.goal==='gain'?b.x.kcal-a.x.kcal:0)}
const targetGroups={UPPER:['chest','back','shoulders','biceps','triceps'],PUSH:['chest','shoulders','triceps'],PULL:['back','biceps','shoulders'],LOWER:['quads','hamstrings','glutes','calves','core'],LEGS:['quads','hamstrings','glutes','calves','core'],FULL:Object.keys(groups)};
export function prepCoverage(s,type,items,date,mode='recommended'){
 const targets=targetGroups[type]||targetGroups.FULL;
 const direct=Object.fromEntries(Object.keys(groups).map(k=>[k,0])),indirect={...direct};
 for(const it of items){const e=C.exBy(s,it.id);if(!e)continue;for(const m of e.muscles)direct[m]+=it.sets;for(const m of e.secondary)indirect[m]+=it.sets;}
 const previous=C.coverage(s,C.shift(date,-6),date);
 const planned=C.coverage(s,C.shift(date,-6),date,true);
 const status=targets.map(k=>({key:k,label:groups[k],direct:direct[k],indirect:indirect[k],state:direct[k]?'direct':indirect[k]?'secondary':'missing',previous:previous[k],planned:planned[k]}));
 let pool=C.library(s).filter(e=>C.available(s,e)&&!items.some(i=>i.id===e.id));
 let suggestions=[];for(const m of [...status.filter(x=>x.state==='missing'),...status.filter(x=>x.state==='secondary')]){
  if(suggestions.length>=4)break;
  if(suggestions.some(x=>x.muscles.includes(m.key)))continue;
  let options=pool.filter(e=>e.muscles.includes(m.key));
  options.sort((a,b)=>score(b)-score(a));
  function score(e){return e.muscles.reduce((v,k)=>v+(targets.includes(k)?direct[k]===0?indirect[k]===0?5:2:0:-2),0)+e.secondary.reduce((v,k)=>v+(targets.includes(k)&&direct[k]===0&&indirect[k]===0?1:0),0);}
  if(options[0]){let e=options[0];suggestions.push({id:e.id,name:e.name,for:m.key,muscles:e.muscles,sets:mode==='express'||C.diff(date,s.profile.start)<14?2:3});pool=pool.filter(x=>x.id!==e.id)}
 }
 return {status,direct,indirect,covered:status.filter(x=>x.state!=='missing').length,total:targets.length,suggestions,weeklyLow:status.filter(x=>x.planned>0&&x.previous<x.planned*.5).map(x=>x.label),express:mode==='express'};
}
const weeklyPalettes=[['#c2fa36','#a7e9fd','#eaff89'],['#72caff','#b5a4ff','#79efd7'],['#c794ff','#ff9bcf','#a6b8ff'],['#ffb16e','#ffd76f','#ff8a9e'],['#73e4c6','#a8f0aa','#76dfff'],['#ffcf69','#ffa48b','#ffe8a6']];
export function wrappedColors(type,date,index=0){if(type!=='weekly')return themes[Number(date.slice(5,7))]?.[1]||'#c2fa36';let w=Math.floor(Date.parse(date+'T12:00:00Z')/(7*86400000));let pal=weeklyPalettes[((w%weeklyPalettes.length)+weeklyPalettes.length)%weeklyPalettes.length];return pal[index%pal.length]}
export const trainingArtFiles=Array.from({length:14},(_,i)=>`assets/session-${String(i+1).padStart(2,'0')}.svg`);
export function trainingArt(type,date){let week=Math.floor(Date.parse(date+'T12:00:00Z')/(7*86400000));let variants={UPPER:['assets/training.webp',trainingArtFiles[0],trainingArtFiles[1]],PUSH:trainingArtFiles.slice(2,4),PULL:trainingArtFiles.slice(4,6),LOWER:trainingArtFiles.slice(6,8),LEGS:trainingArtFiles.slice(6,8),FULL:trainingArtFiles.slice(8,10),CARDIO:trainingArtFiles.slice(10,12),REST:trainingArtFiles.slice(12,14),OFF:trainingArtFiles.slice(12,14)}[type]||trainingArtFiles.slice(8,10);return variants[((week%variants.length)+variants.length)%variants.length]}
