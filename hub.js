let board = null, hubBusy = false, hubLast = 0;
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function action(text, fn, cls='quiet'){
  const b=el('button',text,cls);
  b.type='button';
  b.onclick=fn;
  return b;
}
const dateLabel = date => date ? new Date(date.length===10?date+'T12:00:00':date).toLocaleDateString('en-US',{day:'numeric',month:'short',year:'numeric'}) : '';
const todayUTC = () => new Date().toISOString().slice(0,10);
const openCall = c => c.is_open && c.deadline>=todayUTC();
const matchesDept = c => c.department==='All'||c.department===application.department;
function hubProfile(row){
  $('welcome').textContent='Welcome back, '+(row.first_name||'there');
  $('hubDate').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  const facts=$('portfolioFacts');
  facts.replaceChildren();
  for(const [label,value] of [['Location',profile.location],['Department',row.department],['Position',row.job_title],['Experience',row.experience],['Production',row.production],['Company',row.company],['Available to travel',row.travel],['Portfolio',row.portfolio_url]]){
    if(!value)continue;
    const dd=el('dd',value);
    if(label==='Portfolio' && /^https?:\/\//i.test(value)){
      const a=el('a','View portfolio ↗');
      a.href=value;a.rel='noopener noreferrer';a.target='_blank';dd.replaceChildren(a);
    }
    facts.append(el('dt',label),dd);
  }
  $('tips').replaceChildren();
  const missing=[];
  if(!row.headshot_path && !profile.photo)missing.push('Add a headshot');
  if(!row.portfolio_url)missing.push('Add your showreel or portfolio');
  if(!row.experience)missing.push('Update your experience');
  if(!document.querySelector('.bio').textContent.trim())missing.push('Write your bio');
  if(!missing.length)$('tips').append(el('p','Your core details are complete. Keep your work samples up to date.'));
  missing.forEach(label=>$('tips').append(action(label+' →',()=>{
    showScreen('profile');
    if(label.includes('headshot')||label.includes('bio'))openEdit();
    else {
      $('editDetails').click();
      detailsForm.elements[label.includes('experience')?'experience':'portfolio_url'].focus();
    }
  })));
  $('tips').append(action('Review profile ↗',()=>showScreen('profile')));
  if(!$('findDept').options[1]){
    for(const opt of detailsForm.elements.department.options)if(opt.value)$('findDept').add(new Option(opt.text,opt.value));
    $('findDept').onchange=$('findCall').oninput=discover;
  }
}
function callCard(c){
  const card=action('',()=>showCall(c),'call-card');
  const image=el('img');
  image.alt='';image.src=c.artwork||'camera.webp';image.loading='lazy';
  card.append(image,el('small',c.featured?'Featured · '+c.department:c.department),el('strong',c.role_name),el('span',c.title+' · '+c.company),el('span',c.location+' · '+c.compensation),el('small','Apply by '+dateLabel(c.deadline)+' →'));
  return card;
}
function discover(){
  if(castingPaused())return;
  if(!board)return;
  const term=$('findCall').value.trim().toLowerCase(),dept=$('findDept').value;
  const list=board.calls.filter(c=>openCall(c)&&(!dept||c.department===dept||c.department==='All')&&[c.title,c.company,c.role_name,c.location,c.department].join(' ').toLowerCase().includes(term));
  $('discoverList').replaceChildren(...list.map(callCard));
  if(!list.length)$('discoverList').append(el('p',term||dept?'No openings match these filters.':'There are no open casting calls right now. New roles will appear here when the agency publishes them.','hub-panel'));
}
function showCall(c){
  if(castingPaused())return;
  const box=$('callInfo'), dialog=$('callDialog');
  box.replaceChildren(el('div',c.company,'kicker'),el('h2',c.role_name),el('p',c.title+' · '+c.department),el('p',c.description),el('p',c.location+' · '+c.compensation),el('p','Deadline: '+dateLabel(c.deadline)+' (UTC)'));
  if(c.experience)box.append(el('p','Preferred experience: '+c.experience));
  const existing=board.subs.find(s=>s.call_id===c.id);
  if(existing)box.append(el('strong',existing.stage),el('p',existing.message));
  else if(!openCall(c))box.append(el('p','Applications are closed.'));
  else if(!matchesDept(c))box.append(el('p','This role is open to the '+c.department+' department.'));
  else{
    const msg=el('p','The agency will review your submitted application details and files.');msg.role='status';
    const apply=action('Submit my profile',async()=>{
      apply.disabled=true;
      try{
        const {error}=await supabaseClient.from('hgc_submissions').insert({call_id:c.id,applicant_id:application.id});
        if(error && error.code!=='23505')throw error;
        msg.textContent=error?'You already applied for this role.':'Application submitted.';
        apply.replaceWith(action('View applications',()=>{dialog.close();showScreen('tracking')},'primary'));
        await refreshHub(true);
      }catch{
        msg.textContent='Couldn’t submit. Check that this call is still open and try again.';
        apply.disabled=false;
      }
    },'primary');
    box.append(msg,apply);
  }
  dialog.showModal();
}
function drawHub(){
  const {calls,subs,auditions,count}=board;
  const score=c=>Number(c.department===application.department)*8+Number(c.experience && c.experience===application.experience)*4+Number(c.production && c.production===application.production)*2+Number(c.featured);
  const picks=calls.filter(c=>openCall(c)&&matchesDept(c)&&!subs.some(s=>s.call_id===c.id)).sort((a,b)=>score(b)-score(a)).slice(0,8);
  const holder=$('matches');
  holder.replaceChildren();
  holder.className=picks.length?'call-strip':'cinema';
  if(picks.length)holder.append(...picks.map(callCard));
  else holder.append(el('span',application.department||'Casting','kicker'),el('h3','Your next role'),el('p','No new matches right now. We’ll show relevant roles here as the agency publishes them.'),action('Browse opportunities →',()=>showScreen('discover'),'primary'));
  discover();
  const invited=subs.filter(s=>s.stage==='Invited');
  $('viewCount').textContent=count;
  $('shortCount').textContent=subs.filter(s=>s.stage==='Shortlisted').length;
  $('inviteCount').textContent=invited.length+auditions.filter(a=>a.audition_date>=todayUTC()&&!/cancel|complete/i.test(a.status)).length;
  const activity=[], apps=$('myCalls'), invites=$('invites');
  apps.replaceChildren(); invites.replaceChildren();
  function line(parent,title,sub,note){
    const item=el('div',null,'hub-line');
    item.append(el('strong',title),el('p',sub));
    if(note)item.append(el('p',note));
    parent.append(item);return item;
  }
  for(const s of subs){
    const call=calls.find(c=>c.id===s.call_id);
    const title=call?call.role_name+' · '+call.title:'Casting application';
    const item=line(apps,title,s.stage+' · '+dateLabel(s.updated_at),s.message);
    if(call)item.append(action('View role →',()=>showCall(call)));
    if(s.stage==='Invited')line(invites,title,'Invitation from the agency',s.message);
    activity.push([s.updated_at,s.stage+' · '+title]);
  }
  for(const a of auditions){
    line(invites,a.audition_type||'Audition',[dateLabel(a.audition_date),a.audition_time?.slice(0,5),a.status].filter(Boolean).join(' · '),a.location_instructions);
    activity.push([a.created_at,'Audition update · '+dateLabel(a.audition_date)]);
  }
  if(!apps.childElementCount)apps.append(el('p','You haven’t applied for any roles yet.'),action('Discover roles →',()=>showScreen('discover')));
  if(!invites.childElementCount)invites.append(el('p','Your invitations and scheduled auditions will appear here.'));
  if(application.last_admin_view_at)activity.push([application.last_admin_view_at,'A casting administrator viewed your profile']);
  for(const c of picks)activity.push([c.created_at,'New opportunity · '+c.role_name]);
  $('activity').replaceChildren();
  activity.sort((a,b)=>new Date(b[0])-new Date(a[0])).slice(0,5).forEach(([date,title])=>line($('activity'),title,dateLabel(date)));
  if(!activity.length)line($('activity'),application.profile_verified?'Profile verified':'Application approved','Your profile is available for casting review.');
}
async function refreshHub(force=false){
  if(castingPaused())return refreshViews(force);
  if(!application||accountStage(application)==='pending'){
    board=null; $('callDialog').close();return;
  }
  if(hubBusy){if(force)hubLast=0;return}
  if(!force&&board&&Date.now()-hubLast<55000)return;
  hubBusy=true;hubLast=Date.now();
  const id=application.id;
  try{
    const results=await Promise.all([
      supabaseClient.from('hgc_calls').select('*').order('featured',{ascending:false}).order('created_at',{ascending:false}),
      supabaseClient.from('hgc_submissions').select('*').eq('applicant_id',id).order('updated_at',{ascending:false}),
      supabaseClient.rpc('hgc_my_auditions'),
      supabaseClient.from('hgc_profile_views').select('id',{count:'exact',head:true}).eq('applicant_id',id).gte('viewed_at',new Date(Date.now()-30*86400000).toISOString())
    ]);
    if(results.some(r=>r.error))throw Error('Board unavailable');
    if(application.id!==id||accountStage(application)==='pending')return;
    board={calls:results[0].data,subs:results[1].data,auditions:results[2].data,count:results[3].count};
    $('hubAlert').replaceChildren();
    drawHub();
  }catch{
    $('hubAlert').replaceChildren(action('Unable to refresh casting activity. Retry →',()=>refreshHub(true)));
    if(!board)for(const key of ['matches','discoverList','myCalls','invites'])$(key).replaceChildren(action('Reload opportunities →',()=>refreshHub(true)));
  }finally{hubBusy=false;if(!hubLast)refreshHub(true)}
}

