const dialog = document.querySelector('dialog');
const film = dialog.querySelector('video');
const players = [];
const copy = {
  method: [
    'The policy learns from demonstration videos, semantic maps, and joint states. At deployment it updates its actions from live observations.',
    'We prompt SAM 2 on four keyframes per seed video and review the masks before propagation. Video-level quality checks guide iterative training of a lightweight segmenter for each camera.',
    'Learnable task queries attend to image, semantic, and joint tokens. View-specific heads predict descriptors derived from masks. Less reliable masks contribute less to the descriptor loss.',
    'Each camera supplies a live image to its trained segmenter. The decoder uses the encoded observations and task queries to plan an action chunk. After executing a prefix, the robot replans without needing descriptor predictions.'
  ]
};
function play(v){v.play().catch(()=>{});}
document.querySelectorAll('.player').forEach(box=>{
  const v=box.querySelector('video'), controls=box.querySelector('.controls');
  const chapters=[...controls.querySelectorAll('[data-t]')], caption=box.querySelector('figcaption');
  const slider=controls.querySelector('input');
  const id=box.closest('section')?.id;
  if(v.requestFullscreen||v.webkitEnterFullscreen){
    const expand=document.createElement('button');
    expand.className='icon';
    expand.setAttribute('aria-label','Full screen');
    expand.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" stroke-width="2"/></svg>';
    expand.onclick=()=>v.requestFullscreen?v.requestFullscreen():v.webkitEnterFullscreen();
    controls.append(expand);
  }
  const state={v,visible:v===film,stopped:false};
  players.push(state);
  if(v!==film){
    // Wait for a clear view, then keep playing until the clip leaves entirely.
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting){
          state.visible=false;
          state.stopped=false;
          v.pause();
          if(v.currentTime>0)v.currentTime=0;
        }else if(entry.intersectionRatio>=0.35 && !state.visible){
          state.visible=true;
          refresh();
        }
      }
    },{threshold:[0,0.35]});
    observer.observe(v);
  }
  box.classList.add('ready');
  v.tabIndex=0;
  v.setAttribute('aria-keyshortcuts','Space Enter');
  function toggle(){
    state.stopped=!v.paused;
    if(state.stopped)v.pause();else play(v);
  }
  v.onclick=()=>{if(document.fullscreenElement!==v)toggle()};
  v.onkeydown=e=>{
    if(e.key===' '||e.key==='Enter'){
      e.preventDefault();
      if(!e.repeat)toggle();
    }
  };
  let last=-1;
  function update(){
    const position=v.currentTime;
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
    v.currentTime=+b.dataset.t;
    update();play(v);
  });
  if(slider){
    slider.disabled=true;
    slider.oninput=()=>{v.currentTime=+slider.value;update();};
  }
  v.ontimeupdate=update;
  function ready(){
    if(slider)slider.disabled=false;
    update();
  }
  v.onloadedmetadata=ready;
  if(v.readyState>=1)ready();else update();
});
function refresh(){
  for(const s of players){
    if(s.visible && !document.hidden && (s.v===film)===dialog.open && !s.stopped)play(s.v);
    else s.v.pause();
  }
}
document.addEventListener('visibilitychange',refresh);
const sound=document.querySelector('#sound');
sound.onclick=()=>{film.muted=!film.muted};
film.onvolumechange=()=>{sound.textContent=film.muted?'Unmute':'Mute'};
document.querySelector('#watch').onclick=e=>{
  if(!dialog.showModal)return;
  e.preventDefault();
  players.find(s=>s.v===film).stopped=false;
  dialog.showModal();
  refresh();
};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=refresh;
refresh();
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
