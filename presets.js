"use strict";

// A back layer is a recipe, not a second interactive subtree.
const backStyles={
 ghost:{scale:132,opacity:18,x:0,y:0,count:1},
 echoes:{scale:100,opacity:32,x:-9,y:7,count:3},
 extrusion:{scale:100,opacity:100,x:0,y:2,count:4,color:'#332465'},
 sticker:{scale:108,opacity:100,x:0,y:0,count:1,color:'#ffffff'},
 splitInk:{scale:100,opacity:85,x:4,y:0,count:2,color:'#43e8ff'}
};
const backLimits={scale:[50,200],opacity:[0,100],x:[-100,100],y:[-100,100],count:[1,6]};
function cleanBack(raw){
 if(!raw||typeof raw.kind!=='string'||!Object.hasOwn(backStyles,raw.kind))return null;
 const out={kind:raw.kind};
 for(const [k,[lo,hi]] of Object.entries(backLimits)){
  if(!Number.isInteger(raw[k])||raw[k]<lo||raw[k]>hi)return null;
  out[k]=raw[k];
 }
 if(raw.color!==undefined){
  if(typeof raw.color!=='string'||!/^#[0-9a-f]{6}$/i.test(raw.color))return null;
  out.color=raw.color;
 }
 return out;
}
function backCopies(o){
 const b=o.backFx,p=o.props;
 if(!b)return [];
 const copies=[];
 for(let i=b.count;i>=1;i--){
  const factor=1+(b.scale/100-1)*i/b.count;
  const alpha=b.opacity/100*(b.kind==='echoes'?(b.count-i+1)/b.count:1);
  const dx=b.x*(b.kind==='splitInk'?(i===2?-1:1):i),dy=b.y*i;
  const tint=b.kind==='splitInk'&&i===2?'#ff478b':b.color;
  const type=TEXT_TYPES.has(o.type)?'TextLabel':IMAGE_TYPES.has(o.type)?'ImageLabel':'Frame';
  const props=defaults(type);
  for(const key of Object.keys(props))if(Object.hasOwn(p,key))props[key]=clone(p[key]);
  const pos=[...p.Position];
  // Keep the centre fixed even for fractional UDim2 sizes and non-central anchors.
  for(let k=0;k<4;k++)pos[k]+=p.Size[k]*(.5-p.AnchorPoint[k>>1])*(1-factor);
  pos[1]+=dx;pos[3]+=dy;
  Object.assign(props,{Position:pos,Size:p.Size.map(v=>v*factor),Active:false,Selectable:false,Interactable:false,
   ZIndex:Math.max(0,p.ZIndex-1),BorderSizePixel:0});
  if(type==='TextLabel')props.TextSize=Math.max(1,Math.round(p.TextSize*factor));
  for(const key of ['BackgroundTransparency','TextTransparency','TextStrokeTransparency','ImageTransparency']){
   if(key in props)props[key]=1-(1-props[key])*alpha;
  }
  if(tint)for(const key of ['BackgroundColor3','TextColor3','ImageColor3'])if(key in props)props[key]=tint;
  const cm={};
  for(const key of ['UICorner','UIGradient','UIStroke','UIScale']){
   const part=modifier(o,key);
   if(!part||tint&&key==='UIGradient')continue;
   const m=cm[key]=clone(part.props);
   if(key==='UICorner')m.CornerRadius[1]*=factor;
   if(key==='UIStroke'){m.Transparency=1-(1-m.Transparency)*alpha;if(tint)m.Color=tint}
   if(key==='UIGradient')m.Transparency=m.Transparency.map(t=>1-(1-t)*alpha);
  }
  const copy={id:'@back'+i+'_'+o.id,type,name:o.name+' · '+b.kind+' '+i,parent:o.parent,props,extra:{},effects:[]};
  copies.push({copy,cm,factor,dx,dy});
 }
 return copies;
}
function drawBack(f,container){
 for(const {copy,cm,factor,dx,dy} of backCopies(f.o)){
  const w=f.w*factor,h=f.h*factor;
  drawGui({o:copy,cm,x:f.x+(f.w-w)/2+dx,y:f.y+(f.h-h)/2+dy,w,h,decorative:true},container);
 }
}
function exportWithBackLayers(){
 const nodes=[];
 for(const o of project.nodes){
  if(!o.backFx){nodes.push(o);continue}
  const automatic=childOf(o.parent).some(c=>['UIListLayout','UIGridLayout','UIPageLayout','UITableLayout'].includes(c.type));
  let source=o;
  // Give automatic layouts one slot, regardless of how many copies are behind it.
  if(automatic){
   const {Size,Position,AnchorPoint,LayoutOrder,ZIndex,Visible}=o.props;
   const wrap=make('Frame',o.name,o.parent,{Size,Position,AnchorPoint,LayoutOrder,ZIndex,Visible,BackgroundTransparency:1},'@slot_'+o.id);
   nodes.push(wrap);
   source={...o,parent:wrap.id,props:{...o.props,Position:[0,0,0,0],Size:[1,0,1,0],AnchorPoint:[0,0]}};
  }
  for(const {copy,cm} of backCopies(source)){
   nodes.push(copy);
   for(const [type,props] of Object.entries(cm))nodes.push(make(type,type,copy.id,props,'@modifier_'+type+'_'+copy.id));
  }
  nodes.push(source);
 }
 return nodes;
}
function backPanel(o){
 const b=o.backFx;
 if(!b)return '';
 const labels={scale:'backScale',opacity:'opacity',x:'backX',y:'shadowY',count:'backCount'};
 const fields=Object.entries(backLimits).filter(([k])=>!(k==='count'&&b.kind==='splitInk')).map(([k,[lo,hi]])=>
  `<label class="fx-field"><span>${tr(labels[k])}</span><input type="number" name="back-${k}" data-back="${k}" min="${lo}" max="${hi}" value="${b[k]}"></label>`).join('');
 return `<details class="fx-applied-card back-card" open><summary>${fxIcon(FX_BY_ID[b.kind])}${tr('fxName_'+b.kind)}</summary>
  <div class="fx-settings"><div class="fx-fields">${fields}${b.color?`<label class="fx-field"><span>${tr('color')}</span><input type="color" name="back-color" data-back="color" value="${b.color}"></label>`:''}</div>
  <button id="removeBack">${tr('removeBack')}</button></div></details>`;
}
function bindBack(o){
 if(!$('removeBack'))return;
 $('removeBack').onclick=()=>{change(()=>delete o.backFx);$('fxInspectorAdd').focus()};
 for(const input of $('inspector').querySelectorAll('[data-back]')){
  const k=input.dataset.back;
  input.onchange=()=>{
   if(!input.value||!input.validity.valid){input.value=o.backFx[k];return}
   change(()=>o.backFx[k]=k==='color'?input.value:+input.value,{inspect:false,tree:false});
  };
 }
}

// Shared files contain only a named subset of declarative appearance data.
const libraryKey='blox-canvas-presets-v1';
const styleKeys=['BackgroundColor3','BackgroundTransparency','BorderColor3','BorderSizePixel',
 'TextColor3','TextTransparency','TextStrokeColor3','TextStrokeTransparency','TextSize','Font',
 'ImageColor3','ImageTransparency'];
const styleClasses=['UICorner','UIStroke','UIGradient','UIShadow','UIBlur'];
function captureStyle(o){
 const props={},parts={};
 for(const k of styleKeys)if(Object.hasOwn(o.props,k))props[k]=o.props[k];
 for(const type of styleClasses){
  const node=modifier(o,type);
  if(node)parts[type]=clone(node.props);
 }
 return {props,parts};
}
function presetCheck(ok){
 if(!ok)throw Error(translateUi('badPreset'));
}
function checkKeys(value,keys){
 presetCheck(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>keys.includes(k)));
}
function validateStyleValue(d,v){
 if(Array.isArray(d.value)){
  presetCheck(Array.isArray(v)&&v.length===d.value.length);
  v.forEach((part,i)=>validateStyleValue({type:typeof d.value[i]==='number'?'number':'color'},part));
 }else if(d.type==='number')presetCheck(Number.isFinite(v)&&v>=(d.min??-10000)&&v<=(d.max??10000));
 else if(d.type==='color')presetCheck(typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v));
 else if(d.type==='enum')presetCheck(d.options.includes(v));
 else presetCheck(d.type==='boolean'&&typeof v==='boolean');
}
function readPreset(data){
 checkKeys(data,['format','name','style','back','effects']);
 presetCheck(data.format==='blox-preset-1'&&typeof data.name==='string'&&data.name.trim().length>0&&data.name.length<=60);
 const result={format:data.format,name:data.name.trim()};
 if(data.style){
  checkKeys(data.style,['props','parts']);
  checkKeys(data.style.props,styleKeys);
  checkKeys(data.style.parts,styleClasses);
  for(const [k,v] of Object.entries(data.style.props)){
   validateStyleValue(SCHEMA.TextLabel.props[k]||SCHEMA.ImageLabel.props[k],v);
  }
  for(const [type,props] of Object.entries(data.style.parts)){
   const defs=SCHEMA[type].props;
   checkKeys(props,Object.keys(defs));
   for(const [k,v] of Object.entries(props))validateStyleValue(defs[k],v);
  }
  result.style=clone(data.style);
 }
 if(data.back){
  checkKeys(data.back,['kind','color',...Object.keys(backLimits)]);
  result.back=cleanBack(data.back);
  presetCheck(result.back);
 }
 if(data.effects){
  presetCheck(Array.isArray(data.effects)&&data.effects.length>0&&data.effects.length<=20);
  for(const f of data.effects){
   checkKeys(f,['preset','duration','delay','easing','strength','color','enabled']);
   presetCheck(typeof f.preset==='string'&&Object.hasOwn(FX_BY_ID,f.preset)&&!FX_BY_ID[f.preset].static);
   presetCheck(typeof f.enabled==='boolean'&&FX_EASINGS.includes(f.easing)&&Number.isFinite(f.duration)&&Number.isFinite(f.delay));
   if(f.strength!==undefined)presetCheck(Number.isFinite(f.strength));
   if(f.color!==undefined)validateStyleValue({type:'color'},f.color);
  }
  result.effects=fxNormalize(data.effects);
  presetCheck(result.effects.length===data.effects.length);
 }
 presetCheck(result.style||result.back||result.effects);
 return result;
}
function loadPresets(){
 const items=JSON.parse(localStorage.getItem(libraryKey)||'[]');
 if(!Array.isArray(items))throw Error();
 return items.map(readPreset);
}
function storePreset(preset,index=-1){
 const items=loadPresets();
 if(index>=0)items.splice(index,1);
 else{
  const base=preset.name;
  for(let i=2;items.some(p=>p.name===preset.name);i++)preset.name=base.slice(0,52)+' ('+i+')';
  items.unshift(preset);
 }
 localStorage.setItem(libraryKey,JSON.stringify(items));
}
function focusBackPanel(){
 if(narrowEditor.matches)openProperties();
 const panel=$('inspector'),card=panel.querySelector('.back-card');
 if(card)panel.scrollTop+=card.getBoundingClientRect().top-panel.getBoundingClientRect().top-12;
}
function applyRecipe(o,preset){
 if(!o||!isGui(o.type))return;
 change(()=>{
  selected=o.id;
  if(preset.style){
   for(const [key,value] of Object.entries(preset.style.props)){
    if(Object.hasOwn(o.props,key))o.props[key]=value;
    if(key==='Font'&&o.extra)delete o.extra.FontFace;
   }
   for(const [type,props] of Object.entries(preset.style.parts))styleNode(o,type,clone(props));
  }
  if(preset.back)o.backFx=clone(preset.back);
  if(preset.effects)o.effects=fxNormalize([...(o.effects||[]),...preset.effects]);
  collapsed.delete(o.id);
 });
 closeModal();
 if(preset.back)focusBackPanel();
 toast(translateUi('fxAdded',{name:preset.name}));
}
function recipeInfo(preset){
 const labels=[];
 if(preset.style)labels.push(translateUi('appearance'),...Object.keys(preset.style.parts));
 if(preset.back)labels.push(translateUi('fxName_'+preset.back.kind));
 if(preset.effects)labels.push(...preset.effects.map(f=>fxName(FX_BY_ID[f.preset])));
 return labels.join(' · ');
}
function bindLibraryActions(target){
 const bar=document.createElement('div');
 bar.className='library-actions';
 bar.innerHTML=`<button id="saveRecipe">${tr('saveRecipe')}</button><button id="readRecipe">${tr('readRecipe')}</button>`;
 $('fxTabs').before(bar);
 const sync=()=>{$('saveRecipe').disabled=!$('fxTarget').value};
 $('fxTarget').addEventListener('change',sync);
 sync();
 $('saveRecipe').onclick=()=>createRecipe(get(target()));
 $('readRecipe').onclick=()=>importRecipe(target());
}
function showLibrary(targetId,query,renderGallery){
 const grid=$('fxGalleryGrid');
 let items;
 try{items=loadPresets()}catch{grid.textContent=translateUi('libraryError');return}
 grid.innerHTML=items.map((p,i)=>{
  const info=recipeInfo(p);
  if(query&&!(p.name+' '+info).toLowerCase().includes(query))return '';
  const color=p.style?.props.BackgroundColor3||p.effects?.find(e=>e.color)?.color||'#9477fa';
  const button=(cmd,key,disabled=false)=>`<button data-cmd="${cmd}" ${disabled?'disabled':''} aria-label="${tr(key)} · ${esc(p.name)}">${tr(key)}</button>`;
  return `<article class="recipe" data-index="${i}">
   <div class="recipe-sample" style="--swatch:${color}" aria-hidden="true"></div>
   <strong>${esc(p.name)}</strong><small>${esc(info)}</small>
   <div>${button('apply','apply',!targetId)}${button('share','shareRecipe')}${button('delete','removeRecipe')}</div></article>`;
 }).join('')||`<p class="library-empty">${tr(query?'fxNoResults':'libraryEmpty')}</p>`;
 grid.onclick=e=>{
  const button=e.target.closest('[data-cmd]');
  if(!button)return;
  const i=+button.closest('[data-index]').dataset.index,p=items[i];
  if(button.dataset.cmd==='apply')applyRecipe(get(targetId),p);
  if(button.dataset.cmd==='share')shareRecipe(p,targetId);
  if(button.dataset.cmd==='delete'&&confirm(translateUi('confirmRecipe',{name:p.name}))){
   try{
    const current=loadPresets().findIndex(item=>item.name===p.name);
    if(current>=0)storePreset(null,current);
    renderGallery();
    document.querySelector('[data-fx-tab=mine]').focus();
   }catch{toast(translateUi('libraryError'))}
  }
 };
}
function createRecipe(o){
 if(!o)return;
 const choices=[['style','appearance',true],['back','backLayers',!!o.backFx],['effects','animations',!!o.effects?.length]];
 modal(translateUi('saveRecipe'),translateUi('recipeHint'),
  `<form id="recipeForm">
   <label class="recipe-label">${tr('recipeName')}<input id="recipeName" required maxlength="60" placeholder="${tr('recipeExample')}"></label>
   ${choices.map(([id,key,available])=>`<label class="recipe-choice"><input id="pick-${id}" type="checkbox" ${available?'checked':'disabled'}>${tr(key)}</label>`).join('')}
   <div class="modal-footer"><button type="submit" class="primary">${tr('save')}</button></div></form>`);
 $('recipeForm').onsubmit=e=>{
  e.preventDefault();
  const input=$('recipeName');
  const data={format:'blox-preset-1',name:input.value.trim()};
  if($('pick-style').checked)data.style=captureStyle(o);
  if($('pick-back').checked)data.back=o.backFx;
  if($('pick-effects').checked)data.effects=o.effects;
  if(!data.name||Object.keys(data).length===2)return fieldError(input,translateUi('chooseParts'));
  try{storePreset(readPreset(data))}catch{return fieldError(input,translateUi('libraryError'))}
  fxGallery('mine',o.id);
  toast(translateUi('recipeSaved'));
 };
}
function shareRecipe(p,targetId){
 const json=JSON.stringify(p),canLink=/^https?:$/.test(location.protocol);
 const url=new URL(location.href);
 url.search='';
 url.hash='preset='+encodeURIComponent(json);
 const link=canLink&&url.href.length<8000;
 modal(translateUi('shareRecipe'),p.name,
  `<p class="info-box">${esc(recipeInfo(p))}</p><label class="recipe-label">${link?tr('recipeLink'):'JSON'}
   <textarea id="shareText" rows="4" readonly spellcheck="false"></textarea></label>
   <div class="modal-footer"><button id="backLibrary">${tr('mine')}</button>
   <button id="copyPreset">${tr('copy')}</button><button class="primary" id="downloadPreset">${tr('download')} JSON</button></div>`);
 $('shareText').value=link?url.href:json;
 $('backLibrary').onclick=()=>fxGallery('mine',targetId);
 $('copyPreset').onclick=async()=>{
  const area=$('shareText');area.select();
  try{await navigator.clipboard.writeText(area.value);toast(translateUi('copied'))}
  catch{toast(translateUi('copyFallback'))}
 };
 $('downloadPreset').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  a.download='blox-preset.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 };
}
function parseRecipe(raw){
 const text=raw.trim();
 presetCheck(text.length<=64000);
 if(!text.startsWith('{'))presetCheck(new URL(text).hash.startsWith('#preset='));
 const json=text.startsWith('{')?text:decodeURIComponent(new URL(text).hash.slice('#preset='.length));
 return readPreset(JSON.parse(json));
}
function importRecipe(targetId,initial=''){
 modal(translateUi('readRecipe'),translateUi('reviewRecipe'),
  `<label class="recipe-label">${tr('presetFile')}<input id="presetFile" type="file" accept=".json,application/json"></label>
   <label class="recipe-label">${tr('pasteRecipe')}<textarea id="recipeInput" maxlength="64000" spellcheck="false" rows="4"></textarea></label>
   <div id="recipeReview" class="info-box" role="status"></div>
   <div class="modal-footer"><button id="confirmRecipe" class="primary" disabled>${tr('save')}</button></div>`);
 const area=$('recipeInput'),review=$('recipeReview'),saveButton=$('confirmRecipe');
 let preset;
 function inspect(){
  preset=null;
  try{
   preset=parseRecipe(area.value);
   review.textContent=preset.name+' · '+recipeInfo(preset);
  }catch{review.textContent=area.value?translateUi('badPreset'):translateUi('pasteRecipe')}
  saveButton.disabled=!preset;
 }
 area.addEventListener('input',inspect);
 area.value=initial;inspect();
 $('presetFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
   presetCheck(file.size<=64000);
   area.value=await file.text();inspect();
  }catch{area.value='';inspect();review.textContent=translateUi('badPreset')}
 };
 saveButton.onclick=()=>{
  if(!preset)return;
  try{storePreset(preset)}catch{review.textContent=translateUi('libraryError');return}
  fxGallery('mine',targetId);toast(translateUi('recipeSaved'));
 };
}
function checkSharedPreset(){
 if(!location.hash.startsWith('#preset='))return;
 const link=location.href;
 window.history.replaceState(null,'',link.split('#')[0]);
 importRecipe(selectedGui()?.id,link);
}
