"use strict";

// Shared 24-unit grid for the editor's line icons.
const iconPaths = {
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14M12 17h.01',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  download: 'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
  templates: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  sparkle: 'M10 4q1 9 8 9-7 1-8 9-1-8-8-9 7 0 8-9ZM19 2v6m-3-3h6',
  undo: 'M9 5 3 11l6 6M3 11h11q7 0 7 8',
  redo: 'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  grid: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
  snap: 'M3 5h5v9a4 4 0 0 0 8 0V5h5v9a9 9 0 0 1-18 0ZM3 9h5m8 0h5',
  play: 'M6 3 21 12 6 21Z', stop: 'M5 5h14v14H5Z',
  layers: 'M12 2 2 7l10 5 10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  settings: 'M3 7h4m6 0h8M3 17h9m6 0h3M13 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  components: 'M12 2 17 7 12 12 7 7ZM6 10l5 5-5 5-5-5ZM18 10l5 5-5 5-5-5Z',
  up: 'M20 18H6V5m-4 5 4-5 5 5',
  down: 'M6 9l6 6 6-6', right: 'M9 6l6 6-6 6',
  ScreenGui: 'M2 4h20v13H2zM8 21h8m-4-4v4',
  Frame: 'M3 7h18M3 17h18M7 3v18M17 3v18',
  TextLabel: 'M4 7V4h16v3M12 4v16m-4 0h8',
  TextButton: 'M9 18H3V5h18v7M12 11l3 10 2-4 5-2Z',
  TextBox: 'M9 3h6M12 3v18m-3 0h6M8 7H2v10h6M16 7h6v10h-6',
  ImageLabel: 'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.1',
  UICorner: 'M4 20v-7a9 9 0 0 1 9-9h7',
  UIStroke: 'M3 3h18v18H3zM7 7h10v10H7z',
  Folder: 'M2 5h8l2 3h10v12H2Z',
  ScrollingFrame: 'M4 4h16v16H4zM16 8v5',
  box: 'M3 3h18v18H3z'
};
function icon(name){
 const path=Object.hasOwn(iconPaths,name)?iconPaths[name]:iconPaths.box;
 return '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
}
function renderEditorIcons(){
 const actions={
  helpBtn:'help', importBtn:'upload', exportBtn:'download', newBtn:'plus', templatesBtn:'templates',
  fxGalleryBtn:'sparkle', undoBtn:'undo', redoBtn:'redo', duplicateBtn:'copy', deleteBtn:'trash',
  gridBtn:'grid', snapBtn:'snap', rootBtn:'plus', unparentBtn:'up', searchIcon:'search',
  zoomMinus:'minus', zoomPlus:'plus', layersHeading:'layers', componentsHeading:'components', propertiesHeading:'settings'
 };
 for(const [id,name] of Object.entries(actions)){
  const control=document.getElementById(id);
  if(control.matches('[data-i18n],#exportBtn,#newBtn,#fxGalleryBtn')){
   control.querySelector('svg')?.remove();
   control.insertAdjacentHTML('afterbegin',icon(name));
  }else control.innerHTML=icon(name);
 }
}
