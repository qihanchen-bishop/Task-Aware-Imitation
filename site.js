const dialog = document.querySelector('dialog');
const film = dialog.querySelector('video');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const players = [];
const copy = {
  method: [
    'The policy learns from demonstration videos, semantic maps, and joint states. At deployment it updates its actions from live observations.',
    'We prompt SAM 2 on four keyframes per seed video and review the masks before propagation. Video-level quality checks guide iterative training of a lightweight segmenter for each camera.',
    'Learnable task queries attend to image, semantic, and joint tokens. View-specific heads predict descriptors derived from masks. Less reliable masks contribute less to the descriptor loss.',
    'Each camera supplies a live image to its trained segmenter. The decoder uses the encoded observations and task queries to plan an action chunk. After executing a prefix, the robot replans without needing descriptor predictions.'
  ]
};
const icons = {
  play:'<path d="M6 4v16l13-8z" fill="currentColor"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  expand:'<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" stroke-width="2"/>'
};
function setIcon(btn,name,label){
  btn.setAttribute('aria-label',label);
  btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
}
function play(v){v.play().catch(()=>{});}
document.querySelectorAll('.player').forEach(box=>{
  const v=box.querySelector('video'), controls=box.querySelector('.controls');
  const chapters=[...controls.querySelectorAll('[data-t]')], caption=box.querySelector('figcaption');
  const slider=controls.querySelector('input');
  const id=box.closest('section')?.id;
  const pause=document.createElement('button'), expand=document.createElement('button');
  pause.className=expand.className='icon';
  controls.prepend(pause);
  if(v.requestFullscreen||v.webkitEnterFullscreen)controls.append(expand);
  setIcon(expand,'expand','Full screen');
  expand.onclick=()=>v.requestFullscreen?v.requestFullscreen():v.webkitEnterFullscreen();
  const url=v.src;
  // A complete clip remains seekable even on hosts without byte-range support.
  let loading=false, loaded=false, pending=null;
  async function prepare(){
    if(loading)return;
    loading=true;

    try{
      const response=await fetch(url);
      if(!response.ok)throw Error(response.status);
      const clip=await response.blob();
      v.src=URL.createObjectURL(clip);
    }catch{
      v.src=url;
    }
    v.preload="auto";
    v.load();
  }
  const state={v,visible:false,stopped:motion.matches,start(){
    if(loaded)play(v);else prepare();
  }};
  players.push(state);
  v.controls=false;
  box.classList.add('ready');
  function toggle(){
    state.stopped=!v.paused;
    if(state.stopped)v.pause();else state.start();
  }
  pause.onclick=toggle;
  v.onclick=()=>{if(document.fullscreenElement!==v)toggle()};
  const showState=()=>v.paused?setIcon(pause,'play','Play animation'):setIcon(pause,'pause','Pause animation');
  v.onpause=v.onplay=showState;
  showState();
  let last=-1;
  function update(){
    const position=pending??v.currentTime;
    if(slider){
      slider.max=v.duration||1;
      slider.value=position;
      slider.style.setProperty('--played',100*position/slider.max+'%');
      return;
    }
    let active=0;
    chapters.forEach((b,i)=>{
      const t=+b.dataset.t;
      if(position>=t)active=i;
      const end=chapters[i+1]?.dataset.t||v.duration;
      const ratio=(position-t)/(end-t);
      b.style.setProperty('--p',Math.min(100,Math.max(0,ratio*100||0))+'%');
    });
    if(last===active)return;
    last=active;
    chapters.forEach((b,i)=>b.setAttribute('aria-pressed',String(active===i)));
    if(copy[id])caption.textContent=copy[id][active];

  }
  chapters.forEach(b=>b.onclick=()=>{
    state.stopped=false;
    if(loaded)v.currentTime=+b.dataset.t;
    else pending=+b.dataset.t;
    update();state.start();
  });
  if(slider){
    slider.disabled=true;
    slider.oninput=()=>{v.currentTime=+slider.value;update();};
  }
  v.ontimeupdate=update;
  v.onloadedmetadata=()=>{
    loaded=true;
    if(slider)slider.disabled=false;
    if(pending!==null){
      v.currentTime=pending;
      pending=null;
    }
    update();refresh();
  };
  if(!motion.matches)new IntersectionObserver(([entry],observer)=>{
    if(entry.isIntersecting){observer.disconnect();prepare();}
  },{rootMargin:'420px 0px'}).observe(v);
  update();
  new IntersectionObserver(([entry])=>{
    state.visible=entry.intersectionRatio>=.35;
    refresh();
  },{threshold:[0,.35]}).observe(v);
});
function refresh(){
  for(const s of players){
    if(document.fullscreenElement===s.v)continue;
    if(!document.hidden && s.visible && !s.stopped && !dialog.open)s.start();
    else s.v.pause();
  }
}
document.addEventListener('visibilitychange',refresh);
document.querySelector('#watch').onclick=e=>{
  if(!dialog.showModal)return;
  e.preventDefault();dialog.showModal();refresh();play(film);
};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{film.pause();refresh()};
document.querySelectorAll('td').forEach(td=>td.style.setProperty('--v',td.textContent));

const menu = document.querySelector('.menu');
const sections = document.querySelector('#sections');
const links = [...sections.querySelectorAll('a')];
const targets = links.map(link=>document.querySelector(link.hash));
function markSection(){
  const bottom=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2;
  let active=0;
  targets.forEach((el,i)=>{
    if(bottom || el.getBoundingClientRect().top<=window.innerHeight*.3)active=i;
  });
  if(links[active].hasAttribute('aria-current'))return;
  links.forEach(link=>link.removeAttribute('aria-current'));
  links[active].setAttribute('aria-current','location');
}
window.addEventListener('scroll',markSection,{passive:true});
window.addEventListener('resize',markSection);
markSection();
menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',e=>{
  if(!menu.contains(e.target))menu.setAttribute('aria-expanded','false');
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
    menu.setAttribute('aria-expanded','false');
    menu.focus();
  }
});
