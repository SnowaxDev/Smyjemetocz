/* Smyjemeto sandbox — sdílené chování: sticky nav, před/po slider, scroll reveal, formulář (jen demo, nic neodesílá). */
(function(){
  // Sticky nav stín
  const nav=document.querySelector('.nav');
  if(nav){const on=()=>nav.classList.toggle('is-scrolled',window.scrollY>8);on();window.addEventListener('scroll',on,{passive:true});}

  // Před/po slider: <div class="ba"> s input[type=range]
  document.querySelectorAll('.ba').forEach(ba=>{
    const r=ba.querySelector('input[type=range]');if(!r)return;
    const set=v=>ba.style.setProperty('--pos',v+'%');
    r.addEventListener('input',()=>set(r.value));set(r.value);
    // úvodní „mytí“ (přejetí posuvníku) dělá js/motion.js
  });

  // Scroll reveal se staggerem
  const rev=document.querySelectorAll('.reveal');
  if('IntersectionObserver'in window){
    // odkryje prvek ve výřezu i vše, co už je nad ním (rychlý posun, odkaz na kotvu) — text nikdy nezůstane skrytý
    const show=el=>{el.classList.add('is-in');io.unobserve(el);};
    const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting||e.boundingClientRect.top<0)show(e.target);});},{threshold:.15});
    rev.forEach((el,i)=>{el.style.transitionDelay=((+el.dataset.delay||0))+'ms';io.observe(el);});
    const sweep=()=>{document.querySelectorAll('.reveal:not(.is-in)').forEach(el=>{if(el.getBoundingClientRect().top<innerHeight)show(el);});};
    let st;addEventListener('scroll',()=>{clearTimeout(st);st=setTimeout(sweep,150);},{passive:true});
    addEventListener('hashchange',()=>setTimeout(sweep,50));addEventListener('load',sweep);
    addEventListener('beforeprint',()=>rev.forEach(el=>el.classList.add('is-in')));
  }else rev.forEach(el=>el.classList.add('is-in'));

  // Demo formulář — validace, ale NIC se neodesílá (sandbox)
  document.querySelectorAll('form[data-demo]').forEach(f=>{
    f.addEventListener('submit',e=>{
      e.preventDefault();let ok=true;
      f.querySelectorAll('[required]').forEach(inp=>{const fld=inp.closest('.field');const bad=!inp.value.trim();if(fld)fld.toggleAttribute('data-invalid',bad);if(bad)ok=false;});
      if(!ok)return;
      const b=f.querySelector('button[type=submit]');if(b){b.setAttribute('aria-busy','true');b.textContent='Odesílám…';}
      setTimeout(()=>{const done=f.querySelector('[data-done]');if(done){f.querySelectorAll('.field,button[type=submit]').forEach(x=>x.hidden=true);done.hidden=false;}},700);
    });
  });
})();
