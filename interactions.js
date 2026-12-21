const root = document.documentElement;
const overview = document.querySelector('#overview');
const files = [...document.querySelectorAll('.detail')];
const dock = document.querySelector('.dock');
const menu = document.querySelector('.menu');
const hero = document.querySelector('.hero');
const motion = document.querySelector('.motion');
const preference = matchMedia('(prefers-reduced-motion:reduce)');
let currentFile, isStill = preference.matches, lastTrigger, lastY = 0, transition;
const statement = document.querySelector('.statement');
const words = statement.textContent.split(' ').map(word => {
  const span=document.createElement('span');
  span.textContent=word;
  return span;
});
statement.replaceChildren(...words.flatMap(el=>[el,' ']));
const sections = [...document.querySelectorAll('#overview section,footer')];
const routes = new Map([...sections,...files].map(t=>['#'+t.id,t]));
const setMenu = (expanded) => {
  dock.classList.toggle('open',expanded);
  menu.setAttribute('aria-expanded',String(expanded));
};
menu.addEventListener('click',()=>{
  const expanded=!dock.classList.contains('open');
  setMenu(expanded);
  if(expanded) dock.querySelector('nav a').focus({preventScroll:true});
});
document.addEventListener('pointerdown',e=>{ if(!dock.contains(e.target)) setMenu(false); });
dock.addEventListener('focusout',e=>{ if(e.relatedTarget&&!dock.contains(e.relatedTarget)) setMenu(false); });
function showNumber(el) {
  if(isStill) return;
  let start;
  const value=Number(el.dataset.count);
  function count(now) {
    if(!start) start=now;
    const k=isStill?1:Math.min(1,(now-start)/1050);
    el.textContent=Math.round(value*(1-(1-k)**3));
    if(k<1) requestAnimationFrame(count);
  }
  requestAnimationFrame(count);
}
const observer = new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries) {
    if(!isIntersecting)continue;
    target.classList.add('revealed');
    if(target.classList.contains('exhibit'))target.classList.add('exhibit-in-view');
    if(target.matches('.figures a'))target.querySelectorAll('[data-count]').forEach(showNumber);
    observer.unobserve(target);
  }
},{rootMargin:'0px 0px -5%'});
document.querySelectorAll('.rise').forEach(el=>observer.observe(el));
// Reveal information in reading order, independently of the diagrams' own
// drawing and stage animations. Never transform a sticky story's container.
for (const file of files) {
  file.querySelectorAll([
    '.case-brief>div', '.stats>div', '.cards article', '.field-notes article',
    '.diagram-context', '.section>.eyebrow', '.section>h2:not(.sr-only)',
    '.change-checkpoints h2', '.change-checkpoints dl', '.revision-criteria>div',
    '.revision-study>p', '.diagram-story figcaption', '.file-body>.record-track figcaption',
    '.product-map>p', '.system-group'
  ].join(',')).forEach(el=>{
    el.classList.add('read-in');
    observer.observe(el);
  });
}
document.querySelectorAll('.bom-study,.record-track,.revision-study,.cycle-time,.impact-grid,.bom-hierarchy,.process,.product-map,.field-notes').forEach(el=>{
  el.classList.add('exhibit');
  observer.observe(el);
});
document.querySelectorAll('.figures a').forEach((el,i)=>{el.style.setProperty('--delay',i*80+'ms');el.setAttribute('aria-label',el.innerText.replaceAll('\n',' '))});
const pointerFine=matchMedia('(hover:hover) and (pointer:fine)');
function tilt(el,scene=false) {
  let frame;
  const reset=()=>{cancelAnimationFrame(frame);for(const v of ['--x','--y','--rx','--ry'])el.style.removeProperty(v)};
  el.addEventListener('pointermove',event=>{
    if(isStill||!pointerFine.matches||event.pointerType==='touch')return;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const rect=el.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width-.5,y=(event.clientY-rect.top)/rect.height-.5;
      if(scene){el.style.setProperty('--x',x*18+'px');el.style.setProperty('--y',y*13+'px')}
      else{el.style.setProperty('--ry',x*18+'deg');el.style.setProperty('--rx',-y*14+'deg')}
    });
  },{passive:true});
  el.addEventListener('pointerleave',reset);
}
tilt(hero,true);
document.querySelectorAll('.polaroid,.cover,.hero-model').forEach(el=>tilt(el));
const stackedTracks = matchMedia('(max-width: 650px)');
const diagramSteps = new Map(files.map(file => [file, [
  ...[...file.querySelectorAll('.record-track')].map(figure => ({
    path: figure.querySelector('.track-steps'),
    steps: [...figure.querySelectorAll('.track-steps > li')].map(node => [node]),
    story: figure.closest('.diagram-story'),
    isTrack: true
  })),
  ...[...file.querySelectorAll('.bom-study')].map(figure => ({
    path: figure.querySelector('svg'),
    story: figure.closest('.diagram-story'),
    isDrawing: true,
    steps: [...figure.querySelectorAll('.bom-drawing, .bom-components, .bom-table')]
      .map((node, index) => [node, figure.querySelectorAll('.bom-legend span')[index]])
  })),
  ...[...file.querySelectorAll('.bom-hierarchy')].map(figure => ({
    path: figure.querySelector('.bom-tree'),
    story: figure.closest('.diagram-story'),
    steps: [
      '.bom-tree > li > .bom-node',
      '.bom-tree > li > ul > li > .bom-node',
      '.bom-tree > li > ul > li > ul > li > .bom-node'
    ].map(selector => [...figure.querySelectorAll(selector)])
  }))
]]));
for (const diagrams of diagramSteps.values()) {
  for (const diagram of diagrams) {
    if (!diagram.story) continue;
    diagram.panel = diagram.story.querySelector('figure');
    diagram.caption = diagram.story.querySelector('.story-current');
    diagram.notes = [...diagram.story.querySelectorAll('.story-notes li')];
    diagram.story.classList.add('story-ready');
    const controls = document.createElement('div');
    controls.className = 'story-scrub';
    diagram.buttons = diagram.notes.map((note, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = '0' + (index + 1);
      button.setAttribute('aria-label', 'Show step ' + (index + 1) + ', ' + note.querySelector('strong').textContent);
      button.addEventListener('click', () => {
        const travel = diagram.story.offsetHeight - diagram.panel.offsetHeight;
        const inset = parseFloat(getComputedStyle(diagram.panel).top);
        const start = window.scrollY + diagram.story.getBoundingClientRect().top - inset;
        window.scrollTo({ top: start + (index + .04) / diagram.steps.length * travel, behavior: 'smooth' });
      });
      controls.append(button);
      return button;
    });
    diagram.panel.append(controls);
    diagram.caption.hidden = false;
  }
}
// Fall back to a normally flowing, fully annotated figure when it cannot fit.
function sizeStories() {
  if (isStill) return;
  for (const diagram of diagramSteps.get(currentFile) || []) {
    if (!diagram.story) continue;
    diagram.story.classList.remove('static-story');
    if (getComputedStyle(diagram.panel).position !== 'sticky') continue;
    const inset = parseFloat(getComputedStyle(diagram.panel).top);
    const fits = diagram.panel.offsetHeight + inset + 6 <= innerHeight;
    diagram.story.classList.toggle('static-story', !fits);
  }
}
let progressFrame;

