/* ===== Backend sync: loads saved state from the API and saves every change ===== */
const API={async get(u){const r=await fetch(u);if(!r.ok)throw new Error(r.status);return r.json()},
  async put(u,b){return fetch(u,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})}};
const snap=()=>JSON.stringify({DB,EXM,BF});
let lastSaved='';
async function loadState(){try{const s=await API.get('/api/state');if(s&&s.DB){Object.keys(s.DB).forEach(k=>DB[k]=s.DB[k]);
  Object.keys(EXM).forEach(k=>delete EXM[k]);Object.assign(EXM,s.EXM||{});Object.assign(BF,s.BF||{})}else await API.put('/api/state',JSON.parse(snap()));lastSaved=snap()}
  catch(e){console.warn('Offline mode – backend not reachable',e)}}
async function saveState(){const s=snap();if(s==lastSaved)return;try{const r=await API.put('/api/state',JSON.parse(s));if(r.ok)lastSaved=s}catch(e){}}
setInterval(saveState,3000);addEventListener('beforeunload',()=>{const s=snap();if(s!=lastSaved)navigator.sendBeacon('/api/state/beacon',new Blob([s],{type:'application/json'}))});
