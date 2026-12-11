const fs=require('fs'),path=require('path');const F=path.join(__dirname,'data','db.json');
let cache=null;
const load=()=>{if(cache)return cache;try{cache=JSON.parse(fs.readFileSync(F,'utf8'))}catch{cache=null}return cache};
const save=s=>{cache=s;fs.writeFileSync(F+'.tmp',JSON.stringify(s));fs.renameSync(F+'.tmp',F)};
const reset=()=>{cache=null;try{fs.unlinkSync(F)}catch{}};
module.exports={load,save,reset};
