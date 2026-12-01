import express from 'express';
import { products } from './shared/catalog.js';
import { createServer as createViteServer } from 'vite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

if (fs.existsSync('.env') && process.loadEnvFile) process.loadEnvFile('.env');
const app = express();
app.disable('x-powered-by');
app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','strict-origin-when-cross-origin');if(req.path.startsWith('/api/'))res.set('Cache-Control','no-store');next();});
app.set('trust proxy', 1);
app.use(express.json({ limit: '40kb' }));
const dataDir = path.resolve('data');
fs.mkdirSync(dataDir, { recursive: true });
const dbFile = path.join(dataDir, 'store.json');
const readDB = () => fs.existsSync(dbFile) ? JSON.parse(fs.readFileSync(dbFile, 'utf8')) : { users: [], sessions: [], orders: [], subscribers: [] };
const saveDB = db => fs.writeFileSync(dbFile, JSON.stringify(db, null, 2), { mode: 0o600 });

const priceFor = (p, length) => p.price + (Number(length) - p.lengths[0]) * 1500;
const cookie = req => { const match = (req.headers.cookie || '').match(/(?:^|;\s*)blush_session=([^;]+)/); return match?.[1]; };
function getUser(req) { const db = readDB(); const session = db.sessions.find(s => s.token === cookie(req) && s.expires > Date.now()); return session && db.users.find(u => u.id === session.userId); }
const publicUser = u => u ? { id: u.id, name: u.name, email: u.email } : null;
function setSession(res, db, user) { const token = randomBytes(32).toString('hex'); db.sessions = db.sessions.filter(s => s.expires > Date.now()); db.sessions.push({ token, userId: user.id, expires: Date.now() + 7 * 86400000 }); saveDB(db); res.cookie('blush_session', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 86400000 }); }
const attempts = new Map();
app.use('/api/auth', (req,res,next) => { if(req.method !== 'POST') return next(); const ip=req.ip; const a=attempts.get(ip)||{n:0,t:Date.now()}; if(Date.now()-a.t>900000){a.n=0;a.t=Date.now();} a.n++;attempts.set(ip,a); if(a.n>40)return res.status(429).json({error:'Too many attempts. Please try again in 15 minutes.'});next(); });
app.get('/api/products', (req,res) => res.json(products));
app.get('/api/auth/me', (req,res) => res.json({user:publicUser(getUser(req))}));
app.post('/api/auth/signup', (req,res) => {
 const { name, email, password } = req.body;
 if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '') || typeof password !== 'string' || password.length < 8 || password.length > 128) return res.status(400).json({error:'Please enter your name, a valid email, and a password of 8–128 characters.'});
 const db=readDB(); const normalized=email.trim().toLowerCase();
 if(db.users.some(u=>u.email===normalized))return res.status(409).json({error:'An account with this email already exists. Please sign in.'});
 const salt=randomBytes(16).toString('hex'); const user={id:randomBytes(12).toString('hex'),name:name.trim().slice(0,100),email:normalized,salt,hash:scryptSync(password,salt,64).toString('hex')}; db.users.push(user);setSession(res,db,user);res.json({user:publicUser(user)});
});
app.post('/api/auth/signin', (req,res) => {const {email,password}=req.body;if(typeof email!=='string')return res.status(400).json({error:'Please enter your email address.'});const db=readDB();const user=db.users.find(u=>u.email===(email||'').trim().toLowerCase());if(!user || typeof password!=='string' || password.length>128 || !timingSafeEqual(Buffer.from(user.hash,'hex'),scryptSync(password,user.salt,64)))return res.status(401).json({error:'That email and password don’t match. Please try again.'});setSession(res,db,user);res.json({user:publicUser(user)});});
app.post('/api/auth/signout', (req,res) => {const db=readDB();db.sessions=db.sessions.filter(s=>s.token!==cookie(req));saveDB(db);res.clearCookie('blush_session');res.json({ok:true});});
app.post('/api/newsletter',(req,res)=>{const email=typeof req.body.email==='string'?req.body.email.trim().toLowerCase():'';if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:'Please enter a valid email.'});const db=readDB();if(!db.subscribers.includes(email))db.subscribers.push(email);saveDB(db);res.json({ok:true});});
app.get('/api/payment-status',(req,res)=>res.json({configured:!!process.env.FLW_SECRET_KEY}));
app.post('/api/checkout',async(req,res)=>{
 const user=getUser(req);if(!user)return res.status(401).json({error:'Please sign in to continue.'});
 const {items,shipping}=req.body;
 if(!Array.isArray(items)||!items.length||items.length>50)return res.status(400).json({error:'Your bag is empty or has too many items.'});
 if(!shipping||!['name','phone','address','city','state'].every(k=>typeof shipping[k]==='string'&&shipping[k].trim()&&shipping[k].length<=200))return res.status(400).json({error:'Please complete your delivery details.'});
 let subtotal=0;const validated=[];
 for(const item of items){const p=products.find(p=>p.id===item.id);if(!p||!p.lengths.includes(Number(item.length))||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>20)return res.status(400).json({error:'Please check the items in your bag.'});const price=priceFor(p,item.length);subtotal+=price*item.quantity;validated.push({id:p.id,name:p.name,length:item.length,quantity:item.quantity,price});}
 const delivery=subtotal>=150000?0:shipping.state==='FCT - Abuja'?3500:5000;const amount=subtotal+delivery;
 if(!process.env.FLW_SECRET_KEY)return res.status(503).json({error:'Online payments are not live yet. Your bag is saved — please check back soon.'});
 const ref='BNB-'+Date.now()+'-'+randomBytes(4).toString('hex');const db=readDB();db.orders.push({ref,userId:user.id,items:validated,shipping,amount,delivery,status:'pending',created:new Date().toISOString()});saveDB(db);
 try {const base=process.env.PUBLIC_URL||`${req.protocol}://${req.get('host')}`;const response=await fetch('https://api.flutterwave.com/v3/payments',{method:'POST',headers:{Authorization:`Bearer ${process.env.FLW_SECRET_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({tx_ref:ref,amount,currency:'NGN',redirect_url:base+'/checkout.html?payment=return',customer:{email:user.email,name:shipping.name,phonenumber:shipping.phone},customizations:{title:'Blush N Bundles',description:'Pretty hair. Pretty prices.'}}),signal:AbortSignal.timeout(20000)});const data=await response.json();if(data.status!=='success'||!data.data?.link)throw Error('Unable to initialize payment.');res.json({url:data.data.link});}catch(e){res.status(502).json({error:'We couldn’t connect to our payment provider. Please try again. Your bag is safe.'});}
});
app.get('/api/orders/verify',async(req,res)=>{
 const user=getUser(req);if(!user)return res.status(401).json({error:'Please sign in to view this payment.'});
 const {transaction_id,tx_ref}=req.query;const db=readDB();const order=db.orders.find(o=>o.ref===tx_ref&&o.userId===user.id);if(!order)return res.status(404).json({error:'Order not found.'});if(order.status==='paid')return res.json({paid:true,order});
 if(!process.env.FLW_SECRET_KEY||!/^\d+$/.test(transaction_id||''))return res.json({paid:false});
 try{const r=await fetch(`https://api.flutterwave.com/v3/transactions/${transaction_id}/verify`,{headers:{Authorization:`Bearer ${process.env.FLW_SECRET_KEY}`},signal:AbortSignal.timeout(20000)});const {data}=await r.json();if(data?.status==='successful'&&data.tx_ref===order.ref&&data.currency==='NGN'&&Number(data.amount)===order.amount){const fresh=readDB();const saved=fresh.orders.find(o=>o.ref===order.ref);saved.status='paid';saved.transactionId=String(transaction_id);saveDB(fresh);return res.json({paid:true,order:saved});}res.json({paid:false});}catch{res.status(502).json({error:'Payment verification is taking longer than expected. Refresh to check again.'});}
});
app.get('/api/orders',(req,res)=>{const user=getUser(req);if(!user)return res.status(401).json({error:'Please sign in.'});res.json(readDB().orders.filter(o=>o.userId===user.id&&o.status==='paid'));});
app.use('/api', (req,res)=>res.status(404).json({error:'Not found.'}));
if(process.env.NODE_ENV==='production'){
 app.use(express.static('dist'));
 app.get('*',(req,res)=>res.sendFile(path.resolve('dist/index.html')));
}else{
 const vite=await createViteServer({server:{middlewareMode:true,allowedHosts:true,fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/data/**','**/server.js']}},appType:'spa'});app.use(vite.middlewares);
}
const port=Number(process.env.PORT)||3000;
app.listen(port,'0.0.0.0',()=>console.log(`Blush N Bundles is ready on port ${port}`));
