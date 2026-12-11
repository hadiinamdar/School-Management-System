/* dark mode now reaches the Public and Admin pages too */
const _show=show;let THM='';
function applyTheme(){for(const k in fr){try{if(THM)fr[k].contentDocument.documentElement.dataset.theme=THM}catch(e){}}}
show=function(v){if(v=='th'){const r=document.documentElement,dk=r.dataset.theme=='dark'||(!r.dataset.theme&&matchMedia('(prefers-color-scheme:dark)').matches);THM=dk?'light':'dark';r.dataset.theme=THM;applyTheme();return}_show(v);[30,300,1000].forEach(t=>setTimeout(applyTheme,t))};