function castingPaused(){return document.body.hasAttribute('data-casting-paused')}
let viewRequest=0, lastViewLoad=0;
function resetViews(){
  viewRequest++;
  lastViewLoad=0;
  $('activity').replaceChildren();
  $('viewCount').textContent='–';
}
async function refreshViews(force=true,offset=0){
  if(!application||accountStage(application)==='pending')return;
  if(!force&&Date.now()-lastViewLoad<12000)return;
  const request=++viewRequest, verified=application.profile_verified===true;
  const area=$('activity');
  try{
    const {data,error}=await supabaseClient.rpc('hgc_recent_profile_views',{page_offset:offset});
    if(request!==viewRequest)return;
    if(error||!data||!Array.isArray(data.views))throw Error();
    lastViewLoad=Date.now();
    $('viewCount').textContent=data.count;
    if(!offset)area.replaceChildren();
    area.querySelector('.more-views')?.remove();
    for(const visit of data.views){
      const named=verified && visit.name;
      const line=el('div',null,'hub-line');
      line.append(el('strong',named?visit.name+' viewed your profile':'Someone viewed your profile'),
        el('p',new Date(visit.at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})));
      area.append(line);
    }
    if(!data.count)area.append(el('p','No profile views in the last 30 days.'));
    const next=offset+data.views.length;
    if(next<data.count)area.append(action('Show more views',()=>refreshViews(true,next),'quiet more-views'));
    if(next>10)lastViewLoad=Date.now()+45000;
    $('hubAlert').replaceChildren();
  }catch{
    if(request===viewRequest)$('hubAlert').replaceChildren(action('Couldn’t refresh profile views. Retry →',()=>refreshViews()));
  }
}
