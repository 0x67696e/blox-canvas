"use strict";

// Design is a projection of Studio nodes. Only the mode preference lives outside the project.
const framesById=new Map();
const modeKey='blox-canvas-edit-mode';
let visual=true, drawTool=null, drawing=null;
try{visual=localStorage.getItem(modeKey)!=='studio'}catch{}
const showLayer=o=>!visual || !isModifier(o.type);
const shapes={
 rectangle:'Frame', ellipse:'Frame', text:'TextLabel', buttonShape:'TextButton',
 image:'ImageLabel', inputShape:'TextBox', imageButton:'ImageButton', scrollShape:'ScrollingFrame'
};
const tr=key=>esc(translateUi(key));
const shapeIcon=key=>key==='ellipse'
 ? '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>'
 : icon(key==='rectangle'?'box':shapes[key]);
function switchMode(next){
 if(visual===next)return;
 cancelDrawing();
 visual=next;
 try{localStorage.setItem(modeKey,visual?'design':'studio')}catch{}
 while(visual&&active()&&isModifier(active().type))selected=active().parent;
 for(let p=get(active()?.parent);p;p=get(p.parent))collapsed.delete(p.id);
 if(!visual&&active())collapsed.delete(selected);
 $('componentSearch').value='';
 $('inspector').scrollTop=0;
 renderLanguage();
 $('tree').querySelector('.selected')?.scrollIntoView({block:'nearest'});
}
function renderDesignMode(){
 document.body.classList.toggle('visual',visual);
 $('visualMode').setAttribute('aria-pressed',visual);
 $('studioMode').setAttribute('aria-pressed',!visual);
 $('drawTools').innerHTML=Object.keys(shapes).slice(0,4).map(key=>
  `<button data-draw="${key}" aria-label="${tr(key)}" title="${tr(key)}" aria-pressed="${key===drawTool}">${shapeIcon(key)}</button>`).join('');
}
function designComponents(){
 const q=$('componentSearch').value.toLowerCase().trim();
 const items=Object.keys(shapes).filter(k=>
  [shapes[k],translateUi(k),translateUi(k,{},'en')].join(' ').toLowerCase().includes(q));
 $('components').innerHTML=items.length?
  `<div class="component-heading">${tr('quickInsert')}</div><div class="component-grid">`+
  items.map(k=>`<button class="component" draggable="true" data-shape="${k}" data-type="${shapes[k]}" title="${tr(k)} · ${shapes[k]}">${shapeIcon(k)}<span>${tr(k)}</span></button>`).join('')+
  `</div><p class="insert-tip">${tr('insertHint')}</p>`:
  `<div class="inspector-empty" role="status">${tr('noComponents')}</div>`;
 for(const button of $('components').querySelectorAll('button')){
  button.onclick=()=>insertShape(button.dataset.shape);
  button.ondragstart=e=>{
   e.dataTransfer.setData('application/blox-type',button.dataset.type);
   e.dataTransfer.setData('application/blox-shape',button.dataset.shape);
   e.dataTransfer.effectAllowed='copy';
  };
 }
}
function insertShape(key,point,size,parentId){
 if(!Object.hasOwn(shapes,key))return;
 cancelDrawing();
 let root=get(parentId)||active();
 if(parentId&&!isGui(root?.type)&&!isRoot(root?.type)&&root?.type!=='Folder'){toast(translateUi('parentInvalid'));return}
 if(!parentId)while(root&&!isRoot(root.type))root=get(root.parent);
 if(root?.props.Enabled===false)root=null;
 if(!root)root=project.nodes.find(o=>isRoot(o.type)&&o.props.Enabled!==false);
 const type=shapes[key],name=translateUi(key);
 change(()=>{
  if(!root){root=make('ScreenGui','MainUI');project.nodes.push(root)}
  const obj=make(type,name,root.id);
  let count=2;
  while(childOf(root.id).some(o=>o.name===obj.name))obj.name=name+' '+count++;
  const p=obj.props;
  if(key==='ellipse')p.Size=propSize(120,120);
  if(size)p.Size=propSize(size.w,size.h);
  const w=p.Size[1],h=p.Size[3];
  p.Position=point?propPos(point.x,point.y):propPos(Math.max(0,Math.round((project.width-w)/2)),Math.max(0,Math.round((project.height-h)/2)));
  if(parentId)p.Position=propPos(12,12);
  if(point&&!size){
   p.Position=propPos(clamp(point.x,0,Math.max(0,project.width-w)),clamp(point.y,0,Math.max(0,project.height-h)));
  }
  if(type==='Frame')p.BackgroundColor3='#9982ef';
  if(type==='TextLabel')p.Text=translateUi('text');
  if(type==='TextButton')p.Text=translateUi('buttonShape');
  if(type==='TextBox')p.PlaceholderText=translateUi('textPlaceholder');
  project.nodes.push(obj);
  if(key==='ellipse'||key==='buttonShape')putModifier(obj,'UICorner',{CornerRadius:key==='ellipse'?[.5,0]:[0,10]});
  selected=obj.id;
  collapsed.delete(root.id);
 });
 if(narrowEditor.matches)openProperties();
 toast(translateUi('nodeAdded',{name}));
}
function openProperties(){
 if(narrowEditor.matches)document.querySelector('button[data-panel="properties"]').click();
 $('inspector').scrollTop=0;
}
function pointOnCanvas(e){
 const r=$('stage').getBoundingClientRect();
 return {x:clamp(Math.round((e.clientX-r.left)/scale),0,project.width),
         y:clamp(Math.round((e.clientY-r.top)/scale),0,project.height)};
}
function cancelDrawing(){
 drawing?.guide.remove();
 drawing=null;
 drawTool=null;
 $('stage').classList.remove('drawing');
 $('drawTools').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',false));
 updateStatus();
}
function drawBounds(e){
 const a=drawing.start,b=pointOnCanvas(e);
 return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};
}
function bindDesign(){
 $('visualMode').onclick=()=>switchMode(true);
 $('studioMode').onclick=()=>switchMode(false);
 $('drawTools').onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const key=button.dataset.draw,previous=drawTool;
  cancelDrawing();
  if(previous===key)return;
  if(!e.detail){insertShape(key);return}
  drawTool=key;
  button.setAttribute('aria-pressed',true);
  $('stage').classList.add('drawing');
  $('selectionInfo').textContent=translateUi('drawHint');
 };
 const stage=$('stage');
 stage.addEventListener('pointerdown',e=>{
  if(!drawTool||preview||e.button!==0)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(drawing)return;
  const guide=document.createElement('div');
  guide.className='draw-guide '+drawTool;
  stage.append(guide);
  drawing={start:pointOnCanvas(e),guide,id:e.pointerId};
  stage.setPointerCapture(e.pointerId);
 },true);
 stage.addEventListener('pointermove',e=>{
  if(drawing?.id!==e.pointerId)return;
  const {x,y,w,h}=drawBounds(e);
  drawing.guide.style.cssText=`left:${x*scale}px;top:${y*scale}px;width:${w*scale}px;height:${h*scale}px`;
  drawing.guide.textContent=w+' × '+h;
 });
 stage.addEventListener('pointerup',e=>{
  if(drawing?.id!==e.pointerId)return;
  const b=drawBounds(e);
  insertShape(drawTool,b,b.w>=4&&b.h>=4?b:null);
 });
 stage.addEventListener('lostpointercapture',e=>{if(drawing?.id===e.pointerId)cancelDrawing()});
 document.addEventListener('pointerdown',e=>{
  if(drawTool&&!drawing&&!e.target.closest('#stage,#drawTools'))cancelDrawing();
 },true);
}
function editCanvasText(o){
 if(selected!==o.id)select(o.id);
 const element=document.querySelector('[data-gui="'+o.id+'"]');
 if(!element)return;
 if(narrowEditor.matches){
  openProperties();
  $('designText')?.select();
  return;
 }
 const rect=element.getBoundingClientRect();
 const field=document.createElement('textarea');
 field.id='canvasText';
 field.name='canvasText';
 field.autocomplete='off';
 field.setAttribute('aria-label',translateUi('editText'));
 field.value=o.props.Text;
 const width=Math.min(innerWidth-20,Math.max(200,rect.width));
 const height=Math.min(innerHeight-20,Math.max(55,rect.height));
 Object.assign(field.style,{
  width:width+'px',height:height+'px',fontSize:clamp(o.props.TextSize*scale,15,40)+'px',
  left:clamp(rect.left,10,innerWidth-width-10)+'px',top:clamp(rect.top,10,innerHeight-height-10)+'px',
  textAlign:o.props.TextXAlignment.toLowerCase()
 });
 document.body.append(field);
 field.onkeydown=e=>{
  e.stopPropagation();
  if(e.isComposing)return;
  if(e.key==='Escape'){field.value=o.props.Text;field.blur()}
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();field.blur()}
 };
 field.onblur=()=>{
  field.remove();
  if(field.value===o.props.Text||get(o.id)!==o)return;
  change(()=>o.props.Text=field.value,{tree:false,inspect:false});
  if(selected===o.id&&$('designText'))$('designText').value=o.props.Text;
 };
 const dismiss=e=>{if(e.target!==field)field.blur()};
 document.addEventListener('pointerdown',dismiss,true);
 field.addEventListener('blur',()=>document.removeEventListener('pointerdown',dismiss,true),{once:true});
 field.focus();
 field.select();
}
// The renderer resolves the last modifier of a given class.
function modifier(o,type){return childOf(o.id).findLast(c=>c.type===type)}
function styleNode(o,type,patch){
 const node=modifier(o,type);
 if(node)Object.assign(node.props,patch);
 else putModifier(o,type,patch);
}
function radiusOf(o){
 const f=framesById.get(o.id);
 const side=f?Math.min(f.w,f.h):Math.min(o.props.Size[1],o.props.Size[3]);
 const max=Math.max(0,Math.floor(side/2));
 const radius=modifier(o,'UICorner')?.props.CornerRadius;
 return {max,value:clamp(Math.round(uv(radius,side)),0,max)};
}
function cornerGrip(o,box,rect){
 if(Math.min(rect.width,rect.height)<42||o.props.Rotation)return;
 const {value,max}=radiusOf(o);
 const grip=document.createElement('div');
 grip.className='corner-grip';
 grip.title=translateUi('radius')+' · '+value+' px';
 grip.style.left=grip.style.top=clamp(value*scale,13,max*scale)+'px';
 grip.onpointerdown=e=>{
  if(e.button!==0)return;
  e.stopPropagation();
  startDrag(e,o,'radius');
  drag.radius=value;
  drag.limit=max;
  $('stage').setPointerCapture(e.pointerId);
 };
 box.append(grip);
}
function dragRadius(o,dx,dy){
 const value=clamp(Math.round(drag.radius+(Math.abs(dx)>Math.abs(dy)?dx:dy)),0,drag.limit);
 styleNode(o,'UICorner',{CornerRadius:[0,value]});
 renderStage();
 syncRadius(o);
 const tag=$('selectionOverlay').querySelector('.selection-tag');
 if(tag)tag.textContent=translateUi('radius')+' '+value+' px';
}
function syncRadius(o){
 const {max,value}=radiusOf(o);
 for(const el of document.querySelectorAll('[data-edit="radius"]')){
  el.max=max;
  if(document.activeElement!==el)el.value=value;
 }
}

