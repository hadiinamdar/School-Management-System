require('dotenv').config();const express=require('express'),cors=require('cors'),path=require('path');
const app=express();app.use(cors());app.use(express.json({limit:'10mb'}));
app.use('/api',require('./routes/api'));
app.use(express.static(path.join(__dirname,'..','client')));
app.get('*',(q,s)=>s.sendFile(path.join(__dirname,'..','client','index.html')));
const P=process.env.PORT||3000;app.listen(P,()=>console.log(`Sunrise Valley running on http://localhost:${P}`));
