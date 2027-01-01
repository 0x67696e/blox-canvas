"use strict";
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeColor=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#ffffff';
const n=(x,d=0)=>Number.isFinite(+x)?+x:d;
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const rgba=(c,t=0)=>{c=safeColor(c);return 'rgba('+parseInt(c.slice(1,3),16)+','+parseInt(c.slice(3,5),16)+','+parseInt(c.slice(5,7),16)+','+clamp(1-n(t),0,1)+')'};
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const make=(type,name,parent=null,props={},id=uid())=>({id,type,name,parent,props:{...defaults(type),...props},extra:{},effects:[]});
const storageKey='blox-canvas-v3';
let project,selected=null,undo=[],redo=[],collapsed=new Set(),grid=true,snap=true,zoomFactor=1,scale=1,preview=false,bg='world',drag=null,toastTimer,exportTab='luau';
const childOf=id=>project.nodes.filter(o=>o.parent===id);
const get=id=>project.nodes.find(o=>o.id===id);
const active=()=>get(selected);
const classIcon=t=>'<span aria-hidden="true" class="class-icon '+(SCHEMA[t]?.group==='layouts'?'layout':isModifier(t)?'modifier':isRoot(t)||!isGui(t)?'other':'')+'">'+icon(t==='ImageButton'?'ImageLabel':t)+'</span>';
const propPos=(x,y)=>[0,x,0,y],propSize=(x,y)=>[0,x,0,y];
const textP=(text,size=18,fg='#f4f5fb',extra={})=>({Text:text,TextSize:size,TextColor3:fg,BackgroundTransparency:1,...extra});
function template(which='adventure'){
 let p={version:1,name:which==='blank'?'Untitled UI':which==='shop'?'Item Shop':which==='hud'?'Player HUD':'Adventure UI',width:960,height:540,nodes:[]};
 const add=(t,name,parent,props)=>{let o=make(t,name,parent?.id||null,props);p.nodes.push(o);return o};
 const root=add('ScreenGui','MainUI',null,{});
 const frame=(name,par,pos,size,color,trans=0)=>add('Frame',name,par,{Position:pos,Size:size,BackgroundColor3:color,BackgroundTransparency:trans});
 const label=(name,par,pos,size,text,sz,fg,more={})=>add('TextLabel',name,par,{Position:pos,Size:size,...textP(text,sz,fg,more)});
 const corner=(par,r)=>add('UICorner','UICorner',par,{CornerRadius:[0,r]});
 const stroke=(par,c,th=1)=>add('UIStroke','UIStroke',par,{Color:c,Thickness:th});
 const btn=(name,par,pos,size,labelText,c='#8b7df1')=>{let o=add('TextButton',name,par,{Position:pos,Size:size,Text:labelText,TextSize:17,Font:'GothamBold',BackgroundColor3:c});corner(o,9);return o};
 if(which==='blank')return p;
 if(which==='hud'){
  let top=frame('HealthBar',root,[0,30,0,30],propSize(260,54),'#152538',.04);corner(top,10);
  label('HealthLabel',top,propPos(12,5),propSize(210,20),'PLAYER  •  LEVEL 12',13,'#cbdffd',{TextXAlignment:'Left',Font:'GothamBold'});
  let track=frame('Track',top,propPos(12,31),propSize(236,12),'#314354');corner(track,6);
  let fill=frame('Fill',track,propPos(0,0),[.8,0,1,0],'#6bd4a9');corner(fill,6);
  let box=frame('Hotbar',root,[.5,0,1,-28],propSize(350,64),'#152538',.1);box.props.AnchorPoint=[.5,1];corner(box,10);stroke(box,'#567185');
  for(let i=0;i<5;i++){let slot=frame('Slot'+(i+1),box,propPos(9+i*68,7),propSize(60,50),i===0?'#6b62c7':'#293a50');corner(slot,6);label('Key',slot,propPos(3,2),propSize(13,15),String(i+1),11,'#d2ddff');}
  return p;
 }
 if(which==='shop'){
  let shop=frame('ShopPanel',root,[.5,0,.5,0],propSize(570,365),'#132134',.02);shop.props.AnchorPoint=[.5,.5];corner(shop,17);stroke(shop,'#3d536e');
  label('Heading',shop,propPos(24,15),propSize(330,40),'ITEM SHOP',26,'#f4f7ff',{TextXAlignment:'Left',Font:'GothamBold'});
  label('Coins',shop,propPos(405,24),propSize(142,28),'◆  1,250',18,'#ffdc89');
  const colors=['#7f6fe2','#5599ae','#c28a4b'],names=['Explorer Pack','Crystal Compass','Golden Map'];
  for(let i=0;i<3;i++){let card=frame('Item'+(i+1),shop,propPos(24+i*177,72),propSize(163,260),'#20334b');corner(card,12);let art=frame('ItemIcon',card,propPos(15,13),propSize(133,104),colors[i],.2);corner(art,10);label('Art',art,propPos(0,0),[1,0,1,0],['◇','✧','▤'][i],54,'#ffffff');label('ItemName',card,propPos(7,134),propSize(149,46),names[i],15,'#e9efff',{Font:'GothamBold',TextWrapped:true});btn('Buy',card,propPos(13,207),propSize(137,36),['250','450','600'][i]+' COINS','#655eaf')}
  return p;
 }
 const accent='#bba7ff', surface='#17182f', lineColor='#565579', secondary='#30314f';
 const left={TextXAlignment:'Left',Font:'GothamBold'};
 const status=frame('PlayerStatus',root,[0,26,0,24],propSize(206,48),surface,.04);
 corner(status,10);stroke(status,lineColor);
 label('Level',status,propPos(12,5),propSize(182,19),'LEVEL 12  /  EXPLORER',11,'#ebeaff',left);
 const track=frame('ProgressTrack',status,propPos(12,32),propSize(182,4),secondary);
 frame('ProgressFill',track,propPos(0,0),[.65,0,1,0],accent);
 const coins=frame('Coins',root,[1,-26,0,24],propSize(118,36),surface,.04);
 coins.props.AnchorPoint=[1,0];corner(coins,12);stroke(coins,lineColor);
 label('Amount',coins,propPos(0,0),[1,0,1,0],'◆  1,250',14,'#ffda91',{Font:'GothamBold'});
 const menu=frame('MenuPanel',root,[.5,0,.5,20],propSize(388,282),surface,.06);
 menu.props.AnchorPoint=[.5,.5];corner(menu,18);stroke(menu,lineColor);
 label('Eyebrow',menu,propPos(25,23),propSize(338,20),'EXPEDITION 07',13,accent,left);
 label('Heading',menu,propPos(24,48),propSize(338,57),'ADVENTURE',42,'#ffffff',left);
 label('Subtitle',menu,propPos(25,106),propSize(338,27),'Discover a world beyond the horizon.',15,'#cecee5',{TextXAlignment:'Left'});
 frame('Divider',menu,propPos(25,150),propSize(338,1),lineColor);
 const menuButton=(name,x,y,w,text,color,foreground)=>{
  const button=add('TextButton',name,menu,{Position:propPos(x,y),Size:propSize(w,40),Text:text,TextSize:15,Font:'GothamBold',BackgroundColor3:color,TextColor3:foreground});
  corner(button,9);
 };
 menuButton('PlayButton',25,167,338,'START GAME  →',accent,'#21183c');
 menuButton('InventoryButton',25,218,164,'INVENTORY',secondary,'#f5f4ff');
 menuButton('SettingsButton',199,218,164,'SETTINGS',secondary,'#f5f4ff');
 return p;
}
function normalize(data){
 data=adaptImportedProject(data);
 if(!data||!Array.isArray(data.nodes)||data.nodes.length>1000)throw Error(translateUi('nativeInvalid'));
 let out={version:1,name:typeof data.name==='string'?data.name.slice(0,200):'Imported UI',width:clamp(n(data.width,960),160,3840),height:clamp(n(data.height,540),160,3840),nodes:[]};
 let ids=new Set();
 for(const o of data.nodes){if(!o||typeof o.id!=='string'||!/^[-\w]+$/.test(o.id)||ids.has(o.id)||typeof o.type!=='string'||!/^\w+$/.test(o.type))throw Error(translateUi('invalidNode'));ids.add(o.id);let p=defaults(o.type);
 for(const [k,d] of Object.entries(SCHEMA[o.type]?.props||{})){let v=o.props?.[k];if(v===undefined)continue;if(d.type==='enum'){if(d.options.includes(v))p[k]=v}else if(typeof d.value==='number')p[k]=n(v,d.value);else if(typeof d.value==='boolean')p[k]=!!v;else if(Array.isArray(d.value)){if(Array.isArray(v)&&v.length===d.value.length)p[k]=v.map((a,j)=>typeof d.value[j]==='number'?n(a,d.value[j]):safeColor(a))}else if(typeof v==='string')p[k]=v;}
 let extra={};for(const [k,d] of Object.entries(o.extra||{})){if(/^\w+$/.test(k)&&!['__proto__','constructor','prototype','Parent','Name','ClassName'].includes(k)&&d&&typeof d.type==='string'&&d.value!==undefined)extra[k]=d;}
 const backFx=isGui(o.type)&&cleanBack(o.backFx);
 out.nodes.push({...(backFx?{backFx}:{}),id:o.id,type:o.type,name:String(o.name??o.type).slice(0,250),parent:typeof o.parent==='string'?o.parent:null,props:p,extra,effects:isGui(o.type)?fxNormalize(o.effects):[]})}
 const map=new Map(out.nodes.map(o=>[o.id,o]));
 for(const o of out.nodes){if(o.parent&&!map.has(o.parent))o.parent=null;let seen=new Set([o.id]),p=o;while(p.parent){if(seen.has(p.parent))throw Error(translateUi('importCycle'));seen.add(p.parent);p=map.get(p.parent);if(!p)break}}
 return out;
}
try{project=normalize(JSON.parse(localStorage.getItem(storageKey)||'null'))}catch{project=template()}
selected=project.nodes.find(o=>o.name==='MenuPanel')?.id||project.nodes[0]?.id||null;
for(const o of project.nodes)if(o.parent&&o.id!==selected&&project.nodes.some(c=>c.parent===o.id))collapsed.add(o.id);
const snapshot=()=>JSON.stringify(project);
let saveFailed=false;
function renderSaveStatus(){
 $('saveLabel').textContent=translateUi(saveFailed?'saveError':'saved');
 $('saveStatus').classList.toggle('save-failed',saveFailed);
}
function save(){
 try{localStorage.setItem(storageKey,snapshot());saveFailed=false}catch{saveFailed=true}
 renderSaveStatus();
}
function checkpoint(){undo.push(snapshot());if(undo.length>80)undo.shift();redo=[];}
function change(fn,{inspect=true,tree=true}={}){checkpoint();fn();render({inspect,tree});save();}
function stepHistory(back){let a=back?undo:redo,b=back?redo:undo;if(!a.length)return;b.push(snapshot());project=JSON.parse(a.pop());if(!get(selected))selected=null;render();save()}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
function select(id){selected=id;for(let parent=get(active()?.parent);parent;parent=get(parent.parent))collapsed.delete(parent.id);renderTree();renderInspector();renderSelection();updateStatus()}
function typeName(t){return SCHEMA[t]?.name||t}
function renderTree(){
 const focused=document.activeElement;
 const row=focused.closest('.tree-row');
 const previousIndex=row && [...$('tree').children].indexOf(row);
 let out='';
 function walk(o,depth){let ch=childOf(o.id).filter(showLayer),expanded=!collapsed.has(o.id);
 out+='<div class="tree-row '+(o.id===selected?'selected':'')+'" data-id="'+esc(o.id)+'" draggable="true" style="padding-left:'+Math.min(7+depth*15,100)+'px" title="'+esc(o.type)+'"><button class="tree-toggle" aria-label="' + esc(translateUi('toggleLayer',{name:o.name})) + '" aria-expanded="'+expanded+'" data-toggle="'+esc(o.id)+'" '+(!ch.length?'style="visibility:hidden"':'')+'>'+ icon(expanded?'down':'right')+'</button><button class="layer-select" aria-pressed="'+(o.id===selected)+'" title="'+esc(o.name+' · '+o.type)+'">'+classIcon(o.type)+'<span class="tree-name">'+esc(o.name||o.type)+'</span>'+((o.effects||[]).some(f=>f.enabled)?'<span class="tree-fx" role="img" aria-label="' + esc(translateUi('hasAnimation')) + '" title="' + esc(translateUi('hasAnimation')) + '">✦</span>':'')+'<span class="tree-type">'+esc(o.type)+'</span></button></div>';
 if(expanded)ch.forEach(c=>walk(c,depth+1))
 }
 project.nodes.filter(o=>!o.parent&&showLayer(o)).forEach(o=>walk(o,0));$('tree').innerHTML=out||'<div class="inspector-empty">' + esc(translateUi('layersEmpty')) + '</div>';$('nodeCount').textContent=project.nodes.filter(showLayer).length;
 $('tree').querySelectorAll('.tree-row').forEach(el=>{
  const id=el.dataset.id;
  el.querySelector('.tree-toggle').onclick=()=>{
   collapsed.has(id)?collapsed.delete(id):collapsed.add(id);
   renderTree();
  };
  el.querySelector('.layer-select').onclick=()=>select(id);
  el.ondragstart=e=>{e.dataTransfer.setData('application/blox-node',el.dataset.id);e.dataTransfer.effectAllowed='move'};
  el.ondragover=e=>{e.preventDefault();el.classList.add('drag-over')};el.ondragleave=()=>el.classList.remove('drag-over');
  el.ondrop=e=>{e.preventDefault();el.classList.remove('drag-over');const id=e.dataTransfer.getData('application/blox-node');const t=e.dataTransfer.getData('application/blox-type');if(id)reparent(id,el.dataset.id);else if(t&&visual)insertShape(e.dataTransfer.getData('application/blox-shape'),null,null,el.dataset.id);else if(t)addNode(t,el.dataset.id)};
 });
 if(row){
  const rows=[...$('tree').querySelectorAll('.tree-row')];
  const target=rows.find(r=>r.dataset.id===row.dataset.id) || rows[Math.min(previousIndex,rows.length-1)];
  const toggle=target?.querySelector('.tree-toggle');
  const keepToggle=toggle && focused.matches('.tree-toggle') && toggle.style.visibility!=='hidden';
  (keepToggle ? toggle : target?.querySelector('.layer-select') || $('rootBtn')).focus();
 }
}
function renderComponents(){if(visual)return designComponents();let q=$('componentSearch').value.trim().toLowerCase(),h='';for(const g of CLASS_GROUPS){let types=Object.keys(SCHEMA).filter(t=>SCHEMA[t].group===g&&t.toLowerCase().includes(q));if(!types.length)continue;h+='<div class="component-heading">'+esc(translateUi(g))+'</div><div class="component-grid">'+types.map(t=>'<button class="component" translate="no" draggable="true" data-type="'+esc(t)+'" title="'+esc(t)+'">'+classIcon(t)+'<span>'+esc(t)+'</span></button>').join('')+'</div>'}
 if(!h)h='<div role="status" class="inspector-empty">'+esc(translateUi('noComponents'))+'</div>';
 h+='<div class="component-heading">' + esc(translateUi('other')) + '</div><button id="customType" class="component" style="width:100%">+ ' + esc(translateUi('customClass')) + '</button>';$('components').innerHTML=h;$('components').querySelectorAll('[data-type]').forEach(b=>{b.onclick=()=>addNode(b.dataset.type);b.ondragstart=e=>{e.dataTransfer.setData('application/blox-type',b.dataset.type);e.dataTransfer.effectAllowed='copy'}});$('customType').onclick=()=>customClass();
}
function bestParent(type,p){
 if(isRoot(type)||type==='StyleSheet')return null;
 if(type==='StyleRule'||type==='StyleDerive')return p&&['StyleSheet','StyleRule'].includes(p.type)?p.id:null;
 if(type==='StyleLink')return p?.id||null;
 if(isModifier(type)){while(p&&!isGui(p.type))p=get(p.parent);if(!p){p=project.nodes.find(o=>isGui(o.type));if(!p){toast(translateUi('addGuiFirst'));return undefined}}return p.id}
 while(p&&isModifier(p.type))p=get(p.parent);
 if(p&&(isRoot(p.type)||isGui(p.type)||p.type==='Folder'))return p.id;
 let r=project.nodes.find(o=>isRoot(o.type));return r?.id||null
}
function addNode(t,pid=selected, coords=null){let p=get(pid),parent=bestParent(t,p);if(parent===undefined)return;change(()=>{if(!parent&&isGui(t)){let root=make('ScreenGui','MainUI');project.nodes.push(root);parent=root.id}
 let name=t,k=2;while(project.nodes.some(o=>o.parent===parent&&o.name===name))name=t+k++;
 let obj=make(t,name,parent);if(t==='TextBox')obj.props.PlaceholderText=translateUi('textPlaceholder');if(coords&&isGui(t)){let parentEl=parent?document.querySelector('[data-gui="'+parent+'"]'):null;let pr=parentEl?.getBoundingClientRect()||$('stage').getBoundingClientRect();obj.props.Position=[0,Math.round((coords.x-pr.left)/scale),0,Math.round((coords.y-pr.top)/scale)]}
 project.nodes.push(obj);selected=obj.id;collapsed.delete(parent)});toast(translateUi('nodeAdded',{name:t}));
}
function reparent(id,pid){let o=get(id),p=get(pid);if(!o||id===pid||isRoot(o.type)&&pid)return;let cur=p;while(cur){if(cur.id===id){toast(translateUi('parentCycle'));return}cur=get(cur.parent)}if(isModifier(o.type)&&!isGui(p?.type)){toast(translateUi('parentGui'));return}if(isGui(o.type)&&p&&!(isGui(p.type)||isRoot(p.type)||p.type==='Folder')){toast(translateUi('parentInvalid'));return}change(()=>{o.parent=pid;collapsed.delete(pid);selected=id})}
function remove(){let o=active();if(!o)return;let ids=new Set();function visit(id){ids.add(id);childOf(id).forEach(c=>visit(c.id))}visit(o.id);change(()=>{project.nodes=project.nodes.filter(c=>!ids.has(c.id));selected=o.parent&&get(o.parent)?o.parent:null});toast(translateUi('nodeRemoved',{name:o.name}))}
function duplicate(){let o=active();if(!o)return;change(()=>{function copy(old,parent,top){let c=clone(old);c.id=uid();c.parent=parent;if(top){c.name+=' Copy';if(isGui(c.type)){c.props.Position[1]+=12;c.props.Position[3]+=12}}let ch=childOf(old.id);project.nodes.push(c);ch.forEach(k=>copy(k,c.id,false));return c}selected=copy(o,o.parent,true).id});toast(translateUi('nodeDuplicated'))}
function ordered(children,lay){return [...children].sort((a,b)=>lay?.props.SortOrder==='Name'?a.name.localeCompare(b.name):n(a.props.LayoutOrder)-n(b.props.LayoutOrder))}
const uv=(v,dim)=>n(v?.[0])*dim+n(v?.[1]),u2=(v,w,h)=>[n(v?.[0])*w+n(v?.[1]),n(v?.[2])*h+n(v?.[3])];
function childrenInfo(parent,w,h){
 let children=childOf(parent.id),gui=children.filter(o=>isGui(o.type)),mod=Object.fromEntries(children.filter(o=>isModifier(o.type)).map(o=>[o.type,o.props]));
 let pad=mod.UIPadding||{},l=uv(pad.PaddingLeft,w),r=uv(pad.PaddingRight,w),t=uv(pad.PaddingTop,h),b=uv(pad.PaddingBottom,h),aw=Math.max(0,w-l-r),ah=Math.max(0,h-t-b);
 let lay=children.find(o=>['UIListLayout','UIGridLayout','UIPageLayout','UITableLayout'].includes(o.type)),lp=lay?.props||{},frames=[];
 for(const o of ordered(gui,lay)){
  let p=o.props,cm=Object.fromEntries(childOf(o.id).map(c=>[c.type,c.props])),[bw,bh]=u2(p.Size,aw,ah);
  if(p.SizeConstraint==='RelativeXX')[bw,bh]=u2(p.Size,aw,aw);if(p.SizeConstraint==='RelativeYY')[bw,bh]=u2(p.Size,ah,ah);
  if(TEXT_TYPES.has(o.type)&&p.AutomaticSize!=='None'){let lines=String(p.Text||p.PlaceholderText||'').split('\n'),need=Math.max(...lines.map(s=>s.length))*n(p.TextSize,20)*.6+8;if(p.AutomaticSize.includes('X'))bw=Math.max(bw,need);if(p.AutomaticSize.includes('Y'))bh=Math.max(bh,lines.length*n(p.TextSize,20)*1.3+8)}
  const sc=n(cm.UIScale?.Scale,1);bw*=sc;bh*=sc;const sz=cm.UISizeConstraint;if(sz){bw=clamp(bw,n(sz.MinSize[0]),n(sz.MaxSize[0],10000));bh=clamp(bh,n(sz.MinSize[1]),n(sz.MaxSize[1],10000))}
  const ar=cm.UIAspectRatioConstraint;if(ar){const ratio=Math.max(.01,n(ar.AspectRatio,1));if(ar.DominantAxis==='Height')bw=bh*ratio;else bh=bw/ratio}
  let [x,y]=u2(p.Position,aw,ah);x+=l-n(p.AnchorPoint?.[0])*bw;y+=t-n(p.AnchorPoint?.[1])*bh;
  frames.push({o,cm,x,y,aw,ah,l,t,layout:lay?.type,w:Math.max(0,bw),h:Math.max(0,bh)})
 }
 if(lay?.type==='UIListLayout'){
  const horiz=lp.FillDirection==='Horizontal',space=uv(lp.Padding,horiz?aw:ah);
  let lines=[[]],used=0;for(const f of frames){let size=horiz?f.w:f.h;if(lp.Wraps&&lines.at(-1).length&&used+space+size>(horiz?aw:ah)){lines.push([]);used=0}lines.at(-1).push(f);used+=size+space}
  let cross=0;for(const line of lines){const total=line.reduce((s,f)=>s+(horiz?f.w:f.h),0)+space*Math.max(0,line.length-1),available=horiz?aw:ah,flex=lp[horiz?'HorizontalFlex':'VerticalFlex'];let cursor=(horiz?lp.HorizontalAlignment:lp.VerticalAlignment)==='Center'?(available-total)/2:(horiz?lp.HorizontalAlignment:lp.VerticalAlignment)===(horiz?'Right':'Bottom')?available-total:0;let gap=space;
  if(flex==='SpaceBetween'&&line.length>1)gap+=Math.max(0,available-total)/(line.length-1);if(flex==='SpaceAround'&&line.length){let extra=Math.max(0,available-total)/line.length;gap+=extra;cursor=extra/2}if(flex==='SpaceEvenly'){let extra=Math.max(0,available-total)/(line.length+1);gap+=extra;cursor=extra}
  let crossMax=lp.Wraps?Math.max(...line.map(f=>horiz?f.h:f.w),0):(horiz?ah:aw);
  for(const f of line){let flexItem=f.cm.UIFlexItem?.FlexMode;if((flex==='Fill'||flexItem==='Grow'||flexItem==='Fill')&&line.length){if(horiz)f.w+=Math.max(0,available-total)/line.length;else f.h+=Math.max(0,available-total)/line.length}let crossAlign=horiz?lp.VerticalAlignment:lp.HorizontalAlignment,offset=crossAlign==='Center'?(crossMax-(horiz?f.h:f.w))/2:crossAlign===(horiz?'Bottom':'Right')?crossMax-(horiz?f.h:f.w):0;if(horiz){f.x=l+cursor;f.y=t+cross+offset;cursor+=f.w+gap}else{f.y=t+cursor;f.x=l+cross+offset;cursor+=f.h+gap}}cross+=crossMax+space}
 }else if(lay&&['UIGridLayout','UITableLayout'].includes(lay.type)){
  let [cw,ch]=lay.type==='UIGridLayout'?u2(lp.CellSize,aw,ah):[Math.max(...frames.map(f=>f.w),80),Math.max(...frames.map(f=>f.h),40)];let [gx,gy]=u2(lp.CellPadding||lp.Padding,aw,ah);const horiz=lp.FillDirection!=='Vertical',max=Math.max(1,n(lp.FillDirectionMaxCells)||Math.floor((horiz?aw+gx:ah+gy)/Math.max(1,horiz?cw+gx:ch+gy)));frames.forEach((f,i)=>{let col=horiz?i%max:Math.floor(i/max),row=horiz?Math.floor(i/max):i%max;f.x=l+col*(cw+gx);f.y=t+row*(ch+gy);if(lp.StartCorner?.includes('Right'))f.x=l+aw-cw-col*(cw+gx);if(lp.StartCorner?.includes('Bottom'))f.y=t+ah-ch-row*(ch+gy);f.w=cw;f.h=ch})
 }else if(lay?.type==='UIPageLayout'){frames.forEach((f,i)=>{f.x=l;f.y=t;f.hidden=i>0})}
 return frames;
}
function validImg(s){return /^https?:\/\//i.test(s)||/^data:image\/(png|jpeg|gif|webp);base64,/i.test(s)}
function drawGui(f,container){
 if(!f.decorative)framesById.set(f.o.id,f);
 const {o,cm,w,h,x,y}=f,p=o.props;if(f.hidden||p.Visible===false)return;
 if(o.backFx)drawBack(f,container);
 const el=document.createElement('div');el.className='gui'+(['TextButton','ImageButton'].includes(o.type)?' gui-button':'');el.dataset.gui=o.id;el.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;z-index:'+n(p.ZIndex,1)+';transform:rotate('+n(p.Rotation)+'deg);background:'+rgba(p.BackgroundColor3,p.BackgroundTransparency)+';border:'+Math.max(0,n(p.BorderSizePixel))+'px solid '+safeColor(p.BorderColor3)+';';
 if(p.ClipsDescendants||o.type==='CanvasGroup'||o.type==='ScrollingFrame')el.style.overflow='hidden';
 if(cm.UICorner)el.style.borderRadius=Math.max(0,uv(cm.UICorner.CornerRadius,Math.min(w,h)))+'px';
 if(cm.UIStroke&&cm.UIStroke.Enabled!==false){let s=cm.UIStroke;el.style.boxShadow='0 0 0 '+Math.max(0,n(s.Thickness,1))+'px '+rgba(s.Color,s.Transparency)}
 if(cm.UIBlur&&cm.UIBlur.Enabled!==false){const b=cm.UIBlur;el.style.backdropFilter='blur('+({Light:4,Medium:10,Heavy:20}[b.Strength]||10)+'px)';}
 if(cm.UIShadow&&cm.UIShadow.Enabled!==false&&cm.UIShadow.Mode==='Shape'){const sh=cm.UIShadow,[sx,sy]=u2(sh.Offset,w,h),[spx,spy]=u2(sh.Spread,w,h);let bs=(sh.Inset?'inset ':'')+sx+'px '+sy+'px '+Math.max(0,uv(sh.BlurRadius,Math.min(w,h)))+'px '+((spx+spy)/2)+'px '+rgba(sh.Color,sh.Transparency);el.style.boxShadow=el.style.boxShadow?el.style.boxShadow+', '+bs:bs;}
 if(cm.UIGradient&&cm.UIGradient.Enabled!==false){let g=cm.UIGradient,colors=g.Color||['#ffffff','#ffffff'],tr=g.Transparency||[0,0];const mult=(c,b)=>{c=safeColor(c);b=safeColor(b);return '#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*parseInt(b.slice(i,i+2),16)/255).toString(16).padStart(2,'0')).join('')};el.style.background='linear-gradient('+(90+n(g.Rotation))+'deg,'+rgba(mult(colors[0],p.BackgroundColor3),Math.max(n(p.BackgroundTransparency),n(tr[0])))+','+rgba(mult(colors[1],p.BackgroundColor3),Math.max(n(p.BackgroundTransparency),n(tr[1])))+')'}
 if(o.type==='CanvasGroup')el.style.opacity=String(clamp(1-n(p.GroupTransparency),0,1));
 let inner=document.createElement('div');inner.className='gui-inner';inner.style.borderRadius='inherit';
 if(TEXT_TYPES.has(o.type)){
  const txt=p.Text||'',size=p.TextScaled?clamp(Math.min(h*.8,w/Math.max(1,txt.length)*1.65),n(cm.UITextSizeConstraint?.MinTextSize,6),n(cm.UITextSizeConstraint?.MaxTextSize,100)):n(p.TextSize,20);
  inner.style.cssText+=';font-family:'+(/Code/.test(p.Font)?'monospace':/Antique|Fantasy/.test(p.Font)?'serif':'Arial, sans-serif')+';font-weight:'+(/Bold|Black/.test(p.Font)?700:400)+';font-size:'+size+'px;color:'+rgba(p.TextColor3,p.TextTransparency)+';justify-content:'+({Left:'flex-start',Center:'center',Right:'flex-end'}[p.TextXAlignment]||'center')+';align-items:'+({Top:'flex-start',Center:'center',Bottom:'flex-end'}[p.TextYAlignment]||'center')+';text-align:'+String(p.TextXAlignment||'Center').toLowerCase()+';white-space:'+(p.TextWrapped?'pre-wrap':'pre')+';line-height:'+n(p.LineHeight,1.2)+';';
 if(cm.UIShadow?.Enabled&&cm.UIShadow.Mode==='Text'){const sh=cm.UIShadow,[sx,sy]=u2(sh.Offset,w,h);inner.style.textShadow=sx+'px '+sy+'px '+Math.max(0,uv(sh.BlurRadius,Math.min(w,h)))+'px '+rgba(sh.Color,sh.Transparency)}
 if(n(p.TextStrokeTransparency,1)<1)inner.style.webkitTextStroke='0.7px '+rgba(p.TextStrokeColor3,p.TextStrokeTransparency);
 if(o.type==='TextBox'&&preview){let inp=document.createElement(p.MultiLine?'textarea':'input');inp.className='gui-input';inp.setAttribute('aria-label',o.name||o.type);inp.autocomplete='off';inp.name=o.id;inp.value=txt;inp.placeholder=p.PlaceholderText||'';inp.readOnly=!p.TextEditable;inner.append(inp)}else{inner.textContent=txt||p.PlaceholderText||'';if(!txt&&p.PlaceholderText)inner.style.color=safeColor(p.PlaceholderColor3)}
 }else if(IMAGE_TYPES.has(o.type)){
  if(validImg(p.Image)){let img=document.createElement('img');img.src=p.Image;img.alt='';img.referrerPolicy='no-referrer';img.style.cssText='width:100%;height:100%;object-fit:'+({Fit:'contain',Crop:'cover',Stretch:'fill',Slice:'fill',Tile:'contain'}[p.ScaleType]||'contain')+';opacity:'+clamp(1-n(p.ImageTransparency),0,1);img.onerror=()=>{img.remove();inner.classList.add('gui-placeholder');inner.textContent=translateUi('failedImage')};inner.append(img)}else{inner.classList.add('gui-placeholder');inner.innerHTML='<span class="image-icon">▧</span><span>'+esc(p.Image?translateUi('robloxAsset'):translateUi('image'))+'</span>'}
 }else if(['ViewportFrame','VideoFrame','InputActionLabel'].includes(o.type)){inner.classList.add('gui-placeholder');inner.innerHTML='<span class="image-icon">'+esc(SCHEMA[o.type].icon)+'</span><span>'+esc(o.type)+'</span>'}
 el.append(inner);
 if(f.decorative){
  el.removeAttribute('data-gui');
  el.classList.add('back-copy');
  el.inert=true;
  el.setAttribute('aria-hidden','true');
  container.append(el);
  return;
 }
 let child=document.createElement('div');child.className='gui-child';
 if(o.type==='ScrollingFrame'){let [cw,ch]=u2(p.CanvasSize,w,h);child.style.width=Math.max(w,cw)+'px';child.style.height=Math.max(h,ch)+'px';el.style.overflow=p.ScrollingEnabled?'auto':'hidden';el.style.scrollbarColor=safeColor(p.ScrollBarImageColor3)+' transparent';el.append(child);childrenInfo(o,Math.max(w,cw),Math.max(h,ch)).forEach(f=>drawGui(f,child));el.scrollLeft=n(p.CanvasPosition?.[0]);el.scrollTop=n(p.CanvasPosition?.[1])}else{el.append(child);childrenInfo(o,w,h).forEach(f=>drawGui(f,child))}
 for(const path of childOf(o.id).filter(c=>c.type==='Path2D'&&c.props.Visible)){let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+Math.max(1,w)+' '+Math.max(1,h));svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';const line=document.createElementNS(svg.namespaceURI,'path');let pts=['Point1','Point2','Point3'].map(k=>u2(path.props[k],w,h));line.setAttribute('d','M'+pts[0].join(' ')+' L'+pts[1].join(' ')+' L'+pts[2].join(' ')+(path.props.Closed?' Z':''));line.setAttribute('stroke',safeColor(path.props.Color3));line.setAttribute('stroke-width',n(path.props.Thickness,4));line.setAttribute('fill','none');svg.append(line);el.append(svg)}
 if(!preview&&visual&&TEXT_TYPES.has(o.type))el.ondblclick=e=>{e.stopPropagation();editCanvasText(o)};
 if(!preview){el.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.stopPropagation();startDrag(e,o,'move')})}
 else if(cm.UIDragDetector?.Enabled){el.style.cursor='grab';el.addEventListener('pointerdown',e=>{if(e.target.closest('input,textarea'))return;e.stopPropagation();startDrag(e,o,'preview')})}
 container.append(el);
}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
reduceMotion.addEventListener('change',()=>{if(preview)renderStage()});
function renderStage(){
 framesById.clear();
 const area=$('stageArea'),stage=$('stage'),content=$('stageContent'),w=project.width,h=project.height;
 const padX=narrowEditor.matches?28:60, padY=narrowEditor.matches?48:68;
 let fit=Math.min(Math.max(100,area.clientWidth-padX)/w,Math.max(100,area.clientHeight-padY)/h,1.5);scale=Math.max(.05,fit*zoomFactor);
 stage.style.width=w*scale+'px';stage.style.height=h*scale+'px';stage.className='stage '+bg;
 area.classList.toggle('zoomed',zoomFactor>1);area.style.backgroundImage=grid&&!preview?'':'none';
 content.style.width=w+'px';content.style.height=h+'px';content.style.transform='scale('+scale+')';content.innerHTML='';
 const roots=project.nodes.filter(o=>!o.parent).sort((a,b)=>n(a.props.DisplayOrder)-n(b.props.DisplayOrder));
 for(const o of roots){if(isRoot(o.type)){if(o.props.Enabled===false)continue;let el=document.createElement('div');el.className='gui-root';el.dataset.root=o.id;content.append(el);childrenInfo(o,w,h).forEach(f=>drawGui(f,el))}else if(isGui(o.type)){let fake={id:null};childrenInfo(fake,w,h).filter(f=>f.o===o).forEach(f=>drawGui(f,content))}else if(o.type==='Folder'){childrenInfo(o,w,h).forEach(f=>drawGui(f,content))}}
 if(preview&&!reduceMotion.matches){for(const o of project.nodes){if(!(o.effects||[]).some(f=>f.enabled))continue;const el=content.querySelector('[data-gui="'+o.id+'"]');if(el)startPreviewFx(el,o)}}
 $('canvasDim').textContent=w+' × '+h;$('stageWidthLabel').textContent=w+' px';$('zoomLabel').textContent=Math.round(scale*100)+'%';$('emptyHint').style.display=project.nodes.some(o=>isGui(o.type))?'none':'block';
 renderSelection();
}
function renderSelection(){
 let overlay=$('selectionOverlay');overlay.style.visibility='';overlay.innerHTML='';if(preview)return;let o=active();if(!o)return;let el=document.querySelector('[data-gui="'+o.id+'"]');if(!el&&isModifier(o.type))el=document.querySelector('[data-gui="'+o.parent+'"]');if(!el)return;
 const a=el.getBoundingClientRect(),b=$('stage').getBoundingClientRect();
 const frame=framesById.get(el.dataset.gui);
 const width=frame?frame.w*scale:a.width,height=frame?frame.h*scale:a.height;
 const angle=canvasAngle(frame?.o);
 const box=document.createElement('div');
 box.className='selection-box';
 Object.assign(box.style,{
  left:(a.left-b.left+(a.width-width)/2)+'px',top:(a.top-b.top+(a.height-height)/2)+'px',
  width:width+'px',height:height+'px',transform:'rotate('+angle+'deg)'
 });
 box.innerHTML='<span class="selection-tag">'+esc(o.name)+'</span>';
 if(visual&&isGui(o.type)&&!angle)cornerGrip(o,box,{width,height});
 if(isGui(o.type)&&(!visual||!frame?.layout)){
  // The entire span between corners is draggable. Corners sit above the edge targets.
  const cursors=['ew','nwse','ns','nesw'];
  for(const [i,dir] of ['e','se','s','sw','w','nw','n','ne'].entries()){
   const handle=document.createElement('div');
   handle.className='handle '+(dir.length===1?'edge ':'')+dir;
   handle.style.cursor=cursors[((i+Math.round(angle/45))%4+4)%4]+'-resize';
   handle.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    e.stopPropagation();
    startDrag(e,o,dir);
    // The handles are rebuilt on every frame, but the stage stays mounted.
    $('stage').setPointerCapture(e.pointerId);
   };
   box.append(handle);
  }
 }
 overlay.append(box);
}
function canvasAngle(o){
 let angle=0;
 for(let node=o;node;node=get(node.parent))angle+=n(node.props.Rotation);
 return angle%360;
}
function startDrag(e,o,mode){
 if(!isGui(o.type)||drag)return;
 e.preventDefault();
 if(!preview&&visual&&document.activeElement.closest('#inspector'))document.activeElement.blur();
 if(!preview&&selected!==o.id)select(o.id);
 const frame=framesById.get(o.id);
 if(!frame||(!preview&&visual&&mode==='move'&&frame.layout))return;
 const parentAngle=canvasAngle(get(o.parent))*Math.PI/180;
 const angle=n(o.props.Rotation)*Math.PI/180;
 drag={id:o.id,mode,pointer:e.pointerId,x:e.clientX,y:e.clientY,startPos:clone(o.props.Position),
  startSize:clone(o.props.Size),startW:frame.w,startH:frame.h,before:snapshot(),moved:false,scale,
  parentAngle,angle,objectScale:Math.max(.001,n(frame.cm.UIScale?.Scale,1))};
}
function moveDrag(e){
 if(!drag||e.pointerId!==drag.pointer)return;
 const o=get(drag.id);
 if(!o)return;
 const {mode,angle,parentAngle,objectScale}=drag;
 const moving=mode==='move'||mode==='preview';
 const axis=moving?parentAngle:parentAngle+angle;
 const x=(e.clientX-drag.x)/drag.scale,y=(e.clientY-drag.y)/drag.scale;
 let dx=x*Math.cos(axis)+y*Math.sin(axis),dy=y*Math.cos(axis)-x*Math.sin(axis);
 const fx=mode.includes('w')?-1:mode.includes('e')?1:0;
 const fy=mode.includes('n')?-1:mode.includes('s')?1:0;
 if(!moving&&mode!=='radius'){if(!fx)dx=0;if(!fy)dy=0}
 if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<2)return;
 if(mode==='radius'){drag.moved=true;dragRadius(o,dx,dy);return}
 const round=v=>snap&&!preview?Math.round(v/4)*4:Math.round(v);
 const p=clone(drag.startPos),s=clone(drag.startSize);
 if(moving){
  p[1]=round(p[1]+dx);p[3]=round(p[3]+dy);
 }else{
  const dw=fx?Math.max(8-drag.startW,round(dx*fx)):0;
  const dh=fy?Math.max(8-drag.startH,round(dy*fy)):0;
  if(!drag.moved&&!dw&&!dh)return;
  s[1]+=dw/objectScale;s[3]+=dh/objectScale;
  // Shift the centre by half the local edge displacement, then correct for AnchorPoint.
  const [ax,ay]=o.props.AnchorPoint;
  p[1]+=(ax-.5)*dw+(fx*dw*Math.cos(angle)-fy*dh*Math.sin(angle))/2;
  p[3]+=(ay-.5)*dh+(fx*dw*Math.sin(angle)+fy*dh*Math.cos(angle))/2;
 }
 drag.moved=true;
 o.props.Position=p;o.props.Size=s;renderStage();if(!preview)renderInspector();
}
function endDrag(e){if(!drag||e.pointerId!==drag.pointer)return;if(drag.moved){if(drag.mode==='radius'){renderSelection();renderTree()}if(preview){project=JSON.parse(drag.before);renderStage()}else{undo.push(drag.before);redo=[];save();updateStatus()}}drag=null}
document.addEventListener('pointermove',moveDrag);document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
function propCategory(k){if(['CornerRadius','Thickness','Color','Transparency','Enabled','BlurRadius'].includes(k))return 'appearance';if(['Position','Size','AnchorPoint','Rotation','ZIndex','LayoutOrder','Visible','ClipsDescendants','AutomaticSize','SizeConstraint','DisplayOrder','CanvasSize','CanvasPosition','ScrollingDirection','AutomaticCanvasSize'].includes(k))return 'placement';if(k.startsWith('Text')||['Font','RichText','PlaceholderText','PlaceholderColor3','MultiLine','ClearTextOnFocus','LineHeight'].includes(k))return 'text';if(k.startsWith('Image')||['ScaleType','TileSize','SliceScale','HoverImage','PressedImage','Video','Playing','Looped','Volume','TimePosition'].includes(k))return 'assets';if(k.startsWith('Background')||k.startsWith('Border')||k.startsWith('Group')||k==='ScrollBarImageColor3')return 'appearance';return 'settings'}
function vectorField(key,d,value){let labels={udim2:['XS','XO','YS','YO'],udim:['S','O'],vector2:['X','Y'],colorseq:['A','B'],numseq:['A','B']}[d.type];return '<div class="prop-vector"><label>'+esc(key)+'</label><div class="vector-grid">'+labels.map((l,i)=>'<div class="vector-cell"><span>'+l+'</span><input data-key="'+esc(key)+'" data-index="'+i+'" type="'+(d.type==='colorseq'?'color':'number')+'" '+(d.type==='colorseq'?'style="padding-left:24px"': 'step="'+(d.type==='udim2'&&i%2===0||d.type==='udim'&&i===0||d.type==='numseq'?'.01':'any')+'"')+' value="'+esc(value[i])+'" aria-label="'+esc(key+' '+l)+'"></div>').join('')+'</div></div>'}
function field(key,d,value){if(Array.isArray(d.value))return vectorField(key,d,value);
 let input='',id='prop-'+key;
 const attr=' id="'+esc(id)+'" data-key="'+esc(key)+'"';
 if(d.type==='boolean')input='<input type="checkbox"'+attr+(value?' checked':'')+'>';
 else if(d.type==='enum')input='<select'+attr+'>'+d.options.map(v=>'<option '+(v===value?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
 else if(d.type==='number')input='<input type="number"'+attr+' value="'+esc(value)+'" step="'+(d.step||1)+'" '+(d.min!==undefined?'min="'+d.min+'"':'')+' '+(d.max!==undefined?'max="'+d.max+'"':'')+'>';
 else if(d.type==='color')input='<div class="color-control"><input type="color" data-color="'+esc(key)+'" value="'+safeColor(value)+'" aria-label="' + esc(translateUi('colorPicker',{name:key})) + '"><input type="text"'+attr+' value="'+esc(value)+'"></div>';
 else if(d.type==='text')input='<textarea rows="2" class="prop-textarea"'+attr+'>'+esc(value)+'</textarea>';
 else input='<input type="text"'+attr+' value="'+esc(value)+'">';
 return '<div class="prop"><label for="'+esc(id)+'">'+esc(key)+'</label>'+input+'</div>';
}
const openSections=new Map();
function prepareFields(container){
 for(const input of container.querySelectorAll('input,select,textarea')){
  const data=input.dataset;
  input.name=input.id || [data.key||data.color||data.fxField,data.index].filter(Boolean).join('-');
  input.autocomplete='off';
  if(input.matches('.code-area,#customName'))input.spellcheck=false;
 }
}
function renderInspector(){
 if(visual)return designInspector();
 let el=$('inspector'),o=active();if(!o){el.innerHTML='<div class="inspector-empty"><strong>' + esc(translateUi('selectLayer')) + '</strong><p>' + esc(translateUi('inspectorHint')) + '</p></div>';return}
 let scroll=el.scrollTop,defs=SCHEMA[o.type]?.props||{},groups={};for(const [k,d] of Object.entries(defs)){let cat=propCategory(k);(groups[cat]??=[]).push(field(k,d,o.props[k]??d.value))}
 const section=(name,body,open=true)=>'<details class="prop-section" data-section="'+esc(name)+'" '+((openSections.has(name)?openSections.get(name):open)?'open':'')+'><summary>'+esc(translateUi(name))+'</summary><div class="prop-items">'+body+'</div></details>';
 let parentOptions=project.nodes.filter(p=>p.id!==o.id&&(isGui(p.type)||isRoot(p.type)||p.type==='Folder')).map(p=>'<option value="'+esc(p.id)+'" '+(o.parent===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 el.innerHTML='<div class="selected-summary">'+classIcon(o.type)+'<div><strong>'+esc(o.name)+'</strong><small>'+esc(o.type)+'</small></div></div>'+
 section('layerDetails','<div class="prop"><label for="nameField">' + esc(translateUi('name')) + '</label><input id="nameField" value="'+esc(o.name)+'"></div><div class="prop"><label>ClassName</label><span class="muted">'+esc(o.type)+'</span></div>'+(!isRoot(o.type)?'<div class="prop"><label for="parentField">' + esc(translateUi('parent')) + '</label><select id="parentField"><option value="">' + esc(translateUi('root')) + '</option>'+parentOptions+'</select></div>':''))+
 ['placement','appearance','text','assets','settings'].filter(k=>groups[k]).map(k=>section(k,groups[k].join(''),k!=='settings')).join('')+
 fxInspectorHTML(o)+
 (SCHEMA[o.type]?.note?'<div style="padding:0 12px"><div class="inline-note">'+esc(translateUi(SCHEMA[o.type].note))+'</div></div>':'')+
 section('extraProperties',Object.entries(o.extra||{}).map(([k,v])=>'<div class="prop"><label>'+esc(k)+'</label><span class="muted" title="'+esc(JSON.stringify(v.value))+'">'+esc(v.type)+'</span></div>').join('')+'<button id="extraBtn" style="width:100%;font-size:12px;margin-top:4px">' + esc(translateUi('editExtra')) + '</button><p class="inline-note">' + esc(translateUi('extraNote')) + '</p>',false)+
 '<div class="inspector-actions"><button id="addCorner">＋ UICorner</button><button id="addStroke">＋ UIStroke</button><button id="addGradient">＋ UIGradient</button></div>';
 prepareFields(el);
 el.scrollTop=scroll;el.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>openSections.set(d.dataset.section,d.open)));
 $('nameField').onchange=e=>{change(()=>o.name=e.target.value.trim()||o.type,{inspect:false});e.target.value=o.name;el.querySelector('.selected-summary strong').textContent=o.name};if($('parentField'))$('parentField').onchange=e=>{reparent(o.id,e.target.value||null);$('parentField').value=o.parent||'';if(document.activeElement===document.body)$('parentField').focus()};
 el.querySelectorAll('[data-key]').forEach(inp=>{
  let commit=()=>{let key=inp.dataset.key,d=defs[key],v;if(!d)return;if(inp.dataset.index!==undefined){let ar=clone(o.props[key]);let idx=+inp.dataset.index;ar[idx]=d.type==='colorseq'?safeColor(inp.value):n(inp.value);v=ar}else if(d.type==='boolean')v=inp.checked;else if(d.type==='number')v=clamp(n(inp.value,d.value),d.min??-1e8,d.max??1e8);else if(d.type==='color')v=safeColor(inp.value);else v=inp.value;
   if(JSON.stringify(v)===JSON.stringify(o.props[key]))return;change(()=>{o.props[key]=v;if(key==='Font'&&o.extra?.FontFace)delete o.extra.FontFace;},{inspect:false,tree:false});if(d.type==='color'){el.querySelector('[data-color="'+key+'"]').value=v;inp.value=v}
  };inp.addEventListener('change',commit)
 });
 el.querySelectorAll('[data-color]').forEach(inp=>inp.onchange=()=>{let k=inp.dataset.color;change(()=>o.props[k]=safeColor(inp.value),{inspect:false,tree:false});el.querySelector('[data-key="'+k+'"]').value=inp.value});
 $('extraBtn').onclick=()=>extraDialog(o);$('addCorner').onclick=()=>addNode('UICorner');$('addStroke').onclick=()=>addNode('UIStroke');$('addGradient').onclick=()=>addNode('UIGradient');
 if(!isGui(o.type))el.querySelector('.inspector-actions').style.display='none';
 bindFxInspector(o);
}
function updateStatus(){
 $('undoBtn').disabled=!undo.length;$('redoBtn').disabled=!redo.length;$('duplicateBtn').disabled=!active();$('deleteBtn').disabled=!active();$('unparentBtn').disabled=!active()?.parent;
 $('selectionInfo').textContent=active()?active().name+'  ·  '+active().type:translateUi('selectToEdit');$('canvasName').textContent=project.name;$('projectName').value=project.name;
 const v=project.width+','+project.height;let device=$('device');device.value=Array.from(device.options).some(o=>o.value===v)?v:'custom';
}
function render({inspect=true,tree=true}={}){if(tree)renderTree();renderStage();if(inspect)renderInspector();updateStatus()}
let dialogTrigger;
function fieldError(input,message){
 const error=document.createElement('div');
 error.className='field-error';
 error.id=input.id+'Error';
 error.setAttribute('role','alert');
 $(error.id)?.remove();
 input.after(error);
 input.setAttribute('aria-invalid','true');
 input.setAttribute('aria-describedby',error.id);
 error.textContent=message;
 input.focus();
 input.oninput=()=>{
  error.remove();
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
  input.oninput=null;
 };
}
function setBackgroundInert(value){
 document.querySelectorAll('.skip,.app-header,.toolbar,.workspace,.app-footer').forEach(el=>el.inert=value);
}
function modal(title,desc,body){
 if($('modal').hidden)dialogTrigger=document.activeElement;
 $('modalBody').innerHTML='<div class="modal-header"><div><h2 id="dialogTitle">'+esc(title)+'</h2><p>'+esc(desc)+'</p></div><button class="close" id="closeModal" aria-label="'+esc(translateUi('close'))+'">×</button></div>'+body;
 prepareFields($('modalBody'));
 setBackgroundInert(true);
 $('modal').hidden=false;
 $('closeModal').onclick=closeModal;
 $('closeModal').focus();
}
function closeModal(){
 $('modal').hidden=true;
 $('modalBody').innerHTML='';
 setBackgroundInert(false);
 const trigger=dialogTrigger?.isConnected?dialogTrigger:$(dialogTrigger?.id);
 trigger?.focus();
 dialogTrigger=null;
}
$('modal').onclick=e=>{if(e.target===$('modal'))closeModal()};
$('modal').addEventListener('keydown',e=>{
 if(e.key!=='Tab')return;
 const focusable=[...$('modalBody').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]')].filter(el=>el.getClientRects().length);
 const first=focusable[0],last=focusable[focusable.length-1];
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
function customClass(){modal(translateUi('customClass'),translateUi('customClassDesc'),'<div class="prop"><label for="customName">ClassName</label><input id="customName" placeholder="' + esc(translateUi('classExample')) + '"></div><div class="modal-footer"><button class="primary" id="confirmCustom">' + esc(translateUi('add')) + '</button></div>');$('confirmCustom').onclick=()=>{let t=$('customName').value.trim();if(!/^[A-Za-z][A-Za-z0-9_]*$/.test(t)){fieldError($('customName'),translateUi('invalidClass'));return}closeModal();addNode(t)}}
function extraDialog(o){modal(translateUi('extraTitle'),translateUi('extraDesc'),'<div class="info-box">' + esc(translateUi('format')) + ' · {"PropertyName":{"type":"number","value":123}}<br>' + esc(translateUi('types')) + ' · number, string, boolean, color, vector2, udim, udim2, enum, colorseq, numseq, font, raw (' + esc(translateUi('rawNote')) + ')</div><textarea class="code-area" id="extraText" aria-labelledby="dialogTitle">'+esc(JSON.stringify(o.extra||{},null,2))+'</textarea><div class="modal-footer"><button class="primary" id="saveExtra">' + esc(translateUi('save')) + '</button></div>');$('saveExtra').onclick=()=>{try{let data=JSON.parse($('extraText').value);if(!data||Array.isArray(data)||typeof data!=='object')throw Error();for(let [k,d] of Object.entries(data)){if(!/^\w+$/.test(k)||!d||!['number','string','boolean','color','vector2','udim','udim2','enum','colorseq','numseq','font','raw'].includes(d.type)||d.value===undefined)throw Error();if(d.type==='enum'&&(!/^\w+$/.test(d.enumType)||!/^\w+$/.test(d.value)))throw Error();}change(()=>o.extra=data);closeModal();toast(translateUi('extraSaved'))}catch{fieldError($('extraText'),translateUi('extraInvalid'))}}}
function luaStr(s){return '"'+String(s??'').replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\r/g,'\\r').replace(/\n/g,'\\n').replace(/\t/g,'\\t').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,c=>'\\'+c.charCodeAt(0).toString().padStart(3,'0'))+'"'}
const fnum=v=>String(n(v));
function colorLua(c){c=safeColor(c);return 'Color3.fromRGB('+[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)).join(', ')+')'}
function lval(d,v){switch(d.type){
 case 'number':return fnum(v);case 'boolean':return v?'true':'false';case 'string':case 'text':return luaStr(v);
 case 'color':return colorLua(v);case 'vector2':return 'Vector2.new('+[n(v?.[0]),n(v?.[1])].join(', ')+')';
 case 'udim':return 'UDim.new('+[n(v?.[0]),n(v?.[1])].join(', ')+')';case 'udim2':return 'UDim2.new('+[0,1,2,3].map(i=>n(v?.[i])).join(', ')+')';
 case 'enum':return /^\w+$/.test(d.enumType)&&/^\w+$/.test(v)?'Enum.'+d.enumType+'.'+v:null;
 case 'colorseq':return 'ColorSequence.new('+colorLua(v?.[0])+', '+colorLua(v?.[1])+')';
 case 'numseq':return 'NumberSequence.new('+n(v?.[0])+', '+n(v?.[1])+')';
 case 'font':{const f=fontValue(v);return f?'Font.new('+luaStr(f.family)+', Enum.FontWeight.'+f.weight+', Enum.FontStyle.'+f.style+')':null;}
 case 'raw':return null;
 default:return null;
}}
function luau(){
 const exportNodes=exportWithBackLayers();
 let lines=['-- Blox Canvas | '+project.name.replace(/[\r\n]/g,' '),'-- Roblox Studio: edit mode > View > Command Bar > paste & run','-- Creates UI in StarterGui. Test in Play mode. For world-space UI, assign Adornee.','local target = game:GetService("StarterGui")','local objects = {}','local function create(className, name)','    local ok, obj = pcall(Instance.new, className)','    if not ok then warn("Unsupported class: " .. className); return nil end','    obj.Name = name','    return obj','end','local function set(obj, key, valueFn)','    if not obj then return end','    local ok, err = pcall(function() obj[key] = valueFn() end)','    if not ok then warn(obj.Name .. "." .. key .. ": " .. tostring(err)) end','end',''];
 for(const o of exportNodes){let ref='objects['+luaStr(o.id)+']';lines.push(ref+' = create('+luaStr(o.type)+', '+luaStr(o.name)+')');
 for(const [k,v] of Object.entries(o.props)){const d=SCHEMA[o.type]?.props[k];if(!d||o.type==='Path2D'&&/^Point[123]$/.test(k))continue;let val=lval(d,v);if(val!==null){if(IMAGE_TYPES.has(o.type)&&k==='Image'&&/^\d+$/.test(v))val=luaStr('rbxassetid://'+v);lines.push('set('+ref+', '+luaStr(k)+', function() return '+val+' end)')}}
 for(const [k,d] of Object.entries(o.extra||{})){if(['Source','Parent','Name','ClassName'].includes(k))continue;let val=lval(d,d.value);if(val!==null){if(o.type==='StyleRule')lines.push('if '+ref+' then pcall(function() '+ref+':SetProperty('+luaStr(k)+', '+val+') end) end');else lines.push('set('+ref+', '+luaStr(k)+', function() return '+val+' end)')}}if(o.type==='Path2D'){let pts=['Point1','Point2','Point3'].map(k=>'Path2DControlPoint.new('+lval({type:'udim2'},o.props[k])+')');lines.push('if '+ref+' then pcall(function() '+ref+':SetControlPoints({'+pts.join(', ')+'}) end) end')}lines.push('')}
 if(exportNodes.some(o=>!o.parent&&isGui(o.type)))lines.push('local fallback = Instance.new("ScreenGui")','fallback.Name = "BloxCanvasUI"','fallback.IgnoreGuiInset = true','fallback.Parent = target','');
 for(const o of exportNodes){let ref='objects['+luaStr(o.id)+']',par=o.parent?'objects['+luaStr(o.parent)+']':isGui(o.type)?'fallback':o.type==='StyleSheet'?'game:GetService("ReplicatedStorage")':'target';lines.push('if '+ref+' and '+par+' then '+ref+'.Parent = '+par+' end')}
 lines.push(...fxExportLines(exportNodes));
 lines.push('','print("Blox Canvas import complete. Check Output for unsupported properties.")');return lines.join('\n')
}
function exportValue(tab){let data=JSON.stringify(project,null,2);if(tab==='json')return data;if(tab==='ai')return translateUi('aiInstructions')+'\n\n'+data;return luau()}
function exportDialog(tab=exportTab){exportTab=tab;modal(translateUi('exportTitle'),translateUi('exportDesc'),'<div class="tabs"><button data-export="luau">' + esc(translateUi('luauTab')) + '</button><button data-export="json">' + esc(translateUi('jsonTab')) + '</button><button data-export="ai">' + esc(translateUi('promptTab')) + '</button></div><div id="exportNote" class="info-box"></div><textarea readonly id="exportCode" aria-labelledby="dialogTitle" class="code-area" spellcheck="false"></textarea><div class="modal-footer"><button id="copyExport">' + esc(translateUi('copy')) + '</button><button class="primary" id="downloadExport">' + esc(translateUi('download')) + '</button></div>');
 const setTab=t=>{exportTab=t;$('exportCode').value=exportValue(t);$('exportNote').textContent=t==='luau'?translateUi('luauNote'):t==='json'?translateUi('jsonNote'):translateUi('promptNote');document.querySelectorAll('[data-export]').forEach(b=>{const current=b.dataset.export===t;b.classList.toggle('active',current);b.setAttribute('aria-pressed',current)})};
 document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>setTab(b.dataset.export));setTab(tab);
 $('copyExport').onclick=async()=>{try{await navigator.clipboard.writeText($('exportCode').value);toast(translateUi('copied'))}catch{$('exportCode').select();if(document.execCommand('copy'))toast(translateUi('copied'));else toast(translateUi('copyFallback'))}};
 $('downloadExport').onclick=()=>{let ext=exportTab==='luau'?'lua':exportTab==='json'?'json':'txt',blob=new Blob([exportValue(exportTab)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(project.name.replace(/[\\/:*?"<>|]+/g,'_')||'UI')+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast(translateUi('downloaded'))}
}
function importDialog(){modal(translateUi('importTitle'),translateUi('importDesc'),'<div class="modal-footer" style="justify-content:flex-start"><button id="chooseFile">' + esc(translateUi('chooseJson')) + '</button></div><textarea class="code-area" id="importText" aria-label="' + esc(translateUi('importPlaceholder')) + '" placeholder="' + esc(translateUi('importPlaceholder')) + '"></textarea><div class="modal-footer"><button class="primary" id="confirmImport">' + esc(translateUi('import')) + '</button></div>');$('chooseFile').onclick=()=>$('fileInput').click();$('confirmImport').onclick=()=>{try{const raw=parseImportText($('importText').value),external=!isNativeProject(raw),imported=normalize(raw);change(()=>{project=imported;selected=project.nodes[0]?.id||null;zoomFactor=1;collapsed.clear();for(const o of project.nodes){if(o.parent&&childOf(o.id).length)collapsed.add(o.id)}});closeModal();toast(translateUi(external?'converted':'imported',{count:imported.nodes.length}))}catch(e){fieldError($('importText'),e instanceof SyntaxError ? translateUi("badJson") : e.message)}}}
$('fileInput').onchange=async e=>{
 const file=e.target.files[0],input=$('importText');
 e.target.value='';
 if(!file||!input)return;
 if(file.size>5e6){toast(translateUi('fileTooBig'));return}
 try{const value=await file.text();if(input.isConnected){input.value=value;input.dispatchEvent(new Event('input'))}}
 catch{toast(translateUi('importFileRead'))}
};
function templateDialog(){modal(translateUi('templates'),translateUi('templateDesc'),'<div class="template-grid">'+[['adventure',translateUi('adventure'),translateUi('adventureDesc'),'ADVENTURE','START GAME'],['shop',translateUi('shop'),translateUi('shopDesc'),'ITEM SHOP','250 COINS'],['hud',translateUi('hud'),translateUi('hudDesc'),'LEVEL 12','▰ ▰ ▰ ▱'],['blank',translateUi('blank'),translateUi('blankDesc'),'＋','New UI']].map(t=>'<button class="template-card" data-template="'+t[0]+'"><div class="template-thumb"><div class="template-mini"><b>'+t[3]+'</b><i>'+t[4]+'</i></div></div><strong>'+t[1]+'</strong><small>'+t[2]+'</small></button>').join('')+'</div>');document.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>{change(()=>{project=template(b.dataset.template);selected=project.nodes[0]?.id||null;zoomFactor=1;collapsed.clear()});closeModal();toast(translateUi('templateLoaded'))})}
function newProject(){modal(translateUi('newTitle'),translateUi('newDesc'),'<div class="prop"><label for="newName">' + esc(translateUi('projectName')) + '</label><input id="newName" value="Untitled UI"></div><div class="modal-footer"><button class="primary" id="createNew">' + esc(translateUi('create')) + '</button></div>');$('createNew').onclick=()=>{const name=$('newName').value.trim();change(()=>{project=template('blank');project.name=name||'Untitled UI';selected=project.nodes[0].id;zoomFactor=1;collapsed.clear()});closeModal();toast(translateUi('projectCreated'))}}
function help(){
 const steps=['helpDesign','helpComponents','helpCanvas','helpSize','helpFx','helpExport'];
 modal(translateUi('helpTitle'),translateUi('helpDesc'),'<ol class="help-list">'+steps.map(key=>'<li>'+esc(translateUi(key))+'</li>').join('')+'</ol><div class="info-box">'+esc(translateUi('helpLimits'))+'</div><p><a href="https://create.roblox.com/docs/ui" target="_blank" rel="noopener">'+esc(translateUi('docs'))+'</a></p>');
}
$('fxGalleryBtn').onclick=fxGallery;$('fxQuickBtn').onclick=fxGallery;
$('componentSearch').oninput=renderComponents;$('rootBtn').onclick=()=>addNode('ScreenGui');$('undoBtn').onclick=()=>stepHistory(true);$('redoBtn').onclick=()=>stepHistory(false);$('duplicateBtn').onclick=duplicate;$('deleteBtn').onclick=remove;$('newBtn').onclick=newProject;$('templatesBtn').onclick=templateDialog;$('exportBtn').onclick=()=>exportDialog();$('importBtn').onclick=importDialog;$('helpBtn').onclick=help;
$('unparentBtn').onclick=()=>{let o=active();if(!o)return;let root=project.nodes.find(c=>isRoot(c.type));if(isModifier(o.type)){toast(translateUi('modifierParent'));return}reparent(o.id,isGui(o.type)?root?.id||null:null)};
$('projectName').onchange=e=>change(()=>project.name=e.target.value.trim()||'Untitled UI');$('gridBtn').onclick=()=>{grid=!grid;$('gridBtn').classList.toggle('active',grid);$('gridBtn').setAttribute('aria-pressed',grid);renderStage()};$('snapBtn').onclick=()=>{snap=!snap;$('snapBtn').classList.toggle('active',snap);$('snapBtn').setAttribute('aria-pressed',snap)};
$('zoomMinus').onclick=()=>{zoomFactor=clamp(zoomFactor*.8,.25,4);renderStage()};$('zoomPlus').onclick=()=>{zoomFactor=clamp(zoomFactor*1.25,.25,4);renderStage()};$('fitBtn').onclick=()=>{zoomFactor=1;renderStage()};
$('device').onchange=e=>{let v=e.target.value;if(v==='custom'){updateStatus();modal(translateUi('customSize'),translateUi('customSizeDesc'),'<div class="prop"><label for="customW">' + esc(translateUi('width')) + '</label><input id="customW" type="number" value="'+project.width+'" min="160" max="3840"></div><div class="prop"><label for="customH">' + esc(translateUi('height')) + '</label><input id="customH" type="number" value="'+project.height+'" min="160" max="3840"></div><div class="modal-footer"><button class="primary" id="setDevice">' + esc(translateUi('apply')) + '</button></div>');$('setDevice').onclick=()=>{
 for(const field of [$('customW'),$('customH')]){
  if(!field.value||!field.validity.valid)return fieldError(field,translateUi('dimensionError'));
 }
 change(()=>{project.width=clamp(n($('customW').value,960),160,3840);project.height=clamp(n($('customH').value,540),160,3840);zoomFactor=1});closeModal()};return}let [w,h]=v.split(',').map(Number);change(()=>{project.width=w;project.height=h;zoomFactor=1})};
document.querySelectorAll('[data-bg]').forEach(b=>b.onclick=()=>{bg=b.dataset.bg;document.querySelectorAll('[data-bg]').forEach(v=>{v.classList.toggle('active',v===b);v.setAttribute('aria-pressed',v===b)});renderStage()});
function renderViewLabels(){
 $('previewLabel').textContent=translateUi(preview?'exitPreview':'preview');
 $('previewIcon').innerHTML=icon(preview?'stop':'play');
 $('modeLabel').textContent=preview?translateUi('previewMode'):visual?translateUi('designMode'):'Studio';
}
function togglePreview(){
 cancelDrawing();
 preview=!preview;
 document.body.classList.toggle('previewing',preview);
 $('previewBtn').classList.toggle('active',preview);
 renderViewLabels();
 requestAnimationFrame(renderStage);
 if(preview)toast(translateUi('previewHint'));
}
$('previewBtn').onclick=togglePreview;
$('stage').onpointerdown=e=>{if(!preview&&!e.target.closest('[data-gui],.handle'))select(null)};
$('stage').ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'};
$('stage').ondrop=e=>{e.preventDefault();let t=e.dataTransfer.getData('application/blox-type');if(t&&visual){insertShape(e.dataTransfer.getData('application/blox-shape'),pointOnCanvas(e));return}if(t){let parent=e.target.closest('[data-gui]')?.dataset.gui||project.nodes.find(o=>isRoot(o.type))?.id;addNode(t,parent,{x:e.clientX,y:e.clientY})}};
document.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Escape'){if(drawTool){cancelDrawing();return}if(!$('modal').hidden)closeModal();else if(preview)togglePreview();else select(null);return}if(e.target.matches('input,textarea,select')||!$('modal').hidden||preview)return;let ctrl=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();if(ctrl&&k==='z'){e.preventDefault();stepHistory(!e.shiftKey)}else if(ctrl&&k==='y'){e.preventDefault();stepHistory(false)}else if(ctrl&&k==='d'){e.preventDefault();duplicate()}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}else if(e.key.startsWith('Arrow')&&!ctrl&&!e.altKey&&(e.target===document.body||e.target===$('workspace')||e.target.closest('.tree-row')?.dataset.id===selected&&e.target.matches('.layer-select'))&&active()&&isGui(active().type)){e.preventDefault();let o=active(),step=e.shiftKey?10:1;change(()=>{o.props.Position[1]+=(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0);o.props.Position[3]+=(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0)})}});
let resizeFrame;new ResizeObserver(()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(renderStage)}).observe($('stageArea'));
// Match the phone reading order to the visual order without duplicating controls.
const narrowEditor=matchMedia('(max-width: 820px)');
function arrangePanels(){
 const editor=document.querySelector('.editor');
 if(narrowEditor.matches)$('workspace').prepend(editor);
 else $('propertiesPanel').before(editor);
}
arrangePanels();
narrowEditor.addEventListener('change',arrangePanels);
document.querySelectorAll('.panel-switch button').forEach(button=>{
 button.onclick=()=>{
  $('workspace').dataset.panel=button.dataset.panel;
  for(const sibling of button.parentElement.children)sibling.setAttribute('aria-pressed',sibling===button);
 };
});
function renderLanguage(){
 localizeDocument();
 renderEditorIcons();
 renderDesignMode();
 $('language').value=uiLanguage;
 renderSaveStatus();
 renderViewLabels();
 renderComponents();
 render();
}
$('language').onchange=e=>{
 setUiLanguage(e.target.value);
 $('toast').classList.remove('show');
 renderLanguage();
};
window.addEventListener('beforeunload',event=>{
 if(saveFailed){event.preventDefault();event.returnValue=true}
});
bindDesign();
renderLanguage();
save();
checkSharedPreset();
window.addEventListener("hashchange",checkSharedPreset);
