(() => {
  const root = document.documentElement;
  const links = Array.from(document.querySelectorAll('a[href="apply.html"]'), link => ({
    link, label: link.textContent, explore: !!link.closest('.tickets')
  }));
  function render(session) {
    const signedIn = !!session?.user;
    root.toggleAttribute('data-member', signedIn);
    for (const {link, label, explore} of links) {
      link.href = signedIn ? (explore ? '#categories' : 'profile.html') : 'apply.html';
      link.textContent = signedIn && !explore ? 'Dashboard' : label;
    }
    delete root.dataset.checking;
  }

  const config = window.HGC_CONFIG;
  if (!window.supabase || !config?.supabaseUrl || !config.supabasePublishableKey) return render(null);
  const client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
  client.auth.onAuthStateChange((event, session) => render(session));
  window.addEventListener('pageshow', event => {
    if (event.persisted) client.auth.getSession().then(({data}) => render(data.session));
  });
})();
