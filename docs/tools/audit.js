(() => {
  function parse(c){const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};}
  function lum(c){const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b);}
  function blend(top,bot){const a=top.a;return {r:top.r*a+bot.r*(1-a),g:top.g*a+bot.g*(1-a),b:top.b*a+bot.b*(1-a),a:1};}
  function firstStop(img){const m=img.match(/rgba?\([^)]+\)/g);if(!m)return null;
     // average of stops
     const cs=m.map(parse);const n=cs.length;return {r:cs.reduce((s,c)=>s+c.r,0)/n,g:cs.reduce((s,c)=>s+c.g,0)/n,b:cs.reduce((s,c)=>s+c.b,0)/n,a:Math.max(...cs.map(c=>c.a))};}
  function bgOf(el){const layers=[];let e=el;while(e&&e.nodeType===1){const cs=getComputedStyle(e);let c=parse(cs.backgroundColor);
      if(cs.backgroundImage&&cs.backgroundImage!=='none'&&!/url\(/.test(cs.backgroundImage)){const s=firstStop(cs.backgroundImage);if(s&&s.a>0.5&&!/radial/.test(cs.backgroundImage.split('),')[0])) c=s;}
      if(c&&c.a>0){layers.push(c);if(c.a>=0.99)break;}e=e.parentElement;}
    let base={r:7,g:8,b:13,a:1};for(let i=layers.length-1;i>=0;i--)base=blend(layers[i],base);return base;}
  const out=[];const seen=new Set();
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){const t=walker.currentNode;const txt=t.textContent.trim();if(txt.length<2)continue;const el=t.parentElement;if(!el||seen.has(el))continue;seen.add(el);
    const r=el.getBoundingClientRect();if(r.width<2||r.height<2)continue;const cs=getComputedStyle(el);
    if(cs.visibility==='hidden'||parseFloat(cs.opacity)===0)continue;
    let hid=false,e=el,op=1;while(e){const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'){hid=true;break}op*=parseFloat(s.opacity);e=e.parentElement;}
    if(hid||op<0.05)continue;
    if(cs.webkitTextFillColor&&cs.webkitTextFillColor.includes('rgba(0, 0, 0, 0)'))continue; // gradient text
    let fg=parse(cs.color);if(!fg)continue;const bg=bgOf(el);fg={...fg,a:fg.a*op};const f=blend(fg,bg);
    const L1=lum(f),L2=lum(bg);const ratio=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
    if(ratio<3.2){let path=el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/).join('.'):'');
      let p=el.parentElement;let ctx='';for(let k=0;k<2&&p;k++){ctx=(p.className&&typeof p.className==='string'?'.'+p.className.trim().split(/\s+/)[0]:p.tagName.toLowerCase())+' '+ctx;p=p.parentElement;}
      out.push({ratio:+ratio.toFixed(2),sel:ctx+path,txt:txt.slice(0,40),fg:cs.color,bg:`rgb(${bg.r|0},${bg.g|0},${bg.b|0})`});}}
  return out;
})()
