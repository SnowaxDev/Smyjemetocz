/* Smyjemeto sandbox — MOTION vrstva. Načítá se po base.js na všech stránkách.
   Vodní paprsek v hero, rozpadlý háček, živé vlny, mytí před/po, odhalení fotek,
   kreslení cest, počítadla, ripple + magnet, marquee, progress, přechod stránek. */
(function(){
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches;
  const $ = (s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const io = (fn,opt={threshold:.2})=>{const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting||e.boundingClientRect.top<0){fn(e.target);o.unobserve(e.target);}}),opt);return el=>o.observe(el);};
  const rand=(a,b)=>a+Math.random()*(b-a);

  /* ---------- Přechod mezi stránkami ---------- */
  const wipe=document.createElement('div');wipe.className='mo-wipe';wipe.setAttribute('aria-hidden','true');document.body.appendChild(wipe);
  if(!RM){
    if(sessionStorage.getItem('mo-wipe')){
      sessionStorage.removeItem('mo-wipe');
      wipe.style.transition='none';wipe.classList.add('is-full');wipe.offsetWidth;wipe.style.transition='';
      requestAnimationFrame(()=>requestAnimationFrame(()=>wipe.classList.remove('is-full')));
    }
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||a.target)return;
      const href=a.getAttribute('href');if(!/^[\w-]+\.html(#.*)?$/.test(href))return;
      if(href.split('#')[0]===location.pathname.split('/').pop()&&href.includes('#'))return;
      e.preventDefault();
      wipe.style.setProperty('--x',e.clientX+'px');wipe.style.setProperty('--y',e.clientY+'px');
      wipe.classList.add('is-full');sessionStorage.setItem('mo-wipe','1');
      setTimeout(()=>location.href=href,520);
    });
    addEventListener('pageshow',e=>{if(e.persisted)wipe.classList.remove('is-full');});
  }

  /* ---------- Progress jako hladina pod navigací ---------- */
  const nav=$('.nav');
  if(nav){const bar=document.createElement('div');bar.className='mo-progress';nav.appendChild(bar);
    const upd=()=>{const h=document.documentElement.scrollHeight-innerHeight;bar.style.transform=`scaleX(${h>0?Math.min(scrollY/h,1):0})`;};
    upd();addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);}

  /* ---------- Patička: claim jako nekonečný pás ---------- */
  const claim=$('.footer-claim');
  const sbw=()=>document.documentElement.style.setProperty('--sbw',(innerWidth-document.documentElement.clientWidth)+'px');
  sbw();addEventListener('resize',sbw);
  if(claim&&!RM){const html=claim.innerHTML;claim.classList.add('mo-marquee');
    const item=`<span><i class="mo-dot"></i>${html}</span>`;
    claim.innerHTML=`<span class="mo-track" style="--mo-speed:30s">${item.repeat(4)}${item.repeat(4).replace(/<span>/g,'<span aria-hidden="true">')}</span>`;
    claim.setAttribute('aria-label',claim.textContent.split('—')[0]+'— Smyjemeto!');}

  /* ---------- Marquee: zdvojit obsah stopy (data-marquee) ---------- */
  $$('[data-marquee] .mo-track').forEach(t=>{const c=t.innerHTML;t.insertAdjacentHTML('beforeend',c.replace(/<span/g,'<span aria-hidden="true"'));});

  /* ---------- Háčky: rozdělit na písmena ---------- */
  const splitEl=h=>{
    const cl=h.cloneNode(true);cl.querySelectorAll('br').forEach(b=>b.replaceWith(' '));
    h.setAttribute('aria-label',cl.textContent.replace(/\s+/g,' ').trim());
    const walk=n=>{[...n.childNodes].forEach(c=>{
      if(c.nodeType===3){if(!c.textContent.trim()){return;} /* dělit jen podle běžných mezer — nezlomitelná mezera (&nbsp;) drží slova u sebe */
        const frag=document.createDocumentFragment();
        c.textContent.split(/([ \t\n\r\f]+)/).forEach(w=>{if(!w)return;if(/^[ \t\n\r\f]+$/.test(w)){frag.appendChild(document.createTextNode(' '));return;}
          const ws=document.createElement('span');ws.className='mo-w';ws.setAttribute('aria-hidden','true');
          [...w].forEach(ch=>{const l=document.createElement('span');l.className='mo-l';l.textContent=ch;ws.appendChild(l);});frag.appendChild(ws);});
        c.replaceWith(frag);
      }else if(c.nodeType===1&&!c.classList.contains('sr-only')&&c.tagName!=='BR')walk(c);});};
    walk(h);h.classList.add('mo-split');h.classList.remove('reveal');h.classList.add('is-in');h.style.transitionDelay='';
  };
  /* Po doběhnutí animace slít písmena zpět do souvislého textu: samostatná písmena
     ztrácí kerning (dvojice TE, AV, FO se rozjedou). */
  const settle=h=>{const ls=$$('.mo-l',h);if(!ls.length)return;
    const last=Math.max(...ls.map(l=>parseFloat(l.style.transitionDelay)||0));
    setTimeout(()=>{$$('.mo-w',h).forEach(w=>{w.textContent=w.textContent;});h.classList.add('mo-done');},last+1000);};
  const playSplit=(h,start=0,dur=900)=>{
    const ls=$$('.mo-l',h);if(!ls.length)return;const r=h.getBoundingClientRect();
    ls.forEach(l=>{const lr=l.getBoundingClientRect();const k=(lr.left-r.left)/Math.max(r.width,1);const row=(lr.top-r.top)/Math.max(r.height,1);
      l.style.transitionDelay=Math.round(start+k*dur+row*120)+'ms';});
    requestAnimationFrame(()=>h.classList.add('mo-go'));
    settle(h);
  };
  const hooks=$$('.hook');
  const hero=$('main > section:first-of-type');
  const heroHook=hero&&$('.hook',hero);
  /* Výkon: hned se dělí jen háček v úvodu; ostatní až kousek před výřezem (méně práce při načtení) */
  if(!RM){
    if(heroHook)splitEl(heroHook);
    const obs=io(h=>playSplit(h,0,700),{threshold:.4});
    const pre=io(h=>{splitEl(h);obs(h);},{rootMargin:'0px 0px 400px 0px',threshold:0});
    hooks.forEach(h=>{if(h!==heroHook)pre(h);});
  }

  /* ---------- Hero: vodní paprsek + kapky na plátně ---------- */
  if(hero){hero.classList.add('mo-hero');}
  if(hero&&!RM){
    const cv=document.createElement('canvas');cv.className='mo-canvas';cv.setAttribute('aria-hidden','true');hero.appendChild(cv);
    const ctx=cv.getContext('2d');let W=0,H=0,dpr=Math.min(devicePixelRatio||1,2);
    const size=()=>{const r=hero.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);};
    size();addEventListener('resize',size);
    const P=[],R=[];let jet=null,running=false;
    const AQUA='34,211,238',WHITE='255,255,255';
    const spawn=(x,y,n,spread=1,up=1)=>{for(let i=0;i<n;i++)P.push({x,y,vx:rand(-2.2,2.2)*spread,vy:rand(-5.5,-1)*up,r:rand(1.2,3.6),life:1,c:Math.random()<.6?WHITE:AQUA});};
    const loop=t=>{
      ctx.clearRect(0,0,W,H);
      if(jet){const p=Math.min((t-jet.t0)/jet.d,1);const e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
        jet.x=jet.x0+(jet.x1-jet.x0)*e;
        const g=ctx.createLinearGradient(jet.x-26,0,jet.x+26,0);g.addColorStop(0,`rgba(${AQUA},0)`);g.addColorStop(.5,`rgba(${WHITE},.9)`);g.addColorStop(1,`rgba(${AQUA},0)`);
        ctx.fillStyle=g;const top=jet.y0-30,bot=jet.y1+30;ctx.beginPath();ctx.roundRect(jet.x-26,top,52,bot-top,26);ctx.fill();
        ctx.fillStyle=`rgba(${WHITE},.95)`;ctx.beginPath();ctx.roundRect(jet.x-3,top+10,6,bot-top-20,3);ctx.fill();
        for(let i=0;i<5;i++)spawn(jet.x+rand(-6,6),rand(jet.y0,jet.y1),1,1.2,.9);
        if(p>=1){for(let i=0;i<3;i++)R.push({x:jet.x,y:rand(jet.y0,jet.y1),r:4,life:1});spawn(jet.x,(jet.y0+jet.y1)/2,40,2.2,1.4);jet=null;}
      }
      for(let i=P.length-1;i>=0;i--){const d=P[i];d.vy+=.22;d.x+=d.vx;d.y+=d.vy;d.life-=.016;
        if(d.life<=0||d.y>H+10){P.splice(i,1);continue;}
        ctx.fillStyle=`rgba(${d.c},${d.life*.9})`;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,6.283);ctx.fill();}
      for(let i=R.length-1;i>=0;i--){const s=R[i];s.r+=2.2;s.life-=.02;if(s.life<=0){R.splice(i,1);continue;}
        ctx.strokeStyle=`rgba(${WHITE},${s.life*.7})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(s.x,s.y,s.r,s.r*.45,0,0,6.283);ctx.stroke();}
      if(jet||P.length||R.length)requestAnimationFrame(loop);else{running=false;ctx.clearRect(0,0,W,H);}
    };
    const kick=()=>{if(!running){running=true;requestAnimationFrame(loop);}};
    if(heroHook){
      const hr=heroHook.getBoundingClientRect(),cr=hero.getBoundingClientRect();
      const x0=hr.left-cr.left-50,x1=hr.right-cr.left+50,start=350,d=1300;
      jet={x0,x1,x:x0,y0:hr.top-cr.top,y1:hr.bottom-cr.top,t0:performance.now()+start,d};
      setTimeout(()=>{jet.t0=performance.now();kick();},start);
      const ls=$$('.mo-l',heroHook);
      ls.forEach(l=>{const lr=l.getBoundingClientRect();const k=(lr.left+lr.width/2-(hr.left-50))/(hr.width+100);
        const e=k<.5?Math.sqrt(k/2):1-Math.sqrt((1-k)/2);
        l.style.transitionDelay=Math.round(start+e*d)+'ms';});
      requestAnimationFrame(()=>heroHook.classList.add('mo-go'));
      settle(heroHook);
    }
    if(FINE){let last=0;hero.addEventListener('pointermove',e=>{const now=performance.now();if(now-last<28)return;last=now;
      const r=hero.getBoundingClientRect();spawn(e.clientX-r.left,e.clientY-r.top,2,.8,.7);kick();});
      hero.addEventListener('click',e=>{if(e.target.closest('a,button,input'))return;const r=hero.getBoundingClientRect();
        spawn(e.clientX-r.left,e.clientY-r.top,26,1.8,1.3);R.push({x:e.clientX-r.left,y:e.clientY-r.top,r:4,life:1});kick();});}
  }

  /* ---------- 3D náklon hrdiny za myší ---------- */
  if(hero&&!RM&&FINE){
    const cards=$$('.hero-card',hero);
    const targets=[...new Set(cards.map(c=>c.parentElement))].filter(p=>getComputedStyle(p).transform==='none');
    targets.forEach(t=>t.classList.add('mo-tilt'));
    hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      targets.forEach(t=>t.style.transform=`perspective(1100px) rotateY(${x*10}deg) rotateX(${-y*8}deg)`);});
    hero.addEventListener('pointerleave',()=>targets.forEach(t=>t.style.transform=''));
  }

  /* ---------- Živé vlny: hladina + pěna, reagují na scroll ----------
     Každá vlna má vlastní fázi a směr. Za hlavní plochou běží druhá, průsvitná
     vrstva (hloubka) a po hřebeni pěnová linka. Při rychlém scrollu se vlny zvednou. */
  const waves=$$('svg.wave');
  if(waves.length&&!RM){
    const NS='http://www.w3.org/2000/svg';
    const vis=new Set();const ob=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?vis.add(e.target):vis.delete(e.target)),{rootMargin:'80px'});
    const W=waves.map((svg,i)=>{const p=svg.querySelector('path');const fill=p.style.fill||'currentColor';
      const back=document.createElementNS(NS,'path');back.setAttribute('class','wave-back');back.style.fill=fill;svg.insertBefore(back,p);
      const foam=document.createElementNS(NS,'path');foam.setAttribute('class','wave-foam');svg.appendChild(foam);
      ob.observe(svg);
      return{p,back,foam,svg,ph:rand(0,6.28),ph2:rand(0,6.28),sp:rand(.45,.7),k:rand(.0034,.0046),k2:rand(.008,.011),dir:i%2?1:-1};});
    let lastY=scrollY,swell=0;
    addEventListener('scroll',()=>{swell=Math.min(swell+Math.abs(scrollY-lastY)*.04,12);lastY=scrollY;},{passive:true});
    const N=40;
    const line=(w,s,off,amp,shift)=>{let d='';for(let i=0;i<=N;i++){const x=i*1440/N;
      const y=off+amp*Math.sin(x*w.k+s*w.sp*w.dir+w.ph+shift)+amp*.45*Math.sin(x*w.k2-s*w.sp*1.6*w.dir+w.ph2);
      d+=(i?'L':'M')+x.toFixed(0)+' '+y.toFixed(1);}return d;};
    const tick=t=>{const s=t/1000;swell*=.94;const a=14+swell;
      W.forEach(w=>{if(!vis.has(w.svg))return;
        const top=line(w,s,48,a,0);
        w.p.setAttribute('d',top+'V90H0Z');
        w.back.setAttribute('d',line(w,s*.8,38,a*.8,1.9)+'V90H0Z');
        w.foam.setAttribute('d',line(w,s,44,a,0));});
      requestAnimationFrame(tick);};
    requestAnimationFrame(tick);
  }

  /* ---------- Před/po: mytí při prvním zobrazení ---------- */
  $$('.ba').forEach(ba=>{
    const r=$('input[type=range]',ba);if(!r)return;
    const sp=document.createElement('div');sp.className='mo-spray';sp.setAttribute('aria-hidden','true');
    for(let i=0;i<14;i++){const d=document.createElement('i');d.style.top=rand(2,98)+'%';d.style.setProperty('--dx',rand(-40,40)+'px');d.style.setProperty('--dy',rand(-30,50)+'px');d.style.animationDelay=rand(0,.9)+'s';sp.appendChild(d);}
    ba.appendChild(sp);
    if(RM)return;
    io(()=>{let user=false;const stop=()=>{user=true;ba.classList.remove('is-washing');};
      r.addEventListener('pointerdown',stop,{once:true});r.addEventListener('keydown',stop,{once:true});
      const set=v=>{r.value=v;ba.style.setProperty('--pos',v+'%');};
      const keys=[[0,96],[1300,8],[2000,50]];const t0=performance.now();ba.classList.add('is-washing');
      const step=t=>{if(user)return;const e=t-t0;let i=0;while(i<keys.length-1&&e>keys[i+1][0])i++;
        if(i>=keys.length-1){set(50);ba.classList.remove('is-washing');return;}
        const [ta,va]=keys[i],[tb,vb]=keys[i+1];let p=(e-ta)/(tb-ta);p=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;set(va+(vb-va)*p);requestAnimationFrame(step);};
      requestAnimationFrame(step);},{threshold:.55})(ba);
  });

  if(RM)return;

  /* ---------- Fotky: kulaté odhalení ---------- */
  const imgObs=io(el=>el.classList.add('mo-in'),{threshold:.15});
  $$('main img').forEach(img=>{if(img.closest('.ba,.hero-card,.mo-hero,.nav,.logo,.mo-marquee'))return;
    const box=img.parentElement;if(!box||img.getBoundingClientRect().width<120)return;
    if(getComputedStyle(box).overflow==='visible')box.style.overflow='hidden';
    img.classList.add('mo-img');imgObs(img);});

  /* ---------- Čárkované cesty se nakreslí ---------- */
  const drawObs=io(el=>el.classList.add('mo-in'),{threshold:.3});
  $$('main svg').forEach(svg=>{if(svg.classList.contains('wave')||svg.closest('.btn,.ba,.chip,.ico'))return;
    const dashed=[...svg.querySelectorAll('path,line,polyline')].some(p=>{const d=getComputedStyle(p).strokeDasharray;return d&&d!=='none'&&getComputedStyle(p).fill==='none'||p.getAttribute('stroke-dasharray');});
    if((dashed||svg.matches('.steps-path,.done-path,[class*="steps"]'))&&!svg.matches('.prog-path')){svg.classList.add('mo-draw');drawObs(svg);}});

  /* ---------- Čísla v kolečkách bubliňáknou ---------- */
  const popObs=io(el=>el.classList.add('mo-in'),{threshold:.6});
  $$('.step-num').forEach((n,i)=>{n.classList.add('mo-pop');n.style.transitionDelay=(i%3)*180+'ms';popObs(n);});

  /* ---------- Počítadla ---------- */
  const cntObs=io(el=>{const to=+el.dataset.count,suf=el.dataset.suffix||'';const t0=performance.now(),d=1400;
    const f=t=>{const p=Math.min((t-t0)/d,1),e=1-Math.pow(1-p,4);el.textContent=Math.round(to*e)+suf;if(p<1)requestAnimationFrame(f);};requestAnimationFrame(f);},{threshold:.6});
  $$('[data-count]').forEach(el=>{el.textContent='0'+(el.dataset.suffix||'');cntObs(el);});

  /* ---------- Tlačítka: ripple + magnet ---------- */
  document.addEventListener('pointerdown',e=>{const b=e.target.closest('.btn');if(!b)return;const r=b.getBoundingClientRect();const s=Math.max(r.width,r.height)*2.2;
    const rp=document.createElement('span');rp.className='mo-ripple';rp.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;b.appendChild(rp);setTimeout(()=>rp.remove(),750);});
  if(FINE)$$('.btn--lg,.nav .btn').forEach(b=>{b.classList.add('mo-magnet');
    b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();b.style.translate=`${(e.clientX-r.left-r.width/2)*.18}px ${(e.clientY-r.top-r.height/2)*.28}px`;});
    b.addEventListener('pointerleave',()=>b.style.translate='');});

  /* ---------- Karty: jemný 3D náklon ---------- */
  if(FINE)$$('main .card, main .why, main [class*="-card"]:not(.hero-card)').forEach(c=>{
    if(c.closest('.hero-card')||c.querySelector('.ba'))return;c.classList.add('mo-card');
    c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      c.style.transform=`perspective(900px) rotateY(${x*7}deg) rotateX(${-y*6}deg) translateY(-6px)`;});
    c.addEventListener('pointerleave',()=>c.style.transform='');});
})();
