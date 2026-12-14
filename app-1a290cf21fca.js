'use strict';

const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navegacion');
function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
}
menuToggle.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!expanded));
  navigation.classList.toggle('is-open', !expanded);
});
navigation.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeMenu(); menuToggle.focus();
  }
});
matchMedia('(min-width: 681px)').addEventListener('change', closeMenu);

let lastOpener = null;
const dialogs = document.querySelectorAll('dialog');
document.querySelectorAll('[data-open]').forEach(opener => {
  opener.addEventListener('click', () => {
    const dialog = document.querySelector(`#dialog-${opener.dataset.open}`);
    if (!dialog) return;
    lastOpener = opener;
    closeMenu();
    document.body.classList.add('modal-open');
    dialog.showModal();
    dialog.querySelector('[data-close]').focus({preventScroll:true});
  });
});
for (const dialog of dialogs) {
  dialog.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.querySelectorAll('[data-close-on-navigate]').forEach(link => link.addEventListener('click', () => {
    const target = document.querySelector(link.getAttribute('href'));
    dialog.close();
    requestAnimationFrame(() => {
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
      target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    });
  }));
  dialog.addEventListener('click', event => {
    const r=dialog.getBoundingClientRect();
    if(event.target===dialog && (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    if(dialog.id==='dialog-pausas') stopPause(false);
    if(lastOpener?.isConnected) lastOpener.focus({preventScroll:true});
  });
}

function selectTab(tab) {
  const list=tab.closest('[role=tablist]');
  for(const other of list.querySelectorAll('[role=tab]')) {
    const active=other===tab;
    other.setAttribute('aria-selected',String(active));
    other.tabIndex=active?0:-1;
    document.getElementById(other.getAttribute('aria-controls')).hidden=!active;
  }
  if(list.closest('#dialog-pausas') && tab.dataset.tab!=='respiracion') stopPause(false);
}
document.querySelectorAll('[role=tablist]').forEach(list => {
  const tabs=[...list.querySelectorAll('[role=tab]')];
  list.addEventListener('click', event => { const tab=event.target.closest('[role=tab]'); if(tab) selectTab(tab); });
  list.addEventListener('keydown', event => {
    const index=tabs.indexOf(document.activeElement);
    if(index<0) return;
    let next;
    if(event.key==='ArrowRight') next=(index+1)%tabs.length;
    if(event.key==='ArrowLeft') next=(index+tabs.length-1)%tabs.length;
    if(event.key==='Home') next=0;
    if(event.key==='End') next=tabs.length-1;
    if(next!==undefined){event.preventDefault();selectTab(tabs[next]);tabs[next].focus();}
  });
});

const pauseButton=document.getElementById('pause-toggle');
const pauseStatus=document.getElementById('pause-status');
const pauseDemo=document.querySelector('.pause-demo');
let pauseInterval=null;
let pauseDeadline=0;
function stopPause(finished=false) {
  clearInterval(pauseInterval);
  pauseInterval=null;
  pauseDemo.classList.remove('pause-running');
  pauseButton.textContent=finished?'Hacer otra pausa':'Iniciar pausa de 1 minuto';
  pauseStatus.textContent=finished?'Tu minuto ha terminado. Continúa cuando te sientas preparado/a.':'Cuando quieras, dedica un minuto a esta pausa.';
}
pauseButton.addEventListener('click',()=>{
  if(pauseInterval!==null){stopPause(false);return;}
  pauseDeadline=Date.now()+60000;
  pauseDemo.classList.add('pause-running');
  pauseButton.textContent='Finalizar pausa';
  pauseStatus.textContent='Tu minuto ha comenzado. Observa tu respiración natural, a tu ritmo.';
  pauseInterval=setInterval(()=>{if(Date.now()>=pauseDeadline) stopPause(true);},250);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden && pauseInterval!==null) stopPause(false);});

const colors=[{name:'lavanda',value:'#bea6da'},{name:'coral',value:'#d88070'},{name:'verde',value:'#a8bf9a'},{name:'amarillo',value:'#e6b866'},{name:'azul',value:'#aac9df'}];
const shapes=[...document.querySelectorAll('[data-shape]')];
const shapeStatus=document.getElementById('shape-status');
function setShapeColor(shape,index) {
  const color=colors[index];
  shape.dataset.color=String(index);
  shape.style.backgroundColor=color.value;
  shape.setAttribute('aria-label',`Cambiar color del ${shape.dataset.shape}, ${color.name}`);
}
shapes.forEach(shape=>shape.addEventListener('click',()=>{
  const index=(Number(shape.dataset.color)+1)%colors.length;
  setShapeColor(shape,index);
  shapeStatus.textContent=`Color del ${shape.dataset.shape}: ${colors[index].name}.`;
}));
document.getElementById('reset-colors').addEventListener('click',()=>{
  shapes.forEach((shape,index)=>setShapeColor(shape,index));
  shapeStatus.textContent='Colores iniciales restaurados. Puedes volver a combinarlos.';
});

const drawing=document.getElementById('drawing');
const drawingHint=document.getElementById('drawing-hint');
const drawingStatus=document.getElementById('drawing-status');
let activePath=null;
let strokeData='';
let strokeCount=0;
function newStroke() {
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('fill','none');path.setAttribute('stroke',colors[strokeCount%colors.length].value);
  path.setAttribute('stroke-width','5');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
  drawing.append(path);drawingHint.hidden=true;strokeCount++;
  return path;
}
function point(event){const r=drawing.getBoundingClientRect();return[(event.clientX-r.left)*600/r.width,(event.clientY-r.top)*260/r.height];}
drawing.addEventListener('pointerdown',event=>{
  if(event.button!==0||activePath) return;
  const [x,y]=point(event);activePath=newStroke();strokeData=`M${x.toFixed(1)} ${y.toFixed(1)}l.1 .1`;
  activePath.setAttribute('d',strokeData);drawing.setPointerCapture(event.pointerId);
});
drawing.addEventListener('pointermove',event=>{
  if(!activePath) return;
  const [x,y]=point(event);strokeData+=`L${x.toFixed(1)} ${y.toFixed(1)}`;activePath.setAttribute('d',strokeData);
});
function endStroke(){if(activePath)drawingStatus.textContent='Trazo añadido al lienzo.';activePath=null;strokeData='';}
drawing.addEventListener('pointerup',endStroke);drawing.addEventListener('pointercancel',endStroke);drawing.addEventListener('lostpointercapture',endStroke);
document.getElementById('add-stroke').addEventListener('click',()=>{
  const shift=(strokeCount%5)*18;
  const path=newStroke();path.setAttribute('d',`M45 ${170-shift}C135 ${20+shift} 230 ${240-shift} 320 ${110+shift}S480 ${190-shift} 555 ${65+shift}`);
  drawingStatus.textContent='Curva añadida. Puedes añadir otra o limpiar el lienzo.';
});
document.getElementById('clear-drawing').addEventListener('click',()=>{
  drawing.querySelectorAll('path').forEach(path=>path.remove());endStroke();strokeCount=0;drawingHint.hidden=false;drawingStatus.textContent='Lienzo limpio.';
});
