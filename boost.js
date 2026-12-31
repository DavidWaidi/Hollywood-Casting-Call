(() => {
  const byId = id => document.getElementById(id);
  const gate = byId('gate');
  const spinner = gate.firstElementChild;
  const campaign = byId('campaign');
  const plans = [...document.querySelectorAll('input[name="duration"]')];
  const selected = () => plans.find(plan => plan.checked);
  const price = () => selected().parentElement.querySelector('strong').textContent;
  plans.forEach(plan => plan.addEventListener('change', () => {
    byId('total').textContent = price();
  }));

  function step(review) {
    byId('choose').hidden = review;
    byId('review').hidden = !review;
    byId(review ? 'one' : 'two').removeAttribute('aria-current');
    byId(review ? 'two' : 'one').setAttribute('aria-current', 'step');
    byId(review ? 'review' : 'choose').querySelector('h2').focus();
  }
  byId('next').onclick = () => {
    byId('duration').textContent = selected().value + ' days';
    byId('price').textContent = price();
    step(true);
  };
  byId('edit').onclick = () => step(false);

  let request = 0;
  async function checkProfile() {
    const id = ++request;
    campaign.hidden = true;
    gate.hidden = false;
    gate.replaceChildren(spinner);
    try {
      const {data: {session}, error} = await client.auth.getSession();
      if (id !== request) return;
      if (error) throw error;
      if (!session) return location.replace('signin.html');
      if (!session.user.email_confirmed_at) return location.replace('confirmation.html');
      const result = await client.from('casting_applications')
        .select('first_name,last_name,status,profile_verified')
        .eq('user_id', session.user.id).maybeSingle();
      if (id !== request) return;
      if (result.error) throw result.error;
      const row = result.data;
      if (row?.status?.trim().toLowerCase() !== 'approved' || row.profile_verified !== true) {
        gate.textContent = 'Client Boost is available after application approval and profile verification.';
        return;
      }
      byId('person').textContent = [row.first_name, row.last_name].filter(Boolean).join(' ') || 'Your profile';
      gate.hidden = true;
      campaign.hidden = false;
    } catch {
      if (id === request) gate.textContent = 'We couldn’t check your profile. Please refresh to try again.';
    }
  }

  const config = window.HGC_CONFIG;
  if (!window.supabase || !config?.supabaseUrl || !config.supabasePublishableKey) {
    gate.textContent = 'Account services are unavailable. Please try again later.';
    return;
  }
  const client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
  client.auth.onAuthStateChange(event => {
    if (event === 'SIGNED_OUT') {
      ++request;
      campaign.hidden = true;
      location.replace('signin.html');
    } else if (event === 'SIGNED_IN') setTimeout(checkProfile, 0);
  });
  window.addEventListener('pageshow', checkProfile);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkProfile();
  });
})();
