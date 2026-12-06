// Supabase client — config.js se keys uthata hai
(function(){
  const cfg = window.SHOP_CONFIG;
  if(!cfg) { console.error("config.js not loaded"); return; }
  
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    window.supabase = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  } else {
    console.error("Supabase library CDN load nahi hui.");
  }
})();