function highlightDiagramSteps() {
  if (isStill || !currentFile) return;
  const diagrams = diagramSteps.get(currentFile) || [];
  const viewport = window.innerHeight;

  for (const diagram of diagrams) {
    const bounds = diagram.path.getBoundingClientRect();
    const visible = bounds.bottom > 0 && bounds.top < viewport;
    let activeStep = -1;
    const pinned = diagram.story && getComputedStyle(diagram.panel).position === 'sticky';
    if (pinned) {
      const bounds = diagram.story.getBoundingClientRect();
      const travel = diagram.story.offsetHeight - diagram.panel.offsetHeight;
      const inset = parseFloat(getComputedStyle(diagram.panel).top);
      const within = Math.max(0, Math.min(1, (inset - bounds.top) / travel));
      const stage = Math.min(diagram.steps.length - 1, within * diagram.steps.length);
      activeStep = Math.floor(stage);
      if (diagram.isDrawing) {
        diagram.path.style.setProperty('--flow', stage);
      } else if (!diagram.isTrack) {
        diagram.story.style.setProperty('--root-segment', Math.min(1, stage));
        diagram.story.style.setProperty('--child-segment', Math.max(0, Math.min(1, stage - 1)));
      }
      diagram.steps.forEach(([node], index) => {
        node.style.setProperty('--segment', Math.max(0, Math.min(1, stage - index)));
      });
    } else if (visible && diagram.isTrack && stackedTracks.matches) {
      // In the mobile stack, the highlight follows the step crossing the reading line.
      activeStep = diagram.steps.map(([node]) =>
        node.getBoundingClientRect().top <= viewport * .66
      ).lastIndexOf(true);
    } else if (visible && bounds.top <= viewport * .8) {
      const distance = viewport * .52;
      const progress = (viewport * .8 - bounds.top) / distance;
      activeStep = Math.min(diagram.steps.length - 1, Math.floor(progress * diagram.steps.length));
    }
    if (activeStep === diagram.activeStep) continue;

    diagram.steps.forEach((nodes, index) => nodes.forEach(node => {
      node.classList.toggle('scroll-step-active', index === activeStep);
      node.classList.toggle('scroll-step-done', index < activeStep);
    }));
    if (diagram.caption && activeStep >= 0) {
      const note = diagram.notes[activeStep];
      diagram.buttons.forEach((button, i) => {
        if (i === activeStep) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      diagram.caption.dataset.step = activeStep + 1;
      if (diagram.activeStep != null && diagram.caption.animate) {
        diagram.caption.animate([{ opacity:.5, transform:'translateY(5px)' }, { opacity:1, transform:'none' }], {duration:300});
      }
      diagram.caption.querySelector('strong').textContent = note.querySelector('strong').textContent;
      diagram.caption.querySelector('p').textContent = note.querySelector('p').textContent;
    }
    diagram.activeStep = activeStep;
  }
}


const navLinks=[...dock.querySelectorAll('nav a')];
const projects=[...document.querySelectorAll('.project')];
// A sticky cover can be obscured by its successor during reverse keyboard traversal.
document.querySelector('.stack').addEventListener('focusin',event=>{
  const link=event.target.closest('.cover');
  if(!link || !link.matches(':focus-visible')) return;
  requestAnimationFrame(()=>{
    if(document.activeElement!==link)return;
    const {top,bottom,height}=link.getBoundingClientRect();
    if(top<70||bottom>innerHeight)link.scrollIntoView({block:height>innerHeight-100?'start':'center',behavior:'instant'});
  });
});
function scheduleProgress(){
  if(progressFrame)return;
  progressFrame=requestAnimationFrame(()=>{
    progressFrame=null;
    dock.classList.toggle('past',scrollY>70 || Boolean(currentFile));
    const section=currentFile?'work':sections.filter(t=>t.getBoundingClientRect().top<innerHeight*.48).at(-1)?.id;
    for(const a of navLinks) {
      if(a.hash==='#'+section)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    transition?.checkScroll();
    if(currentFile) {
      highlightDiagramSteps();
      if(!isStill) {
        const fraction=Math.max(0,Math.min(1,scrollY/Math.max(1,root.scrollHeight-innerHeight)));
        dock.style.setProperty('--read',fraction);
        const head=currentFile.querySelector('.record-hero');
        const offset=Math.max(0,Math.min(head.offsetHeight,scrollY));
        head.style.setProperty('--drift',offset+'px');
      }
      return;
    }
    if(isStill)return;
    if(scrollY<hero.offsetHeight)hero.style.setProperty('--s',scrollY+'px');
    const r=statement.getBoundingClientRect();
    const pct=(innerHeight*.95-r.top)/(innerHeight*.27+r.height*.65);
    words.forEach((w,i)=>w.classList.toggle('dim',i/words.length>pct));
    for(let i=0;i<projects.length-1;i++){
      const distance=projects[i+1].getBoundingClientRect().top;
      const progress=Math.min(1,Math.max(0,1-(distance-86)/innerHeight));
      projects[i].style.scale=String(1-progress*.066);
    }
  });
}
addEventListener('scroll',scheduleProgress,{passive:true});
addEventListener('resize',()=>{sizeStories();scheduleProgress()});
new ResizeObserver(scheduleProgress).observe(document.querySelector('main'));
const cycle=document.querySelector('.word-cycle');
const phrases=['PLM.','product data.','change control.'];
let cycleIndex=0;
setInterval(()=>{
  if(isStill||currentFile||document.hidden||cycle.getBoundingClientRect().top>innerHeight)return;
  cycleIndex=(cycleIndex+1)%phrases.length;
  cycle.textContent=phrases[cycleIndex];
  cycle.animate([{opacity:0,translate:'0 20px'},{opacity:1,translate:'none'}],{duration:500,easing:'ease-out'});
},3100);
function setStill(still) {
  isStill=still;
  transition?.cancel();
  root.toggleAttribute('data-still',still);
  motion.title=still?'Enable motion':'Pause motion';
  motion.setAttribute('aria-label',motion.title);
  motion.hidden=preference.matches;
  hero.style.removeProperty('--s');
  projects.forEach(p=>p.style.removeProperty('scale'));
  if(still) cycle.textContent=phrases[0];
  sizeStories();
  scheduleProgress();
}
preference.addEventListener('change',()=>setStill(preference.matches));
motion.addEventListener('click',()=>setStill(!isStill));
setStill(isStill);
for (const button of document.querySelectorAll('.track-replay')) {
  const track = button.closest('.record-track');
  button.hidden = false;
  let replayFrame;
  track.addEventListener('animationend', event => {
    if (event.animationName === 'pulse' && event.target.closest('li')?.matches(':last-child')) {
      track.classList.remove('replaying');
    }
  });
  button.addEventListener('click', () => {
    if (isStill) return;
    track.classList.remove('replaying','exhibit-in-view');
    cancelAnimationFrame(replayFrame);
    replayFrame = requestAnimationFrame(() => {
      replayFrame = requestAnimationFrame(() => track.classList.add('exhibit-in-view','replaying'));
    });
  });
}

const copyButton=document.querySelector('.copier'), email=document.querySelector('.mail a span');
copyButton.addEventListener('click',async()=>{
  let copied=false;
  try{await navigator.clipboard.writeText(email.textContent);copied=true}
  catch{
    const r=document.createRange(),selection=getSelection();
    r.selectNodeContents(email);selection.removeAllRanges();selection.addRange(r);
    try{copied=document.execCommand('copy')}catch{}
    if(copied) selection.removeAllRanges();
  }
  document.querySelector('.copy-status').textContent=copied?'Email address copied.':'Address selected. Use Copy to save it.';
});
function go(hash,initial=false,returning=false) {
  setMenu(false);
  transition?.cancel();
  const destination=routes.get(hash)||hero;
  const next=files.includes(destination)?destination:null;
  const previous=currentFile;
  const instant=initial||isStill||!Element.prototype.animate;
  const changing=previous!==next;
  const useReturn=previous&&!next&&lastTrigger&&destination!==hero&&
    ((hash==='#work'&&lastTrigger.classList.contains('cover'))||(returning&&lastTrigger.closest('section')===destination));
  if(next&&!previous&&!initial) lastY=scrollY;
  const swap=changing&&!instant;
  const departing=previous||overview;
  const nextLink=previous?.querySelector('.next-card');
  const source=previous ? (nextLink?.hash===hash ? nextLink : null) : lastTrigger;
  const card=swap&&next ? measureCard(source) : null;
  if(swap) pinScene(departing);
  currentFile=next;
  overview.hidden=Boolean(next)&&!(swap&&!previous);
  for(const f of files) f.hidden=f!==next&&!(swap&&f===previous);
  dock.classList.toggle('reading',Boolean(next));
  dock.style.setProperty('--read',0);
  dock.style.setProperty('--chapter',next?.style.getPropertyValue('--tone')||'');
  if(next){
    next.querySelector('.record-hero').style.removeProperty('--drift');
    next.querySelectorAll('.model-toggle').forEach(button=>{
      button.closest('figure').classList.remove('gathered','inspected');
      button.querySelector('span').textContent=button.dataset.close;
    });
    sizeStories();
  }
  const target=next?next.querySelector('h1'):useReturn?lastTrigger:destination;
  const y=useReturn?lastY:next||destination===hero?0:Math.max(0,scrollY+destination.getBoundingClientRect().top-60);
  if(!initial || next){
    if(!target.matches('a'))target.tabIndex=-1;
    target.focus({preventScroll:true});
  }
  scrollTo({top:y,behavior:instant||changing?'instant':'smooth'});
  if(useReturn) {
    const bounds=lastTrigger.getBoundingClientRect();
    if(bounds.bottom<=70||bounds.top>=innerHeight)lastTrigger.scrollIntoView({block:'center',behavior:'instant'});
  }
  if(swap) transition=blendStudy(departing,next,next?card:measureCard(useReturn?lastTrigger:null),!next);
  document.title=(next?next.querySelector('h1').textContent+' — ':'')+'Ravi Revanth — PLM Manager';
  scheduleProgress();
}
function navigate(hash,returning=false) {
  if(hash!==location.hash)history.pushState({},'',hash);
  go(hash,false,returning);
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
  const a=e.target.closest('a[href^="#"]');
  if(!a||!routes.has(a.hash))return;
  e.preventDefault();
  if(!currentFile&&files.includes(routes.get(a.hash))){
    lastTrigger=a;
  }
  if(currentFile&&a.closest('.dock'))lastTrigger=null;
  navigate(a.hash);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Tab') transition?.cancel();
  if(e.key==='Escape'){
    if(dock.classList.contains('open')){setMenu(false);menu.focus()}
    else if(currentFile) navigate('#work',true);
  }
});
addEventListener('popstate',()=>go(location.hash,false,true));
go(location.hash,true);

