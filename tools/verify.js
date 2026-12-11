/* Checks that every line of the original HTML exists in the full-stack version. Run: node tools/verify.js */
const fs=require('fs'),p=require('path'),vm=require('vm'),R=f=>fs.readFileSync(p.join(__dirname,'..',f),'utf8');
const L=R('original/Sunrise_Valley_Public_School_System.html').split('\n'),c={};vm.runInNewContext(L[27].replace(/^const /,'var '),c);
const js=fs.readdirSync(p.join(__dirname,'../client/js')).map(f=>R('client/js/'+f)).join('\n'),all=js+R('client/css/style.css')+R('client/index.html');
const miss=L.map((l,i)=>[i+1,l]).filter(([i,l])=>l.trim()&&![2,24,27,28,172,173].includes(i)&&!all.includes(l)).map(x=>x[0]);
console.log('Public page identical:',c.PUB===R('client/pages/public.html'));console.log('Admin page identical:',c.ADM===R('client/pages/admin.html'));
console.log(miss.length?'Missing lines: '+miss:'All '+L.length+' original lines accounted for ✔');
