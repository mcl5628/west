import { CONFIG, CATS, PROJECTS, BEFORE_AFTER } from './config.js';
import { masonry, svgWrap, ART, baArt } from './art.js';

/* ---------- hero wall ---------- */
document.getElementById('wall').innerHTML=masonry(1600,1000,56,3,{anim:true});

/* ---------- service art ---------- */
document.querySelectorAll('[data-art]').forEach(function(el){el.innerHTML=svgWrap(ART[el.dataset.art]())});

/* ---------- accordion ---------- */
document.querySelectorAll('.svc-head').forEach(function(btn){
  btn.addEventListener('click',function(){
    const item=btn.closest('.svc'),wasOpen=item.classList.contains('is-open');
    document.querySelectorAll('.svc').forEach(function(s){s.classList.remove('is-open');s.querySelector('.svc-head').setAttribute('aria-expanded','false')});
    if(!wasOpen){item.classList.add('is-open');btn.setAttribute('aria-expanded','true')}
  });
});
document.querySelectorAll('[data-service]').forEach(function(a){
  a.addEventListener('click',function(){document.getElementById('f-service').value=a.dataset.service});
});

/* ---------- work grid ---------- */
const grid=document.getElementById('grid'),chips=document.getElementById('chips');
const lb=document.getElementById('lb'),lbImg=document.getElementById('lb-img'),lbCap=document.getElementById('lb-cap');
PROJECTS.forEach(function(p){
  const hasImg=!!p.img,el=document.createElement(hasImg?'button':'div');
  el.className='tile chamfer s-'+p.size;el.dataset.cat=p.cat;
  if(hasImg){el.type='button';el.setAttribute('aria-label','View photo: '+p.title)}
  el.innerHTML='<div class="tile-media">'+(hasImg?'<img src="'+p.img+'" alt="'+p.title+'" loading="lazy">':svgWrap(ART[p.cat](true)))+'</div>'
    +(hasImg?'':'<span class="tile-tag">Photo coming</span>')
    +'<div class="tile-cap"><span class="tile-cat">'+CATS[p.cat]+'</span><span class="tile-title">'+p.title+'</span></div>';
  if(hasImg){el.addEventListener('click',function(){lbImg.src=p.img;lbImg.alt=p.title;lbCap.textContent=p.title;lb.showModal()})}
  grid.appendChild(el);
});
function setFilter(key){
  grid.classList.toggle('filtered',key!=='all');
  grid.querySelectorAll('.tile').forEach(function(t){t.hidden=!(key==='all'||t.dataset.cat===key)});
  chips.querySelectorAll('.chip').forEach(function(c){c.setAttribute('aria-pressed',String(c.dataset.key===key))});
}
[['all','All work']].concat(Object.keys(CATS).map(function(k){return[k,CATS[k]]})).forEach(function(pair){
  const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.key=pair[0];b.textContent=pair[1];
  b.addEventListener('click',function(){setFilter(pair[0])});chips.appendChild(b);
});
setFilter('all');
document.getElementById('lb-close').addEventListener('click',function(){lb.close()});
lb.addEventListener('click',function(e){if(e.target===lb)lb.close()});

/* ---------- before / after sliders ---------- */
const baGrid=document.getElementById('ba-grid');
BEFORE_AFTER.forEach(function(item){
  const hasImg=!!(item.before&&item.after);
  const side=function(which){return hasImg?'<img src="'+item[which]+'" alt="'+(which==='before'?'Before: ':'After: ')+item.title+'" loading="lazy" draggable="false">':svgWrap(baArt(item.cat,which))};
  const fig=document.createElement('figure');fig.className='ba-item';
  fig.innerHTML='<div class="ba chamfer">'
    +'<div class="ba-layer">'+side('before')+'</div>'
    +'<div class="ba-layer ba-after">'+side('after')+'</div>'
    +'<span class="ba-tag ba-tag-b">Before</span><span class="ba-tag ba-tag-a">After</span>'
    +'<span class="ba-handle" aria-hidden="true"><span class="ba-knob"><svg class="ic" viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></span></span>'
    +'<input class="ba-range" type="range" min="0" max="100" value="50" aria-label="Compare before and after: '+item.title+'">'
    +'</div>'
    +'<figcaption><span class="tile-cat">'+CATS[item.cat]+'</span><span class="ba-title">'+item.title+'</span>'+(hasImg?'':'<span class="ba-note">Photos coming</span>')+'</figcaption>';
  const box=fig.querySelector('.ba'),range=fig.querySelector('.ba-range');
  range.addEventListener('input',function(){box.style.setProperty('--pos',range.value+'%')});
  baGrid.appendChild(fig);
});

/* ---------- header + menu ---------- */
const head=document.getElementById('head'),nav=document.getElementById('nav'),mb=document.getElementById('menu');
function onScroll(){head.classList.toggle('is-solid',window.scrollY>40)}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
mb.addEventListener('click',function(){const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',String(o))});
nav.addEventListener('click',function(e){if(e.target.closest('a')){nav.classList.remove('open');mb.setAttribute('aria-expanded','false')}});

/* ---------- contact ---------- */
document.querySelectorAll('[data-wa]').forEach(function(a){a.href='https://wa.me/'+CONFIG.whatsapp});
if(CONFIG.location){const l=document.getElementById('loc');l.textContent=CONFIG.location;l.hidden=false}
document.getElementById('yr').textContent=new Date().getFullYear();
document.getElementById('quote').addEventListener('submit',function(e){
  e.preventDefault();
  const form=e.currentTarget;
  if(!form.reportValidity())return;
  const d=new FormData(form);
  const lines=['Hello West Consultants & Civil Engineers,','My name is '+d.get('name')+'.','I need: '+d.get('service')+'.'];
  if(d.get('site'))lines.push('Site location: '+d.get('site')+'.');
  if(d.get('details'))lines.push('Details: '+d.get('details'));
  if(d.get('phone'))lines.push('My number: '+d.get('phone'));
  window.open('https://wa.me/'+CONFIG.whatsapp+'?text='+encodeURIComponent(lines.join('\n')),'_blank','noopener');
});