function designInspector(){
 const panel=$('inspector'),o=active();
 if(!o||!isGui(o.type)){
  panel.dataset.object='';
  panel.innerHTML=`<div class="inspector-empty">${tr('visualHint')}</div>`+
   (o?`<button class="studio-link">${tr('showStudio')}</button>`:'');
  const link=panel.querySelector('.studio-link');
  if(link)link.onclick=()=>{$('studioMode').click();$('studioMode').focus()};
  return;
 }
 const oldScroll=panel.dataset.object===o.id?panel.scrollTop:0;
 panel.dataset.object=o.id;
 const p=o.props, f=framesById.get(o.id);
 const controls=new Map();
 const actions=[];
 const section=(title,content)=>`<section class="design-section"><h3>${tr(title)}</h3>${content}</section>`;
 const pair=(a,b)=>`<div class="design-pair">${a}${b}</div>`;
 const action=(name,caption,fn,pressed)=> {
  const index=actions.push(fn)-1;
  const state=pressed===undefined?'':` aria-pressed="${pressed}"`;
  return `<button data-act="${index}" title="${tr(name)}" aria-label="${tr(name)}${name==='radius'?' '+caption+' px':''}"${state}>${caption}</button>`;
 };
 const number=(key,label,value,fn,min=-100000,max=100000,step=1,short='')=>{
  controls.set(key,fn);
  return `<label class="design-number"><span>${short||tr(label)}</span><input aria-label="${tr(label)}" type="number" data-edit="${key}" min="${min}" max="${max}" step="${step}" value="${Math.round(value*100)/100}" ${fn?'':'disabled'}></label>`;
 };
 const color=(key,label,value,fn)=>{
  controls.set(key,fn);
  return `<label class="design-color"><input aria-label="${tr(label)}" type="color" data-edit="${key}" value="${safeColor(value)}"><span>${safeColor(value).toUpperCase()}</span></label>`;
 };
 const textField=(key,label,value,fn,id)=>{
  controls.set(key,fn);
  return `<input class="design-line" id="${id}" aria-label="${tr(label)}" data-edit="${key}" value="${esc(value)}">`;
 };
 const slider=(key,label,value,min,max,fn)=>`<label class="design-range"><span>${tr(label)}</span><input type="range" data-edit="${key}" min="${min}" max="${max}" value="${value}"></label>`+
  number(key,label,value,fn,min,max,1,key==='opacity'?'%':'px');
 const enabled=(type,label,body)=>{
  const current=modifier(o,type)?.props,on=current&&current.Enabled!==false;
  controls.set(type,value=>{
   styleNode(o,type,{Enabled:value});
  });
  return `<section class="design-section"><label class="design-switch">${tr(label)}<input aria-controls="settings-${type}" type="checkbox" data-edit="${type}" ${on?'checked':''}></label><div id="settings-${type}" ${on?'':'hidden'}>${body}</div></section>`;
 };
 const mod=type=>modifier(o,type)?.props||defaults(type);
 const stroke=mod('UIStroke'),shadow=mod('UIShadow'),gradient=mod('UIGradient');
 const {value,max}=radiusOf(o);
 const switchLink=`<button class="studio-link">${tr('showStudio')} →</button>`;
 let html=`<div class="visual-name">${classIcon(o.type)}${textField('name','name',o.name,v=>{o.name=v.trim()||o.type},'nameField')}</div>`;
 if(f){
  const move=!f.layout;
  const resize=!f.layout&&!f.cm.UIAspectRatioConstraint&&!f.cm.UISizeConstraint&&p.AutomaticSize==='None'&&n(f.cm.UIScale?.Scale,1)===1;
  // Change only pixel offsets so relative sizes and anchors survive device changes.
  const position=(axis,v)=>{
   const frame=framesById.get(o.id);
   p.Position[axis*2+1]+=v-(axis?frame.y:frame.x);
  };
  const dimension=(axis,v)=>{
   const frame=framesById.get(o.id);
   p.Size[axis*2+1]+=v-(axis?frame.h:frame.w);
  };
  const align=['alignLeft','alignCenter','alignRight','alignTop','alignMiddle','alignBottom'];
  const alignButtons=align.map((label,i)=>{
   const vertical=i>=3;
   const pos=2+(i%3)*6;
   const shape=`<svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><g fill="currentColor" ${vertical?'transform="translate(16 0) rotate(90)"':''}><path d="M${pos} 1v14" stroke="currentColor"/><rect x="${2+i%3}" y="3" width="10" height="4" rx="1"/><rect x="${2+3*(i%3)}" y="9" width="6" height="4" rx="1"/></g></svg>`;
   return action(label,shape,()=>{
    const frame=framesById.get(o.id);
    position(vertical?1:0,(vertical?frame.t:frame.l)+(vertical?frame.ah-frame.h:frame.aw-frame.w)*(i%3)/2);
   });
  }).join('');
  html+=section('placement',
   (move?`<div class="align-group" role="group" aria-label="${tr('alignParent')}">${alignButtons}</div>`:'')+
   pair(number('x','horizontal',f.x,move&&((v)=>position(0,v)),undefined,undefined,1,'X'),
        number('y','vertical',f.y,move&&((v)=>position(1,v)),undefined,undefined,1,'Y'))+
   pair(number('w','width',f.w,resize&&((v)=>dimension(0,v)),1,100000,1,'W'),
        number('h','height',f.h,resize&&((v)=>dimension(1,v)),1,100000,1,'H'))+
   pair(number('rotation','rotation',p.Rotation,v=>p.Rotation=v,-360,360,1,'°'),
        number('z','layerOrder',p.ZIndex,v=>p.ZIndex=v,1,100,1,'Z'))+
   (!move||!resize?`<p class="insert-tip">${tr('layoutLocked')}</p>`:''));
 }
 if(TEXT_TYPES.has(o.type)){
  controls.set('text',v=>p.Text=v);
  controls.set('font',v=>{p.Font=v;delete o.extra.FontFace});
  html+=section('text',
   `<textarea id="designText" rows="2" aria-label="${tr('editText')}" data-edit="text">${esc(p.Text)}</textarea>`+
   pair(`<select data-edit="font" aria-label="${tr('fontFamily')}">${SCHEMA[o.type].props.Font.options.map(font=>`<option ${p.Font===font?'selected':''}>${font}</option>`).join('')}</select>`,
    number('fontSize','textSize',p.TextSize,v=>{p.TextSize=v;p.TextScaled=false},1,100,1,'px'))+
   pair(color('ink','textColor',p.TextColor3,v=>p.TextColor3=v),
   `<div class="text-align" role="group" aria-label="${tr('alignText')}">`+
   ['Left','Center','Right'].map((side,i)=>action('align'+side,
    `<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path stroke="currentColor" stroke-width="1.6" d="M1 3h14M${1+i*3} 8h8M1 13h14"/></svg>`,
    ()=>p.TextXAlignment=side,p.TextXAlignment===side)).join('')+'</div>'));
 }
 if(IMAGE_TYPES.has(o.type))html+=section('imageSource',textField('image','imageSource',p.Image,v=>p.Image=v,'designImage'));
 html+=section('appearance',
  `<div class="range-row">${slider('radius','radius',value,0,max,v=>styleNode(o,'UICorner',{CornerRadius:[0,v]}))}</div>`+
  `<div class="radius-options">`+[0,4,8,16,24].map(v=>action('radius',v+'',()=>styleNode(o,'UICorner',{CornerRadius:[0,v]}))).join('')+
  action('pill',tr('pill'),()=>styleNode(o,'UICorner',{CornerRadius:[.5,0]}))+'</div>'+
  `<div class="fill-row"><span>${tr('fill')}</span>`+
  color('fill','fill',p.BackgroundColor3,v=>{p.BackgroundColor3=v;if(p.BackgroundTransparency===1)p.BackgroundTransparency=0})+'</div>'+
  `<div class="range-row">${slider('opacity','opacity',Math.round((1-p.BackgroundTransparency)*100),0,100,v=>p.BackgroundTransparency=1-v/100)}</div>`);
 html+=enabled('UIStroke','outlineShape',pair(
   color('stroke','outlineShape',stroke.Color,v=>styleNode(o,'UIStroke',{Color:v})),
   number('weight','lineWidth',stroke.Thickness,v=>styleNode(o,'UIStroke',{Thickness:v}),0,30,.5,'px')));
 html+=enabled('UIShadow','shadowShape',pair(
   color('shadow','shadowShape',shadow.Color,v=>styleNode(o,'UIShadow',{Color:v})),
   number('blur','blurSize',shadow.BlurRadius[1],v=>styleNode(o,'UIShadow',{BlurRadius:[0,v]}),0,200))+
   pair(number('shadowY','shadowY',shadow.Offset[3],v=>styleNode(o,'UIShadow',{Offset:[...shadow.Offset.slice(0,3),v]}),-500,500,1,'Y'),
   number('shadowOpacity','opacity',Math.round((1-shadow.Transparency)*100),v=>styleNode(o,'UIShadow',{Transparency:1-v/100}),0,100,1,'%')));
 html+=enabled('UIGradient','gradientShape',pair(...['gradientStart','gradientEnd'].map((k,i)=>
  color(k,k,gradient.Color[i],v=>{const colors=[...mod('UIGradient').Color];colors[i]=v;styleNode(o,'UIGradient',{Color:colors})})))+
  number('angle','rotation',gradient.Rotation,v=>styleNode(o,'UIGradient',{Rotation:v}),-360,360));
 controls.set('visible',v=>p.Visible=v);
 html+=`<label class="design-switch visibility">${tr('visibleShape')}<input type="checkbox" data-edit="visible" ${p.Visible?'checked':''}></label>`;
 html+=switchLink+fxInspectorHTML(o);
 panel.innerHTML=html;
 panel.scrollTop=oldScroll;
 panel.querySelector('.studio-link').onclick=()=>{$('studioMode').click();$('studioMode').focus()};
 for(const el of panel.querySelectorAll('[data-edit]')){
  const key=el.dataset.edit;
  el.name=key;
  el.autocomplete='off';
  let editing=false;
  el.oninput=()=>{
   if(el.type==='number'&&(!el.value||!el.validity.valid))return;
   if(!editing){checkpoint();editing=true}
   const v=el.type==='checkbox'?el.checked:el.type==='number'||el.type==='range'?+el.value:el.value;
   controls.get(key)(v);
   if(el.type==='number')el.dataset.lastValid=el.value;
   if(key==='name')renderTree();
   renderStage();
   updateStatus();
   if(el.type==='color')el.nextElementSibling.textContent=v.toUpperCase();
   if(el.type==='checkbox'){
    designInspector();
    panel.querySelector('[data-edit="'+key+'"]')?.focus({preventScroll:true});
   }else{
    syncRadius(o);
    for(const input of panel.querySelectorAll('[data-edit="opacity"]')){
     if(input!==el)input.value=Math.round((1-p.BackgroundTransparency)*100);
    }
    const frame=framesById.get(o.id);
    if(frame)for(const axis of ['x','y','w','h']){
     const field=panel.querySelector('[data-edit="'+axis+'"]');
     if(field&&field!==el)field.value=Math.round(frame[axis]*100)/100;
    }
   }
   save();
  };
  el.onchange=()=>{editing=false};
  el.onblur=()=>{
   editing=false;
   if(el.type==='number'&&el.isConnected&&(!el.value||!el.validity.valid))el.value=el.dataset.lastValid??el.defaultValue;
   if(key==='name')el.value=o.name;
  };
 }
 panel.querySelectorAll('[data-act]').forEach(button=>{
  button.onclick=()=>{
   change(actions[button.dataset.act]);
   panel.querySelector('[data-act="'+button.dataset.act+'"]')?.focus({preventScroll:true});
  };
 });
 bindFxInspector(o);
}
