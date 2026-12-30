(()=>{
 const root=document.querySelector('.premiere'), photos=[...root.querySelectorAll('img')], controls=[...root.querySelectorAll('.takes button')], play=controls.pop()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const titles=root.querySelectorAll(".billing h1 span")
 let current=0,paused=reduced.matches,timer,visible=true,queued=false
 function schedule(){
  clearTimeout(timer)
  play.classList.toggle('stopped',paused)
  play.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow')
  if(!paused&&visible&&!document.hidden)timer=setTimeout(()=>select((current+1)%photos.length),6400)
 }
 function select(n){
  current=n
  titles.forEach((title,i)=>{
   title.classList.toggle("active",i===n)
   title.setAttribute("aria-hidden",i!==n)
  })
  photos.forEach((img,i)=>{img.classList.toggle('live',i===n);controls[i].setAttribute('aria-pressed',i===n)})
  schedule()
 }
 controls.forEach((button,i)=>button.onclick=()=>select(i))
 play.onclick=()=>{paused=!paused;schedule()}
 function scroll(){
  queued=false
  const box=root.getBoundingClientRect(),d=reduced.matches?0:Math.max(0,Math.min(box.height,-box.top))
  root.style.setProperty('--drift',d*.11+'px')
  root.style.setProperty('--lift',-d*.055+'px')
 }
 addEventListener('scroll',()=>{if(visible&&!queued){queued=true;requestAnimationFrame(scroll)}},{passive:true})
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;scroll();schedule()}).observe(root)
 document.addEventListener('visibilitychange',schedule)
 reduced.addEventListener('change',()=>{paused=reduced.matches;scroll();schedule()})
 select(0)
})()
