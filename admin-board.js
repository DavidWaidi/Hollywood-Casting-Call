const publishForm=$('publishCall');
const boardNote=$('boardNote');
const boardDate=()=>new Date().toISOString().slice(0,10);
publishForm.elements.deadline.min=boardDate();

async function prepareArtwork(file){
  if(!file?.size)return null;
  if(file.size>12000000)throw Error('Choose an image under 12 MB.');
  const image=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,800/image.width,600/image.height);
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  image.close();
  const art=canvas.toDataURL('image/webp',.76);
  if(!art.startsWith('data:image/webp;')||art.length>=240000)throw Error('Choose a smaller image or publish without artwork.');
  return art;
}
publishForm.onsubmit=async event=>{
  event.preventDefault();
  const submit=publishForm.querySelector('.primary');
  submit.disabled=true;
  try{
    const row=Object.fromEntries(new FormData(publishForm));
    row.artwork=await prepareArtwork(row.artwork);
    row.featured=publishForm.elements.featured.checked;
    for(const name of ['title','role_name','company','location','description','compensation']){
      row[name]=row[name].trim();
      if(!row[name])throw Error('Please complete all required fields.');
    }
    if(row.deadline<boardDate())throw Error('Choose a current or future deadline.');
    const {error}=await supabaseClient.from('hgc_calls').insert(row);
    if(error)throw Error('Role could not be published. Check your access and try again.');
    publishForm.reset();
    boardNote.textContent='Role published.';
    await loadBoard();
  }catch(e){boardNote.textContent=e.message}
  finally{submit.disabled=false}
};
function boardButton(label,fn){
  const b=document.createElement('button');
  b.className='action';b.textContent=label;
  b.onclick=async()=>{
    b.disabled=true;
    try{await fn()}catch{alert('Update failed. Refresh the board and try again.')}
    finally{b.disabled=false}
  };
  return b;
}
async function loadBoard(){
  const out=$('boardRows');
  const spinner=document.createElement('span');spinner.className='site-spinner';spinner.role='status';spinner.ariaLabel='Loading roles';out.replaceChildren(spinner);
  try{
    const [list,entries]=await Promise.all([
      supabaseClient.from('hgc_calls').select('id,title,role_name,department,is_open,deadline,featured').order('created_at',{ascending:false}),
      supabaseClient.from('hgc_submissions').select('*').order('created_at',{ascending:false}),
      loadApplications()
    ]);
    if(list.error||entries.error)throw Error();
    out.textContent=list.data.length?'':'No roles published yet.';
    for(const c of list.data){
      const box=document.createElement('article');
      const subs=entries.data.filter(s=>s.call_id===c.id);
      const label=c.deadline<boardDate()?'Expired':c.is_open?'Open':'Closed';
      box.innerHTML='<strong>'+safe(c.role_name)+' · '+safe(c.title)+'</strong><p>'+safe([c.department,c.deadline,label,subs.length+' submissions'].join(' · '))+'</p>';
      async function update(fields){
        const {error}=await supabaseClient.from('hgc_calls').update(fields).eq('id',c.id).select('id').single();
        if(error)throw error;
        await loadBoard();
      }
      if(label!=='Expired')box.append(boardButton(c.is_open?'Close role':'Reopen role',()=>update({is_open:!c.is_open})),boardButton(c.featured?'Unfeature':'Feature',()=>update({featured:!c.featured})));
      for(const sub of subs){
        const app=applications.find(a=>a.id===sub.applicant_id);
        if(!app)continue;
        const line=document.createElement('div');
        line.className='row';
        const select=document.createElement('select');
        select.ariaLabel='Application status for '+fullName(app);
        for(const v of ['Submitted','Shortlisted','Invited','Selected','Not selected'])select.add(new Option(v,v));
        select.value=sub.stage;
        const note=document.createElement('input');
        note.placeholder='Message for applicant';note.ariaLabel=note.placeholder;note.value=sub.message;note.maxLength=1000;
        const save=boardButton('Save status',async()=>{
          if(select.value==='Invited'&&!note.value.trim()){note.focus();alert('Include audition instructions for the applicant.');return}
          const {data,error}=await supabaseClient.from('hgc_submissions').update({stage:select.value,message:note.value.trim(),updated_at:new Date().toISOString()})
            .eq('call_id',c.id).eq('applicant_id',app.id).eq('updated_at',sub.updated_at).select('updated_at').single();
          if(error)throw error;
          sub.updated_at=data.updated_at;
          save.textContent='Saved';
        });
        select.onchange=note.oninput=()=>save.textContent='Save status';
        line.append(boardButton(fullName(app),()=>viewApplicant(app.id)),select,note,save);
        box.append(line);
      }
      out.append(box);
    }
  }catch{out.textContent='Unable to load roles. Refresh the board to try again.'}
}
$('reloadBoard').onclick=loadBoard;
