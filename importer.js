"use strict";
// Accept native projects and nested Roblox Instance tree exports.
// The conversion uses data only; it never evaluates code from an import.
const IMPORT_MAX_NODES = 1000;
const IMPORT_KEY = /^[A-Za-z][A-Za-z0-9_]*$/;
const FONT_WEIGHTS = ['Thin','ExtraLight','Light','Regular','Medium','SemiBold','Bold','ExtraBold','Heavy'];
function isNativeProject(value) {
  return !!value && Array.isArray(value.nodes) && value.nodes.every(o=>o && typeof o.id==='string' && typeof o.type==='string');
}
function parseImportText(value) {
  let input=String(value??'').replace(/^\uFEFF/,'').trim();
  const fence=input.match(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i);
  if(fence)input=fence[1].trim();
  return JSON.parse(input);
}
const finiteNumber=v=>typeof v==='number'&&Number.isFinite(v);
function numbers(v,length) {
  return Array.isArray(v)&&v.length===length&&v.every(finiteNumber)?v.slice():null;
}
function unwrap(v,key) {
  return v&&typeof v==='object'&&!Array.isArray(v)&&Object.hasOwn(v,key)?v[key]:v;
}
function vectorValue(value) {
  let v=unwrap(value,'Vector2');
  return numbers(v,2)||numbers([v?.X??v?.x,v?.Y??v?.y],2);
}
function udimValue(value) {
  let v=unwrap(value,'UDim');
  return numbers(v,2)||numbers([v?.Scale??v?.scale,v?.Offset??v?.offset],2);
}
function udim2Value(value) {
  let v=unwrap(value,'UDim2');
  let flat=numbers(v,4); if(flat)return flat;
  let x=udimValue(Array.isArray(v)?v[0]:v?.X??v?.x);
  let y=udimValue(Array.isArray(v)?v[1]:v?.Y??v?.y);
  return x&&y?[...x,...y]:null;
}
function importColor(value) {
  let v=unwrap(value,'Color3');
  if(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))return v.toLowerCase();
  let rgb=numbers(v,3)||numbers([v?.R??v?.r,v?.G??v?.g,v?.B??v?.b],3);
  if(!rgb||rgb.some(x=>x<0||x>255))return null;
  const factor=rgb.every(x=>x<=1)?255:1;
  return '#'+rgb.map(x=>Math.min(255,Math.round(x*factor)).toString(16).padStart(2,'0')).join('');
}
function enumValue(value) {
  let v=unwrap(unwrap(value,'EnumItem'),'Enum');
  if(v&&typeof v==='object')v=v.Name??v.name??v.value??v.Value;
  if(typeof v!=='string')return null;
  return v.includes('.')?v.split('.').at(-1):v;
}
function fontValue(value) {
  const f=unwrap(value,'Font');
  const family=f?.family??f?.Family;
  const weight=enumValue(f?.weight??f?.Weight??'Regular');
  const style=enumValue(f?.style??f?.Style??'Normal');
  if(typeof family!=='string'||!/^rbxasset(?:id)?:\/\//.test(family)||!FONT_WEIGHTS.includes(weight)||!['Normal','Italic'].includes(style))return null;
  return {family,weight,style};
}
function importTyped(value,definition) {
  switch(definition.type) {
    case 'udim2':return udim2Value(value);
    case 'udim':return udimValue(value);
    case 'vector2':return vectorValue(value);
    case 'color':return importColor(value);
    case 'enum':{let v=enumValue(value);return definition.options.includes(v)?v:null;}
    case 'number':return finiteNumber(value)?value:null;
    case 'boolean':return typeof value==='boolean'?value:null;
    case 'string':case 'text':return typeof value==='string'?value:null;
    case 'colorseq':{
      let v=unwrap(value,'ColorSequence');if(!Array.isArray(v)||v.length!==2)return null;
      const c=v.map(x=>importColor(x?.Value??x?.value??x));return c.every(Boolean)?c:null;
    }
    case 'numseq':{
      let v=unwrap(value,'NumberSequence');return Array.isArray(v)&&v.length===2?numbers(v.map(x=>x?.Value??x?.value??x),2):null;
    }
    default:return null;
  }
}
function inferExtra(key,value) {
  // Never set executable source or hierarchy through a property value.
  if(['Source','Parent','ClassName','Name'].includes(key))return {type:'raw',value:clone(value)};
  if(key==='FontFace'){let font=fontValue(value);if(font)return {type:'font',value:font};}
  if(value&&typeof value==='object'&&!Array.isArray(value)){
    for(const [tag,type,convert] of [['UDim2','udim2',udim2Value],['UDim','udim',udimValue],['Vector2','vector2',vectorValue],['Color3','color',importColor]]){
      if(Object.hasOwn(value,tag)){let v=convert(value);if(v!==null)return {type,value:v};}
    }
  }
  if(typeof value==='string'){
    let match=value.match(/^Enum\.([A-Za-z0-9_]+)\.([A-Za-z0-9_]+)$/);
    if(match)return {type:'enum',enumType:match[1],value:match[2]};
    return {type:'string',value};
  }
  if(typeof value==='boolean')return {type:'boolean',value};
  if(finiteNumber(value))return {type:'number',value};
  return {type:'raw',value:clone(value)};
}
function legacyFontForPreview(font,definitions) {
  let family=font.family.match(/\/([^/]+)\.json$/)?.[1];
  if(!family||!definitions.Font)return null;
  let suffix=font.weight==='ExtraBold'?'ExtraBold':font.weight==='Heavy'?'Black':font.weight==='Bold'?'Bold':font.weight==='Medium'?'Medium':font.weight==='Light'?'Light':'';
  const candidates=[font.style==='Italic'?family+'Italic':family+suffix,family,'Gotham'+(suffix?'Bold':'')];
  return candidates.find(x=>definitions.Font.options.includes(x))??null;
}
function nestedRoots(data) {
  if(Array.isArray(data))return data;
  if(!data||typeof data!=='object')return null;
  if(typeof (data.className??data.ClassName??data.type)==='string')return [data];
  for(const key of ['roots','instances','children','nodes'])if(Array.isArray(data[key]))return data[key];
  for(const key of ['root','tree','gui','screenGui'])if(data[key]&&typeof data[key]==='object')return [data[key]];
  return null;
}
function adaptImportedProject(data) {
  if(isNativeProject(data))return data;
  const roots=nestedRoots(data);
  if(!roots?.length)throw Error('対応しているJSON形式ではありません。Blox CanvasのJSON、または className / properties / children 形式を貼り付けてください。');
  const nodes=[];
  function visit(raw,parent,depth) {
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('不正な階層データがあります。');
    if(nodes.length>=IMPORT_MAX_NODES)throw Error('インポートできる要素は1000個までです。');
    if(depth>100)throw Error('UI階層が深すぎます。');
    const type=raw.className??raw.ClassName??raw.type;
    if(typeof type!=='string'||!/^\w+$/.test(type))throw Error('className がない、または無効な要素があります。');
    const id='import_'+(nodes.length+1),props=defaults(type),extra=Object.create(null),defs=Object.hasOwn(SCHEMA,type)?SCHEMA[type].props:{};
    const original=raw.properties??raw.Properties??raw.props??{};
    if(!original||typeof original!=='object'||Array.isArray(original))throw Error('properties はオブジェクトで指定してください。');
    // Use conservative neutral Roblox-style defaults when absent from the external tree.
    if(isGui(type)){
      props.Position=[0,0,0,0];props.Size=[0,100,0,100];props.BackgroundColor3='#ffffff';props.BackgroundTransparency=0;props.BorderColor3='#000000';props.BorderSizePixel=1;
      if(TEXT_TYPES.has(type)){props.Text='';props.TextColor3='#000000';props.TextSize=14;props.Font='SourceSans';}
    }
    if(type==='ScreenGui'){props.IgnoreGuiInset=false;props.ScreenInsets='CoreUISafeInsets';}
    for(const [key,value] of Object.entries(original)) {
      if(!IMPORT_KEY.test(key)||['constructor','prototype','__proto__','Name','ClassName','Parent'].includes(key))continue;
      if(Object.hasOwn(defs,key)){
        const converted=importTyped(value,defs[key]);
        if(converted!==null){props[key]=converted;continue;}
      }
      extra[key]=inferExtra(key,value);
    }
    if(extra.FontFace?.type==='font'){const preferred=legacyFontForPreview(extra.FontFace.value,defs);if(preferred)props.Font=preferred;}
    const name=String(raw.name??raw.Name??original.Name??type).slice(0,250);
    nodes.push({id,type,name,parent,props,extra,effects:isGui(type)?fxNormalize(raw.effects):[]});
    const children=raw.children??raw.Children??[];
    if(!Array.isArray(children))throw Error('children は配列で指定してください。');
    for(const child of children)visit(child,id,depth+1);
  }
  for(const root of roots)visit(root,null,0);
  const name=String(data?.name??data?.Name??roots[0]?.name??roots[0]?.Name??'Imported Roblox UI').slice(0,200);
  return {version:1,name,width:finiteNumber(data?.width)?data.width:1280,height:finiteNumber(data?.height)?data.height:720,nodes};
}
