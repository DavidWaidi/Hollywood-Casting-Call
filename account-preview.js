// Presentation only when the hosted preview has no authentication configuration.
if (!window.HGC_CONFIG?.supabaseUrl || !window.HGC_CONFIG?.supabasePublishableKey || !window.supabase) {
  document.getElementById('previewNotice').hidden = false;
  document.querySelectorAll('main input, main button').forEach(control => control.disabled = true);
}
