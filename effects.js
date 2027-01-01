"use strict";
// Effect presets are data rather than executable project-supplied scripts.
const FX_PRESETS=[
 {id:'buttonResponse',cat:'操作',name:'ボタン反応セット',english:'Button Response',desc:'ホバーで拡大、クリックで縮む人気の組み合わせ',icon:'✦',group:'scale',trigger:'Hover + Press',duration:.16,strength:7,min:1,max:35,unit:'%',easing:'Quad'},
 {id:'hoverScale',cat:'操作',name:'ホバー拡大',english:'Hover Scale',desc:'マウスを乗せると滑らかに拡大',icon:'↗',group:'scale',trigger:'Hover',duration:.18,strength:6,min:1,max:35,unit:'%',easing:'Quad'},
 {id:'pressScale',cat:'操作',name:'クリック縮小',english:'Press Scale',desc:'押すと縮み、離すと戻る',icon:'⊙',group:'scale',trigger:'Press',duration:.12,strength:8,min:1,max:45,unit:'%',easing:'Quad'},
 {id:'hoverColor',cat:'操作',name:'ホバー色変化',english:'Hover Color',desc:'マウスを乗せると指定した色へ変化',icon:'◐',group:'color',trigger:'Hover',duration:.18,color:'#a49bff',easing:'Quad'},
 {id:'ripple',cat:'操作',name:'波紋リップル',english:'Click Ripple',desc:'クリック位置から柔らかい光の波紋',icon:'◎',group:'ripple',trigger:'Press',duration:.55,strength:45,min:10,max:90,unit:'%',color:'#ffffff',easing:'Quad'},
 {id:'fadeIn',cat:'登場',name:'フェードイン',english:'Fade In',desc:'UIを透明から滑らかに表示',icon:'◌',group:'opacity',trigger:'On load',duration:.55,easing:'Quad'},
 {id:'slideUp',cat:'登場',name:'スライドアップ',english:'Slide Up',desc:'下から浮かび上がるように登場',icon:'↑',group:'position',trigger:'On load',duration:.45,strength:35,min:4,max:240,unit:'px',easing:'Quart'},
 {id:'slideLeft',cat:'登場',name:'スライドイン',english:'Slide In',desc:'右から左へ滑り込んで登場',icon:'←',group:'position',trigger:'On load',duration:.45,strength:45,min:4,max:240,unit:'px',easing:'Quart'},
 {id:'popIn',cat:'登場',name:'バウンス登場',english:'Pop In',desc:'小さく始まり、弾むように拡大',icon:'✦',group:'scale',trigger:'On load',duration:.4,strength:35,min:5,max:90,unit:'%',easing:'Back'},
 {id:'pulse',cat:'ループ',name:'パルス',english:'Pulse',desc:'一定周期で拡大・縮小を繰り返す',icon:'◉',group:'scale',trigger:'Loop',duration:.9,strength:6,min:1,max:40,unit:'%',easing:'Sine'},
 {id:'float',cat:'ループ',name:'ふわふわ浮遊',english:'Float',desc:'上下にゆっくり動き続ける',icon:'≈',group:'position',trigger:'Loop',duration:1.3,strength:9,min:1,max:80,unit:'px',easing:'Sine'},
 {id:'spin',cat:'ループ',name:'回転',english:'Spin',desc:'ローディングやアイコンを360°回転',icon:'⟳',group:'rotation',trigger:'Loop',duration:2.5,easing:'Linear'},
 {id:'wobble',cat:'ループ',name:'ゆらゆら',english:'Wobble',desc:'左右に傾いて戻るアニメーション',icon:'∿',group:'rotation',trigger:'Loop',duration:.7,strength:5,min:1,max:30,unit:'°',easing:'Sine'},
 {id:'glow',cat:'ループ',name:'発光パルス',english:'Glow Pulse',desc:'輪郭の光が弱くなったり強くなったり',icon:'✧',group:'glow',trigger:'Loop',duration:1.1,strength:4,min:1,max:12,unit:'px',color:'#9c8cff',easing:'Sine'},
 {id:'shine',cat:'ループ',name:'シャイン',english:'Shine Sweep',desc:'UI表面を斜めの光が横切る',icon:'◈',group:'shine',trigger:'Loop',duration:2.2,strength:35,min:10,max:80,unit:'%',color:'#ffffff',easing:'Linear'},
 {id:'round',cat:'装飾',name:'ピル型の角丸',english:'Pill Corner',desc:'ボタンを丸みのあるピル型に',icon:'▰',static:true},
 {id:'softShadow',cat:'装飾',name:'ソフトシャドウ',english:'Soft Shadow',desc:'柔らかなドロップシャドウで奥行き',icon:'◩',static:true},
 {id:'neon',cat:'装飾',name:'ネオンアウトライン',english:'Neon Outline',desc:'紫の輪郭と淡い外側の光',icon:'◇',static:true},
 {id:'blueGradient',cat:'装飾',name:'ブルーグラデーション',english:'Blue Gradient',desc:'青紫からシアンのグラデーション',icon:'◩',static:true},
 {id:'glass',cat:'装飾',name:'ガラスパネル',english:'Glass Panel',desc:'半透明・角丸・細い縁の組み合わせ',icon:'▣',static:true},
 {id:'gold',cat:'装飾',name:'ゴールド仕上げ',english:'Gold Accent',desc:'金色のグラデーションと縁取り',icon:'◆',static:true}
];
const FX_BY_ID=Object.fromEntries(FX_PRESETS.map(x=>[x.id,x]));
const FX_EASINGS=['Linear','Sine','Quad','Cubic','Quart','Quint','Back','Bounce','Elastic','Circular','Exponential'];
const FX_CSS_EASING={Linear:'linear',Sine:'ease-in-out',Quad:'cubic-bezier(.25,.46,.45,.94)',Cubic:'cubic-bezier(.22,.61,.36,1)',Quart:'cubic-bezier(.165,.84,.44,1)',Quint:'cubic-bezier(.23,1,.32,1)',Back:'cubic-bezier(.18,.89,.32,1.35)',Bounce:'cubic-bezier(.2,.8,.3,1)',Elastic:'cubic-bezier(.2,.8,.2,1.3)',Circular:'cubic-bezier(.1,.7,.2,1)',Exponential:'cubic-bezier(.19,1,.22,1)'};
function fxNormalize(list){
 if(!Array.isArray(list))return [];
 const accepted=[];
 for(const raw of list.slice(0,50)){
  if(!Object.hasOwn(FX_BY_ID,raw?.preset))continue;let p=FX_BY_ID[raw.preset];if(p.static)continue;
  let fx={preset:p.id,enabled:raw.enabled!==false,duration:clamp(n(raw.duration,p.duration),.06,20),delay:clamp(n(raw.delay,0),0,10),easing:FX_EASINGS.includes(raw.easing)?raw.easing:p.easing};
  if(p.strength!==undefined)fx.strength=clamp(n(raw.strength,p.strength),p.min,p.max);
  if(p.color)fx.color=/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color:p.color;
  const index=accepted.findIndex(a=>FX_BY_ID[a.preset].group===p.group);
  if(index>=0)accepted.splice(index,1);accepted.push(fx);
 }
 return accepted;
}
function defaultFx(preset){return fxNormalize([{preset}])[0]}
function selectedGui(){let o=active();while(o&&!isGui(o.type))o=get(o.parent);return o}
function putModifier(o,type,props){let node=childOf(o.id).find(c=>c.type===type);if(!node){node=make(type,type,o.id,props);project.nodes.push(node)}else Object.assign(node.props,clone(props));return node}
function applyStatic(o,id){
 const put=(t,p)=>putModifier(o,t,p);
 const stroke=(c,t=1,tr=0)=>put('UIStroke',{Color:c,Thickness:t,Transparency:tr,Enabled:true,ApplyStrokeMode:'Border'});
 const corner=(s,x)=>put('UICorner',{CornerRadius:[s,x]});
 const gradient=(a,b,r)=>put('UIGradient',{Color:[a,b],Transparency:[0,0],Rotation:r,Enabled:true});
 const shadow=(c,blur,offset,tr)=>put('UIShadow',{Color:c,BlurRadius:[0,blur],Offset:[0,0,0,offset],Transparency:tr,Enabled:true,Mode:'Shape',Inset:false});
 switch(id){
 case 'round':corner(.5,0);break;
 case 'softShadow':shadow('#000000',16,8,.48);break;
 case 'neon':stroke('#a995ff',2,0);shadow('#8f6dff',22,0,.35);break;
 case 'blueGradient':o.props.BackgroundColor3='#ffffff';o.props.BackgroundTransparency=0;gradient('#6258e9','#24c6db',30);break;
 case 'glass':o.props.BackgroundColor3='#b3d7ff';o.props.BackgroundTransparency=.78;corner(0,14);stroke('#dbeaff',1,.4);put('UIBlur',{Enabled:true,Strength:'Medium',Color:'#ffffff',Transparency:.85});break;
 case 'gold':o.props.BackgroundColor3='#ffffff';o.props.BackgroundTransparency=0;gradient('#fff0aa','#c4822c',60);stroke('#ffe8a1',1,.15);break;
 }
}
function addFx(o,id){
 const p=FX_BY_ID[id];if(!o||!isGui(o.type)||!p){toast('先にキャンバスでGUI要素を選択してください');return false;}
 let replaced='';
 change(()=>{selected=o.id;collapsed.delete(o.id);if(p.static)applyStatic(o,id);else{let previous=(o.effects||[]).find(f=>FX_BY_ID[f.preset]?.group===p.group);if(previous&&previous.preset!==id)replaced=FX_BY_ID[previous.preset].name;o.effects=fxNormalize([...(o.effects||[]),{preset:id}]);} });
 toast(p.name+' を追加しました'+(replaced?'（'+replaced+'を置換）':''));
 return true;
}
function fxIcon(p){return '<span class="fx-glyph">'+esc(p.icon)+'</span>'}
function fxGallery(){
 const original=selectedGui();
 let candidates=project.nodes.filter(o=>isGui(o.type)),targetId=original?.id||candidates[0]?.id||'',filter='すべて',query='';
 modal('アニメーション・エフェクト','プリセットを選ぶだけで、選択したGUIに動きや装飾を追加できます。','<div class="fx-target-row"><div class="fx-target"><span class="fx-label">適用先</span><select id="fxTarget" aria-label="適用先">'+(candidates.length?candidates.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===targetId?'selected':'')+'>'+esc(o.name)+' · '+esc(o.type)+'</option>').join(''):'<option value="">GUI要素を追加してください</option>')+'</select></div><div class="search fx-search"><span>⌕</span><input id="fxSearch" placeholder="エフェクトを検索..." aria-label="エフェクト検索"></div></div><div class="fx-tabs" id="fxTabs"></div><div class="fx-gallery-grid" id="fxGalleryGrid"></div><p class="fx-footnote">同じプロパティを動かすアニメーションは置き換えます。別の種類は組み合わせ可能です。</p>');
 const renderGallery=()=>{
  $('fxTabs').innerHTML=['すべて','操作','登場','ループ','装飾'].map(c=>'<button data-fx-tab="'+c+'" class="'+(c===filter?'active':'')+'">'+c+'</button>').join('');
  $('fxTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.fxTab;renderGallery()});
  let existing=get(targetId)?.effects||[];
  let items=FX_PRESETS.filter(p=>(filter==='すべて'||p.cat===filter)&&(!query||[p.name,p.english,p.desc].join(' ').toLowerCase().includes(query)));
  $('fxGalleryGrid').innerHTML=items.map(p=>'<article class="fx-gallery-card"><div class="fx-gallery-visual fx-visual-'+p.id+'"><div class="fx-demo-object"><span>'+esc(p.icon)+'</span></div><span class="fx-trigger-tag">'+esc(p.static?'STATIC':p.trigger)+'</span></div><div class="fx-gallery-info"><div><strong>'+esc(p.name)+'</strong><small>'+esc(p.desc)+'</small></div><button class="fx-add" data-fx-add="'+p.id+'" '+(!targetId||existing.some(f=>f.preset===p.id)?'disabled':'')+' title="'+esc(p.name)+'を追加">'+(existing.some(f=>f.preset===p.id)?'✓ 適用済み':'＋ 追加')+'</button></div></article>').join('')||'<div class="inspector-empty">一致するプリセットがありません</div>';
  $('fxGalleryGrid').querySelectorAll('[data-fx-add]').forEach(b=>b.onclick=()=>{const id=b.dataset.fxAdd,o=get(targetId);if(addFx(o,id)){closeModal();if(!FX_BY_ID[id].static)requestAnimationFrame(()=>demoFx(o,id));}});
 };
 $('fxTarget').onchange=e=>{targetId=e.target.value;renderGallery()};$('fxSearch').oninput=e=>{query=e.target.value.trim().toLowerCase();renderGallery()};renderGallery();
}
function fxInspectorHTML(o){
 if(!isGui(o.type))return '';
 let list=o.effects||[];
 const body=list.map(f=>{
  let p=FX_BY_ID[f.preset];if(!p)return '';
  const numberField=(k,label,val,min,max,step)=>'<label class="fx-field"><span>'+label+'</span><input type="number" data-fx-field="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+esc(val)+'"></label>';
  return '<details class="fx-applied-card" data-fx-preset="'+p.id+'" open><summary>'+fxIcon(p)+'<span class="fx-applied-title">'+esc(p.name)+'<small>'+esc(p.trigger)+'</small></span><span class="fx-enabled-status '+(f.enabled?'on':'')+'">'+(f.enabled?'ON':'OFF')+'</span></summary><div class="fx-settings"><div class="fx-controls"><label class="fx-toggle"><input type="checkbox" data-fx-field="enabled" '+(f.enabled?'checked':'')+'> 有効</label><button data-fx-demo="'+p.id+'" title="動きをテスト">▶ 再生</button><button data-fx-remove="'+p.id+'" title="削除" class="danger">×</button></div><div class="fx-fields">'+numberField('duration','時間 (秒)',f.duration,.06,20,.05)+numberField('delay','遅延 (秒)',f.delay,0,10,.05)+(p.strength!==undefined?numberField('strength','強さ ('+p.unit+')',f.strength,p.min,p.max,1):'')+(p.color?'<label class="fx-field"><span>色</span><input type="color" data-fx-field="color" value="'+esc(f.color)+'"></label>':'')+'<label class="fx-field fx-field-wide"><span>イージング</span><select data-fx-field="easing">'+FX_EASINGS.map(v=>'<option '+(v===f.easing?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div></div></details>'
 }).join('');
 return '<div class="fx-inspector"><div class="fx-inspector-head"><div><span class="fx-inspector-icon">✦</span> アニメーション<span class="badge">'+list.length+'</span></div><button id="fxInspectorAdd" title="プリセットを選ぶ">＋</button></div>'+(body||'<p class="fx-empty-text">動きのプリセットを選択して追加できます。</p>')+'<button id="fxInspectorGallery" class="fx-inspector-add">✦ プリセットから追加</button>'+(list.length?'<button id="fxTryAll" class="fx-try-all">▶ 全ての動きをテスト</button>':'')+'</div>';
}
function bindFxInspector(o){
 const add=$('fxInspectorAdd');if(!add)return;
 add.onclick=fxGallery;$('fxInspectorGallery').onclick=fxGallery;
 if($('fxTryAll'))$('fxTryAll').onclick=()=>demoFx(o);
 $('inspector').querySelectorAll('[data-fx-preset]').forEach(card=>{
  const id=card.dataset.fxPreset;
  card.querySelector('[data-fx-remove]').onclick=()=>{change(()=>{o.effects=(o.effects||[]).filter(f=>f.preset!==id)});toast('アニメーションを削除しました')};
  card.querySelector('[data-fx-demo]').onclick=()=>demoFx(o,id);
  card.querySelectorAll('[data-fx-field]').forEach(input=>input.onchange=()=>{let k=input.dataset.fxField;let value=k==='enabled'?input.checked:['duration','delay','strength'].includes(k)?n(input.value):input.value;change(()=>{o.effects=fxNormalize((o.effects||[]).map(f=>f.preset===id?{...f,[k]:value}:f))},{tree:k==='enabled',inspect:true})})
 });
}
// Browser playback. Individual transform properties allow an independent
// translation, rotation, and scale on the same object.
const FX_WEB_STATE=new WeakMap();
function fxAnim(el,frames,fx,opts={}){
 if(typeof el.animate!=='function')return null;
 try{return el.animate(frames,{duration:fx.duration*1000,delay:fx.delay*1000,easing:FX_CSS_EASING[fx.easing]||'ease-out',fill:'both',...opts})}catch{return el.animate(frames,{duration:fx.duration*1000,delay:fx.delay*1000,easing:'ease-out',...opts})}
}
function fxOverlay(el,cls){let wrap=document.createElement('div');wrap.className='fx-overlay '+cls;el.append(wrap);return wrap}
function fxRipple(el,fx,event){
 const wrap=fxOverlay(el,'fx-ripple-wrap'),circle=document.createElement('i'),rect=el.getBoundingClientRect(),fractionX=event?clamp((event.clientX-rect.left)/Math.max(1,rect.width),0,1):.5,fractionY=event?clamp((event.clientY-rect.top)/Math.max(1,rect.height),0,1):.5;
 const size=Math.max(el.offsetWidth,el.offsetHeight)*2.5;
 circle.style.cssText='width:'+size+'px;height:'+size+'px;left:'+(fractionX*100)+'%;top:'+(fractionY*100)+'%;background:'+safeColor(fx.color)+';';wrap.append(circle);
 let a=fxAnim(circle,[{scale:'0',opacity:fx.strength/100},{scale:'1',opacity:0}],fx);
 if(a)a.finished.then(()=>wrap.remove()).catch(()=>wrap.remove());else wrap.remove();
}
function fxPlayback(el,o,fx,mode='preview'){
 const id=fx.preset,d=fx.duration,s=fx.strength||0,loop=mode==='preview'?Infinity:2,manual=mode==='demo';
 const animate=(frames,opts={})=>fxAnim(el,frames,fx,{...(manual?{fill:'none'}:{}),...opts});
 switch(id){
 case 'buttonResponse':{
  const up=1+s/100,down=1-s/100;
  if(manual){animate([{scale:'1'},{scale:String(up),offset:.3},{scale:String(down),offset:.6},{scale:'1'}],{duration:d*3000});break}
  let hovered=false,pressed=false,previous=null;
  const update=()=>{let current=getComputedStyle(el).scale||'1';if(previous)previous.cancel();previous=animate([{scale:current==='none'?'1':current},{scale:String(pressed?down:hovered?up:1)}],{fill:'forwards'})};
  el.addEventListener('pointerenter',()=>{hovered=true;update()});el.addEventListener('pointerleave',()=>{hovered=false;update()});
  el.addEventListener('pointerdown',e=>{if(e.button!==0)return;pressed=true;update();const release=()=>{pressed=false;update()};window.addEventListener('pointerup',release,{once:true});window.addEventListener('pointercancel',release,{once:true})});
  break;
 }
 case 'hoverScale':case 'pressScale':{
  let scaleTo=id==='hoverScale'?1+s/100:1-s/100;
  if(manual){animate([{scale:'1'},{scale:String(scaleTo),offset:.45},{scale:'1'}],{duration:d*2000});break}
  let previous=null;const apply=target=>{const current=getComputedStyle(el).scale||'1';if(previous)previous.cancel();previous=animate([{scale:current==='none'?'1':current},{scale:String(target)}],{fill:'forwards'})};
  if(id==='hoverScale'){el.addEventListener('pointerenter',()=>apply(scaleTo));el.addEventListener('pointerleave',()=>apply(1));}
  else{el.addEventListener('pointerdown',e=>{if(e.button===0){apply(scaleTo);const up=()=>apply(1);window.addEventListener('pointerup',up,{once:true});window.addEventListener('pointercancel',up,{once:true})}})}
  break;
 }
 case 'hoverColor':{
  const start=getComputedStyle(el).backgroundColor,goal=rgba(fx.color,o.props.BackgroundTransparency);let previous=null,filterBase=el.style.backgroundImage;
  // Preserve gradient-backed backgrounds while letting the color overlay tint.
  let overlay=fxOverlay(el,'fx-hover-tint');overlay.style.background=goal;overlay.style.opacity='0';el.prepend(overlay);
  const apply=v=>{let current=getComputedStyle(overlay).opacity;if(previous)previous.cancel();previous=fxAnim(overlay,[{opacity:current},{opacity:String(v)}],fx,{fill:'forwards'})};
  if(manual){let a=fxAnim(overlay,[{opacity:0},{opacity:1,offset:.45},{opacity:0}],fx,{duration:d*2000,fill:'none'});a?.finished.then(()=>overlay.remove()).catch(()=>overlay.remove())}else{el.addEventListener('pointerenter',()=>apply(1));el.addEventListener('pointerleave',()=>apply(0));}
  break;
 }
 case 'ripple':if(manual)fxRipple(el,fx);else el.addEventListener('pointerdown',e=>{if(e.button===0)fxRipple(el,fx,e)});break;
 case 'fadeIn':{let opacity=n(getComputedStyle(el).opacity,1);animate([{opacity:0},{opacity}]);break;}
 case 'slideUp':animate([{translate:'0 '+s+'px'},{translate:'0 0'}]);break;
 case 'slideLeft':animate([{translate:s+'px 0'},{translate:'0 0'}]);break;
 case 'popIn':animate([{scale:String(1-s/100)},{scale:'1'}]);break;
 case 'pulse':animate([{scale:'1'},{scale:String(1+s/100)}],{iterations:loop===Infinity?Infinity:4,direction:'alternate'});break;
 case 'float':animate([{translate:'0 0'},{translate:'0 -'+s+'px'}],{iterations:loop===Infinity?Infinity:4,direction:'alternate'});break;
 case 'spin':animate([{rotate:'0deg'},{rotate:'360deg'}],{iterations:loop});break;
 case 'wobble':animate([{rotate:'-'+s+'deg'},{rotate:s+'deg'}],{iterations:loop===Infinity?Infinity:4,direction:'alternate'});break;
 case 'glow':{
  const glow=fxOverlay(el,'fx-glow-overlay');glow.style.border='1px solid '+safeColor(fx.color);
  const a=fxAnim(glow,[{boxShadow:'0 0 0 1px '+rgba(fx.color,.75)+', 0 0 '+s+'px '+rgba(fx.color,.65),opacity:.4},{boxShadow:'0 0 0 '+s+'px '+rgba(fx.color,.25)+', 0 0 '+s*4+'px '+rgba(fx.color,.2),opacity:1}],fx,{iterations:loop===Infinity?Infinity:4,direction:'alternate'});
  if(manual)a?.finished.then(()=>glow.remove()).catch(()=>glow.remove());break;
 }
 case 'shine':{
  const wrap=fxOverlay(el,'fx-shine-wrap'),sheen=document.createElement('i');sheen.style.background='linear-gradient(100deg,transparent,'+rgba(fx.color,1-s/100)+',transparent)';wrap.append(sheen);
  let a=fxAnim(sheen,[{translate:'-160% 0'},{translate:'260% 0'}],fx,{iterations:loop});if(manual)a?.finished.then(()=>wrap.remove()).catch(()=>wrap.remove());break;
 }
 }
}
function startPreviewFx(el,o){for(const fx of fxNormalize(o.effects).filter(x=>x.enabled))fxPlayback(el,o,fx)}
function demoFx(o,id){
 if(!o)return;renderStage();const el=document.querySelector('[data-gui="'+o.id+'"]');if(!el){toast('このGUIは現在表示されていません');return;}
 let list=fxNormalize(o.effects).filter(f=>id?f.preset===id:f.enabled);if(!list.length){toast('有効なアニメーションがありません');return;}
 for(const fx of list)fxPlayback(el,o,fx,'demo');if($('selectionOverlay'))$('selectionOverlay').style.visibility='hidden';
 const duration=Math.max(...list.map(f=>f.delay+f.duration*(FX_BY_ID[f.preset].cat==='ループ'?4:f.preset==='buttonResponse'?3:2)));
 let token=Symbol();FX_WEB_STATE.set(el,token);setTimeout(()=>{if(FX_WEB_STATE.get(el)===token&&$('selectionOverlay')){$('selectionOverlay').style.visibility='';renderSelection()}},Math.min(duration*1000+150,85000));
}
// Each GUI receives a self-contained LocalScript. No project text is evaluated
// in the browser, and only the known preset data can generate script code.
function fxSource(o){
 const effects=fxNormalize(o.effects).filter(x=>x.enabled);
 if(!effects.length)return '';
 const lines=[
 '-- Blox Canvas — generated animation presets',
 'local gui = script.Parent',
 'local TweenService = game:GetService("TweenService")',
 'local UserInputService = game:GetService("UserInputService")',
 'if not gui:IsA("GuiObject") then return end',
 'local function tween(obj, time, style, direction, goals, delay, repeats, reverses)',
 '    local anim = TweenService:Create(obj, TweenInfo.new(time, style, direction, repeats or 0, reverses or false, delay or 0), goals)',
 '    anim:Play()',
 '    return anim',
 'end',
 'local function uiScale()',
 '    local scale = gui:FindFirstChildOfClass("UIScale")',
 '    if not scale then',
 '        scale = Instance.new("UIScale")',
 '        scale.Name = "BloxCanvasScale"',
 '        scale.Parent = gui',
 '    end',
 '    return scale',
 'end',
 'local function isPress(input)',
 '    return input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch',
 'end',
 'local function makeOverlay(name)',
 '    local layer = Instance.new("Frame")',
 '    layer.Name = name',
 '    layer.Size = UDim2.fromScale(1, 1)',
 '    layer.BackgroundTransparency = 1',
 '    layer.BorderSizePixel = 0',
 '    layer.Active = false',
 '    layer.Selectable = false',
 '    layer.ZIndex = gui.ZIndex + 1',
 '    layer.ClipsDescendants = true',
 '    layer.Parent = gui',
 '    return layer',
 'end',
 ];
 const call=(obj,t,e,di,goal,delay,repeat=0,reverse=false)=>'tween('+obj+', '+t+', Enum.EasingStyle.'+e+', Enum.EasingDirection.'+di+', '+goal+', '+delay+', '+repeat+', '+reverse+')';
 for(const f of effects){
  const id=f.preset,p=FX_BY_ID[id],t=fnum(f.duration),delay=fnum(f.delay),e=f.easing,s=f.strength||0,c=f.color?colorLua(f.color):'Color3.new(1, 1, 1)';
  const T=(obj,goal,repeat=0,reverse=false,di='Out')=>call(obj,t,e,di,goal,delay,repeat,reverse);
  lines.push('', '-- '+p.english,'do');
  let body=[];
  switch(id){
   case 'buttonResponse':
     body=['local scale = uiScale()','local base = scale.Scale','local hovered = false','local down','local motion','local function update()','    if motion then motion:Cancel() end','    local factor = down and '+fnum(1-s/100)+' or (hovered and '+fnum(1+s/100)+' or 1)','    motion = '+T('scale','{Scale = base * factor}'),'end','gui.MouseEnter:Connect(function() hovered = true; update() end)','gui.MouseLeave:Connect(function() hovered = false; update() end)','gui.SelectionGained:Connect(function() hovered = true; update() end)','gui.SelectionLost:Connect(function() hovered = false; update() end)','gui.InputBegan:Connect(function(input)','    if not down and isPress(input) then down = input; update() end','end)','UserInputService.InputEnded:Connect(function(input)','    if down and (input == down or (input.UserInputType == Enum.UserInputType.MouseButton1 and down.UserInputType == input.UserInputType)) then down = nil; update() end','end)'];break;
   case 'hoverScale':
     body=['local scale = uiScale()','local base = scale.Scale','local motion','local function setScale(value)','    if motion then motion:Cancel() end','    motion = '+T('scale','{Scale = value}'),'end','gui.MouseEnter:Connect(function() setScale(base * '+fnum(1+s/100)+') end)','gui.MouseLeave:Connect(function() setScale(base) end)','gui.SelectionGained:Connect(function() setScale(base * '+fnum(1+s/100)+') end)','gui.SelectionLost:Connect(function() setScale(base) end)'];break;
   case 'pressScale':
     body=['local scale = uiScale()','local base = scale.Scale','local motion','local down','local function setScale(value)','    if motion then motion:Cancel() end','    motion = '+T('scale','{Scale = value}'),'end','gui.InputBegan:Connect(function(input)','    if not down and isPress(input) then','        down = input','        setScale(base * '+fnum(1-s/100)+')','    end','end)','UserInputService.InputEnded:Connect(function(input)','    if down and (input == down or (input.UserInputType == Enum.UserInputType.MouseButton1 and down.UserInputType == input.UserInputType)) then','        down = nil','        setScale(base)','    end','end)','gui.MouseLeave:Connect(function()','    if down and down.UserInputType == Enum.UserInputType.MouseButton1 then down = nil; setScale(base) end','end)'];break;
   case 'hoverColor':
     body=['local base = gui.BackgroundColor3','local motion','local function setColor(value)','    if motion then motion:Cancel() end','    motion = '+T('gui','{BackgroundColor3 = value}'),'end','gui.MouseEnter:Connect(function() setColor('+c+') end)','gui.MouseLeave:Connect(function() setColor(base) end)','gui.SelectionGained:Connect(function() setColor('+c+') end)','gui.SelectionLost:Connect(function() setColor(base) end)'];break;
   case 'ripple':
     body=['local overlay = makeOverlay("BloxCanvasRipple")','gui.InputBegan:Connect(function(input)','    if not isPress(input) then return end','    local circle = Instance.new("Frame")','    circle.Name = "Ripple"','    circle.AnchorPoint = Vector2.new(0.5, 0.5)','    local pos = input.Position','    local origin = gui.AbsolutePosition','    circle.Position = UDim2.fromOffset(math.clamp(pos.X - origin.X, 0, gui.AbsoluteSize.X), math.clamp(pos.Y - origin.Y, 0, gui.AbsoluteSize.Y))','    circle.Size = UDim2.fromOffset(0, 0)','    circle.BackgroundColor3 = '+c,'    circle.BackgroundTransparency = '+fnum(1-s/100),'    circle.BorderSizePixel = 0','    circle.ZIndex = overlay.ZIndex + 1','    circle.Active = false','    local corner = Instance.new("UICorner")','    corner.CornerRadius = UDim.new(0.5, 0)','    corner.Parent = circle','    circle.Parent = overlay','    local size = math.max(gui.AbsoluteSize.X, gui.AbsoluteSize.Y) * 2.5','    local motion = '+T('circle','{Size = UDim2.fromOffset(size, size), BackgroundTransparency = 1}'),'    motion.Completed:Once(function() circle:Destroy() end)','end)'];break;
   case 'fadeIn':
     body=['local targets = {gui}','if not gui:IsA("CanvasGroup") then','    for _, item in gui:GetDescendants() do','        if item:IsA("GuiObject") or item:IsA("UIStroke") then table.insert(targets, item) end','    end','end','for _, item in targets do','    local goals = {}','    if item:IsA("CanvasGroup") then','        goals.GroupTransparency = item.GroupTransparency','        item.GroupTransparency = 1','    elseif item:IsA("GuiObject") then','        goals.BackgroundTransparency = item.BackgroundTransparency','        item.BackgroundTransparency = 1','        if item:IsA("TextLabel") or item:IsA("TextButton") or item:IsA("TextBox") then','            goals.TextTransparency = item.TextTransparency','            goals.TextStrokeTransparency = item.TextStrokeTransparency','            item.TextTransparency = 1','            item.TextStrokeTransparency = 1','        end','        if item:IsA("ImageLabel") or item:IsA("ImageButton") or item:IsA("ViewportFrame") then','            goals.ImageTransparency = item.ImageTransparency','            item.ImageTransparency = 1','        end','    elseif item:IsA("UIStroke") then','        goals.Transparency = item.Transparency','        item.Transparency = 1','    end','    if next(goals) then '+T('item','goals')+' end','end'];break;
   case 'slideUp':case 'slideLeft':
     body=['local base = gui.Position','gui.Position = base + UDim2.fromOffset('+(id==='slideLeft'?fnum(s)+', 0':'0, '+fnum(s))+')',T('gui','{Position = base}')];break;
   case 'popIn':
     body=['local scale = uiScale()','local base = scale.Scale','scale.Scale = base * '+fnum(1-s/100),T('scale','{Scale = base}')];break;
   case 'pulse':
     body=['local scale = uiScale()','local base = scale.Scale',T('scale','{Scale = base * '+fnum(1+s/100)+'}',-1,true,'InOut')];break;
   case 'float':
     body=['local base = gui.Position',T('gui','{Position = base + UDim2.fromOffset(0, -'+fnum(s)+')}',-1,true,'InOut')];break;
   case 'spin':
     body=['local base = gui.Rotation',T('gui','{Rotation = base + 360}',-1,false,'InOut')];break;
   case 'wobble':
     body=['local base = gui.Rotation','gui.Rotation = base - '+fnum(s),T('gui','{Rotation = base + '+fnum(s)+'}',-1,true,'InOut')];break;
   case 'glow':
     body=['local stroke = Instance.new("UIStroke")','stroke.Name = "BloxCanvasGlow"','stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border','stroke.Color = '+c,'stroke.Thickness = 1','stroke.Transparency = 0.75','stroke.Parent = gui',T('stroke','{Thickness = '+fnum(s)+', Transparency = 0.15}',-1,true,'InOut')];break;
   case 'shine':
     body=['local overlay = makeOverlay("BloxCanvasShine")','local shine = Instance.new("Frame")','shine.Name = "Sweep"','shine.Size = UDim2.fromScale(1, 1)','shine.BackgroundColor3 = '+c,'shine.BackgroundTransparency = 0','shine.BorderSizePixel = 0','shine.Active = false','shine.ZIndex = overlay.ZIndex + 1','shine.Parent = overlay','local gradient = Instance.new("UIGradient")','gradient.Rotation = 25','gradient.Transparency = NumberSequence.new({NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(0.4, 1), NumberSequenceKeypoint.new(0.5, '+fnum(1-s/100)+'), NumberSequenceKeypoint.new(0.6, 1), NumberSequenceKeypoint.new(1, 1)})','gradient.Offset = Vector2.new(-1.4, 0)','gradient.Parent = shine',T('gradient','{Offset = Vector2.new(1.4, 0)}',-1,false,'InOut')];break;
  }
  lines.push(...body.map(s=>'    '+s),'end');
 }
 return lines.join('\n');
}
function fxLongString(source){let eq='';while(source.includes(']'+eq+']'))eq+='=';return '['+eq+'[\n'+source+'\n]'+eq+']'}
function fxExportLines(nodes){
 const result=['','-- Animation presets: LocalScripts run after the GUI is cloned to PlayerGui.'];
 for(const o of nodes){if(!isGui(o.type))continue;const source=fxSource(o);if(!source)continue;const ref='objects['+luaStr(o.id)+']';
  result.push('if '+ref+' then','    local effectScript = Instance.new("LocalScript")','    effectScript.Name = "BloxCanvasEffects"','    local source = '+fxLongString(source),'    local ok, err = pcall(function() effectScript.Source = source end)','    if ok then','        effectScript.Parent = '+ref,'    else','        effectScript:Destroy()','        warn("Could not set effects Source. Run this in Studio Command Bar (Edit mode): " .. tostring(err))','    end','end');
 }
 return result.length>2?result:[];
}
