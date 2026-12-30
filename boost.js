const el=id=>document.getElementById(id);
const prices={30:500,60:950,90:1350};
function update(){
  const days=document.querySelector('input:checked').value;
  const price='$'+prices[days].toLocaleString('en-US');
  el('total').textContent=price;
  el('duration').textContent=days+' days';
  el('price').textContent=price+' USD';
}
function step(review){
  update();
  el('choose').hidden=review;
  el('review').hidden=!review;
  el(review?'one':'two').removeAttribute('aria-current');
  el(review?'two':'one').setAttribute('aria-current','step');
  el(review?'review':'choose').querySelector('h2').focus({preventScroll:true});
  document.querySelector('.progress').scrollIntoView({block:'start'});
}
document.querySelector('fieldset').onchange=update;
el('next').onclick=()=>step(true);
el('edit').onclick=()=>step(false);
async function openPlans(){
  const cfg=window.HGC_CONFIG;
  const back=document.querySelector('.back');
  if(cfg?.supabaseUrl && cfg?.supabasePublishableKey){
    await new Promise((resolve,reject)=>{
      const sdk=document.createElement('script');
      sdk.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      sdk.onload=resolve;sdk.onerror=reject;document.head.append(sdk);
    });
    const client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabasePublishableKey);
    const {data:{user}}=await client.auth.getUser();
    if(!user) return location.replace('signin.html');
    if(!user.email_confirmed_at || user.app_metadata?.profile_verified!==true) return location.replace('profile.html');
    const {data,error}=await client.from('casting_applications').select('first_name,last_name,status').eq('user_id',user.id).maybeSingle();
    if(error)throw error;
    if(data?.status!=='approved')return location.replace('profile.html');
    el('person').textContent=[data.first_name,data.last_name].join(' ');
  }else if(cfg && !cfg.supabaseUrl && !cfg.supabasePublishableKey){
    back.href='profile.html?preview=verified';
    el('person').textContent='Amara Cole (sample profile)';
  }else throw Error();
  update();
  el('gate').hidden=true;
  el('campaign').hidden=false;
}
openPlans().catch(()=>el('gate').textContent='We couldn’t check your profile. Please refresh to try again.');
