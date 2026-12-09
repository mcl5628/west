import { CONFIG, CATS } from './config.js';
import { masonry, svgWrap, ART, baArt } from './art.js';
import { loadSite, normalise, toIntl } from './store.js';

/* Escapes text that comes from the admin page before it goes into HTML. */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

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
const SIZES=['big','sm','sm','md','md','md'];
function buildGrid(projects){
  projects.forEach(function(p,i){
    const hasImg=!!p.img,el=document.createElement(hasImg?'button':'div');
    el.className='tile chamfer s-'+SIZES[i%SIZES.length];el.dataset.cat=p.cat;
    if(hasImg){el.type='button';el.setAttribute('aria-label','View photo: '+p.title)}
    el.innerHTML='<div class="tile-media">'+(hasImg?'<img src="'+esc(p.img)+'" alt="'+esc(p.title)+'" loading="lazy">':svgWrap(ART[p.cat](true)))+'</div>'
      +(hasImg?'':'<span class="tile-tag">Photo coming</span>')
      +'<div class="tile-cap"><span class="tile-cat">'+esc(CATS[p.cat])+'</span><span class="tile-title">'+esc(p.title)+'</span></div>';
    if(hasImg){el.addEventListener('click',function(){lbImg.src=p.img;lbImg.alt=p.title;lbCap.textContent=p.title;lb.showModal()})}
    grid.appendChild(el);
  });
}
function setFilter(key){
  grid.classList.toggle('filtered',key!=='all');
  grid.querySelectorAll('.tile').forEach(function(t){t.hidden=!(key==='all'||t.dataset.cat===key)});
  chips.querySelectorAll('.chip').forEach(function(c){c.setAttribute('aria-pressed',String(c.dataset.key===key))});
}
[['all','All work']].concat(Object.keys(CATS).map(function(k){return[k,CATS[k]]})).forEach(function(pair){
  const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.key=pair[0];b.textContent=pair[1];
  b.addEventListener('click',function(){setFilter(pair[0])});chips.appendChild(b);
});
document.getElementById('lb-close').addEventListener('click',function(){lb.close()});
lb.addEventListener('click',function(e){if(e.target===lb)lb.close()});

/* ---------- before / after sliders ---------- */
const baGrid=document.getElementById('ba-grid');
function buildBA(pairs){
  pairs.forEach(function(item){
    const hasImg=!!(item.before&&item.after);
    const side=function(which){return hasImg?'<img src="'+esc(item[which])+'" alt="'+(which==='before'?'Before: ':'After: ')+esc(item.title)+'" loading="lazy" draggable="false">':svgWrap(baArt(item.cat,which))};
    const fig=document.createElement('figure');fig.className='ba-item';
    fig.innerHTML='<div class="ba chamfer">'
      +'<div class="ba-layer">'+side('before')+'</div>'
      +'<div class="ba-layer ba-after">'+side('after')+'</div>'
      +'<span class="ba-tag ba-tag-b">Before</span><span class="ba-tag ba-tag-a">After</span>'
      +'<span class="ba-handle" aria-hidden="true"><span class="ba-knob"><svg class="ic" viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></span></span>'
      +'<input class="ba-range" type="range" min="0" max="100" value="50" aria-label="Compare before and after: '+esc(item.title)+'">'
      +'</div>'
      +'<figcaption><span class="tile-cat">'+esc(CATS[item.cat])+'</span><span class="ba-title">'+esc(item.title)+'</span>'+(hasImg?'':'<span class="ba-note">Photos coming</span>')+'</figcaption>';
    const box=fig.querySelector('.ba'),range=fig.querySelector('.ba-range');
    range.addEventListener('input',function(){box.style.setProperty('--pos',range.value+'%')});
    baGrid.appendChild(fig);
  });
}

/* ---------- reviews (the section stays hidden until there is at least one real review) ---------- */
const STAR='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>';
function buildReviews(reviews){
  const list=document.getElementById('reviews-list');
  reviews.forEach(function(r){
    const n=Math.max(0,Math.min(5,Math.round(Number(r.stars)||0)));
    const meta=[r.place,CATS[r.cat]].filter(Boolean).join(' \u00b7 ');
    const li=document.createElement('li');li.className='review chamfer';
    li.innerHTML=(n?'<span class="stars" role="img" aria-label="'+n+' out of 5 stars">'+STAR.repeat(n)+'</span>':'')
      +'<blockquote><p>'+esc(r.text)+'</p></blockquote>'
      +'<div class="review-by"><span class="review-name">'+esc(r.name||'Client')+'</span>'+(meta?'<span class="review-meta">'+esc(meta)+'</span>':'')+'</div>';
    list.appendChild(li);
  });
  if(reviews.length){
    document.getElementById('reviews').style.display='';
    document.getElementById('nav-reviews').style.display='';
  }
}

/* ---------- header + menu ---------- */
const head=document.getElementById('head'),nav=document.getElementById('nav'),mb=document.getElementById('menu');
function onScroll(){head.classList.toggle('is-solid',window.scrollY>40)}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
mb.addEventListener('click',function(){const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',String(o))});
nav.addEventListener('click',function(e){if(e.target.closest('a')){nav.classList.remove('open');mb.setAttribute('aria-expanded','false')}});

/* ---------- contact ---------- */
let WA=CONFIG.whatsapp;
function applyDetails(d){
  WA=toIntl(d.whatsapp)||CONFIG.whatsapp;
  document.querySelectorAll('[data-wa]').forEach(function(a){a.href='https://wa.me/'+WA});
  const ask='Hello West Consultants & Civil Engineers, I would like to leave a review.\nMy name: \nThe work you did for me: \nMy review: ';
  document.querySelectorAll('[data-review]').forEach(function(a){a.href='https://wa.me/'+WA+'?text='+encodeURIComponent(ask)});
  [['1',d.phone1],['2',d.phone2]].forEach(function(pair){
    const num=String(pair[1]||'').trim(),digits=toIntl(num);
    document.querySelectorAll('[data-tel="'+pair[0]+'"]').forEach(function(a){
      if(!digits){const li=a.closest('li');(li||a).style.display='none';return}
      a.href='tel:+'+digits;
    });
    if(digits)document.querySelectorAll('[data-tel-text="'+pair[0]+'"]').forEach(function(s){s.textContent=num});
  });
  if(d.location){const l=document.getElementById('loc');l.textContent=d.location;l.hidden=false}
}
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
  window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n')),'_blank','noopener');
});

/* ---------- content: from config.js, or from the admin page if it saved anything in this browser ---------- */
loadSite().then(function(saved){
  const data=normalise(saved);
  buildGrid(data.projects.filter(function(p){return p.show!==false&&CATS[p.cat]}));
  const pairs=data.pairs.filter(function(p){return p.show!==false&&CATS[p.cat]});
  buildBA(pairs);
  if(!pairs.length){
    document.getElementById('before-after').style.display='none';
    document.querySelectorAll('a[href="#before-after"]').forEach(function(a){(a.closest('li')||a).style.display='none'});
  }
  buildReviews((data.reviews||[]).filter(function(r){return r.show!==false&&String(r.text||'').trim()}));
  applyDetails(data.details);
  setFilter('all');
});