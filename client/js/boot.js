/* ===== boot: fetch page templates + saved state, then render (was: show('pub')) ===== */
(async()=>{const [p,a]=await Promise.all(['pages/public.html','pages/admin.html'].map(u=>fetch(u).then(r=>r.text())));
PUB=p;ADM=a;await loadState();show('pub')})();
