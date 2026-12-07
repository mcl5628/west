/* ---------- drawing helpers ---------- */
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function masonry(W,H,ch,seed,o){
  o=o||{};
  const r=rng(seed),gap=Math.max(2,ch*.09),rows=o.rows||Math.ceil(H/ch);
  const fills=['#4a4b4e','#54555a','#5d5e61','#66676a','#504f4c','#5a5550','#645d55','#716e68'];
  let out='<rect y="'+(H-rows*ch)+'" width="'+W+'" height="'+(rows*ch)+'" fill="#161719"/>';
  for(let i=0;i<rows;i++){
    const y=H-(i+1)*ch+gap/2,h=ch-gap;
    let x=-r()*ch*2;
    while(x<W){
      const w=ch*(1.7+r()*2.3),f=fills[(r()*fills.length)|0];
      const a=o.anim?' class="stone" style="--c:'+i+';--j:'+((r()*6)|0)+'"':'';
      const X=(x+gap/2).toFixed(1),Wd=(w-gap).toFixed(1),Y=y.toFixed(1);
      out+='<g'+a+'><rect x="'+X+'" y="'+Y+'" width="'+Wd+'" height="'+h.toFixed(1)+'" rx="'+(ch*.06).toFixed(1)+'" fill="'+f+'"/>'
        +'<rect x="'+X+'" y="'+Y+'" width="'+Wd+'" height="'+(ch*.12).toFixed(1)+'" fill="#fff" fill-opacity=".09"/>'
        +'<rect x="'+X+'" y="'+(y+h-ch*.14).toFixed(1)+'" width="'+Wd+'" height="'+(ch*.14).toFixed(1)+'" fill="#000" fill-opacity=".28"/></g>';
      x+=w;
    }
  }
  if(o.ghost){
    const y=H-(rows+1)*ch+gap/2,h=ch-gap;let x=-r()*ch*2;
    while(x<W){const w=ch*(1.7+r()*2.3);
      out+='<rect x="'+(x+gap/2).toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+(w-gap).toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="none" stroke="#f26a1b" stroke-width="2" stroke-dasharray="7 5"/>';
      x+=w;}
  }
  return out;
}
function gridLines(W,H,s){let d='';for(let x=s;x<W;x+=s)d+='M'+x+' 0V'+H;for(let y=s;y<H;y+=s)d+='M0 '+y+'H'+W;return '<path d="'+d+'" stroke="#f6f4f0" stroke-opacity=".05" fill="none"/>'}
function bg(){return '<rect width="400" height="300" fill="#202225"/>'+gridLines(400,300,20)}
export function svgWrap(inner){return '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+inner+'</svg>'}

export const ART = {
  stone:function(){return bg()+masonry(400,300,34,11,{rows:5,ghost:true})},
  tile:function(){
    let o=bg();const s=56,g=6,x0=14,y0=26;
    for(let r=0;r<4;r++)for(let c=0;c<6;c++){
      const x=x0+c*(s+g),y=y0+r*(s+g),laid=r>=2||(r===1&&c<3);
      if(laid){o+='<rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="2" fill="'+((r+c)%2?'#4a4b4d':'#3d3e40')+'"/><path d="M'+x+' '+(y+s)+'V'+y+'H'+(x+s)+'" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>'}
      else{o+='<rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="2" fill="none" stroke="#f6f4f0" stroke-opacity=".22" stroke-dasharray="5 5"/>'}
    }
    for(let r=2;r<4;r++)for(let c=1;c<6;c++){
      const cx=x0+c*(s+g)-g/2,cy=y0+r*(s+g)-g/2;
      o+='<path d="M'+(cx-5)+' '+cy+'H'+(cx+5)+'M'+cx+' '+(cy-5)+'V'+(cy+5)+'" stroke="#f26a1b" stroke-width="2.5"/>';
    }
    return o;
  },
  plan:function(noText){return bg()
    +'<g fill="none" stroke="#f6f4f0" stroke-linecap="square"><rect x="50" y="60" width="300" height="190" stroke-width="6"/>'
    +'<path d="M210 60V105M210 135V200M210 230V250M50 150H90M120 150H210M210 160H300M330 160H350" stroke-width="4"/>'
    +'<path d="M90 150V180M210 105H180" stroke-width="2"/>'
    +'<path d="M120 150A30 30 0 0 1 90 180M210 135A30 30 0 0 1 180 105" stroke-width="1.5" stroke-opacity=".6"/></g>'
    +'<path d="M50 36H350M50 28V44M350 28V44M26 60V250M18 60H34M18 250H34" stroke="#f26a1b" stroke-width="2" fill="none"/>'
    +(noText?'':'<g font-family="Figtree,system-ui,sans-serif" font-size="12" fill="#a6a6a1"><text x="76" y="112">Living</text><text x="74" y="208">Bedroom</text><text x="250" y="116">Kitchen</text><text x="258" y="210">Bath</text></g>')},
  elec:function(){return bg()
    +'<path d="M0 46H400" stroke="#6a6d72" stroke-width="3"/>'
    +'<circle cx="332" cy="70" r="36" fill="#f26a1b" fill-opacity=".12"/>'
    +'<path d="M310 46a22 22 0 0 0 44 0Z" fill="#f6f4f0" fill-opacity=".92"/>'
    +'<g transform="translate(120 66) rotate(18)"><polygon points="93,18 240,-22 240,58" fill="#f26a1b" fill-opacity=".16"/>'
    +'<rect x="-14" y="0" width="96" height="36" rx="8" fill="#4a4d52" stroke="#f6f4f0" stroke-width="2"/>'
    +'<circle cx="82" cy="18" r="11" fill="#1a1b1d" stroke="#f26a1b" stroke-width="3"/></g>'
    +'<path d="M126 46V68" stroke="#8a8d92" stroke-width="6"/>'
    +'<rect x="50" y="196" width="64" height="64" rx="6" fill="#2c2e31" stroke="#f6f4f0" stroke-width="2"/>'
    +'<circle cx="72" cy="228" r="6" fill="#1a1b1d"/><circle cx="92" cy="228" r="6" fill="#1a1b1d"/>'
    +'<path d="M82 196V104H126V70" fill="none" stroke="#f26a1b" stroke-width="2.5" stroke-dasharray="6 5"/>'},
  plumb:function(){return bg()
    +'<path d="M0 268H400" stroke="#6a6d72" stroke-width="2"/>'
    +'<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M-10 200H150V120H340V150" stroke="#3a3d41" stroke-width="20"/><path d="M-10 200H150V120H340V150" stroke="#5a5e64" stroke-width="12"/></g>'
    +'<g fill="#2c2e31" stroke="#f6f4f0" stroke-opacity=".55"><rect x="36" y="189" width="10" height="22" rx="2"/><rect x="225" y="109" width="10" height="22" rx="2"/><rect x="141" y="150" width="18" height="10" rx="2"/></g>'
    +'<rect x="72" y="186" width="16" height="28" fill="#2c2e31" stroke="#f6f4f0" stroke-width="2"/><path d="M80 186V170" stroke="#f6f4f0" stroke-width="3"/>'
    +'<circle cx="80" cy="156" r="14" fill="none" stroke="#f26a1b" stroke-width="3"/><path d="M66 156H94M80 142V170" stroke="#f26a1b" stroke-width="2"/>'
    +'<rect x="330" y="146" width="20" height="12" rx="3" fill="#8a8d92"/>'
    +'<circle cx="340" cy="178" r="4" fill="#f6f4f0" fill-opacity=".8"/><circle cx="340" cy="208" r="3" fill="#f6f4f0" fill-opacity=".55"/>'
    +'<ellipse cx="340" cy="262" rx="26" ry="5" fill="none" stroke="#f6f4f0" stroke-opacity=".4"/>'}
};

/* ---------- before / after placeholders ---------- */
function hatch(){let d='';for(let i=-300;i<400;i+=16)d+='M'+i+' 300L'+(i+300)+' 0';return '<path d="'+d+'" stroke="#f6f4f0" stroke-opacity=".06" stroke-width="2" fill="none"/>'}
function tilesFull(){
  let o=bg();const s=56,g=6,x0=14,y0=26;
  for(let r=0;r<4;r++)for(let c=0;c<6;c++){
    const x=x0+c*(s+g),y=y0+r*(s+g);
    o+='<rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="2" fill="'+((r+c)%2?'#4a4b4d':'#3d3e40')+'"/><path d="M'+x+' '+(y+s)+'V'+y+'H'+(x+s)+'" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>';
  }
  return o;
}
export function baArt(cat,side){
  if(side==='before')return bg()+hatch();
  if(cat==='stone')return bg()+masonry(400,300,34,11);
  if(cat==='tile')return tilesFull();
  return ART[cat](true);
}