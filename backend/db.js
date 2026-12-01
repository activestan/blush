import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes,scryptSync} from 'node:crypto';
import {products as catalog} from '../shared/catalog.js';
import {defaultContent} from '../shared/content.js';
export const dataDir=path.resolve(process.env.DATA_DIR||'data');
fs.mkdirSync(path.join(dataDir,'media'),{recursive:true});
export const db=new Database(path.join(dataDir,'store.sqlite'));
db.pragma('journal_mode = WAL');db.pragma('foreign_keys = ON');db.pragma('busy_timeout = 5000');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'customer',status TEXT NOT NULL DEFAULT 'active',phone TEXT NOT NULL DEFAULT '',created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,csrf TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders(ref TEXT PRIMARY KEY,doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(id TEXT PRIMARY KEY,doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS outbox(id INTEGER PRIMARY KEY AUTOINCREMENT,orderRef TEXT NOT NULL,channel TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'queued',attempts INTEGER NOT NULL DEFAULT 0,nextAttempt INTEGER NOT NULL DEFAULT 0,lastError TEXT,sentAt TEXT,UNIQUE(orderRef,channel));
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT,actor TEXT NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY,created TEXT NOT NULL);
`);
export const now=()=>new Date().toISOString();
export const id=()=>randomBytes(12).toString('hex');
export function read(table,key){const keycol=table==='orders'?'ref':'id';const row=db.prepare(`SELECT doc FROM ${table} WHERE ${keycol}=?`).get(key);return row?JSON.parse(row.doc):null;}
export function all(table){return db.prepare(`SELECT doc FROM ${table}`).all().map(r=>JSON.parse(r.doc));}
export function put(table,key,doc){const keycol=table==='orders'?'ref':'id';db.prepare(`INSERT INTO ${table}(${keycol},doc) VALUES(?,?) ON CONFLICT(${keycol}) DO UPDATE SET doc=excluded.doc`).run(key,JSON.stringify(doc));return doc;}
export function audit(actor,action,target){db.prepare('INSERT INTO audit(actor,action,target,created) VALUES(?,?,?,?)').run(actor,action,target,now());}
export function addUser({name,email,password,role='customer',phone=''}){const salt=randomBytes(16).toString('hex');const u={id:id(),name,email:email.toLowerCase().trim(),salt,hash:scryptSync(password,salt,64).toString('hex'),role,status:'active',phone,created:now()};db.prepare('INSERT INTO users(id,name,email,salt,hash,role,status,phone,created) VALUES(@id,@name,@email,@salt,@hash,@role,@status,@phone,@created)').run(u);return u;}
export {defaultContent};
if(!read('settings','content'))put('settings','content',defaultContent);
if(!db.prepare('SELECT COUNT(*) AS n FROM products').get().n)for(const p of catalog)put('products',p.id,{...p,status:'active',variants:p.lengths.map(length=>({length,price:p.price+(length-p.lengths[0])*1500,stock:15})),created:now(),updated:now()});
// Import the previous local prototype once, keeping existing customer accounts/orders.
if(!read('settings','legacyImported')){
 const file=path.join(dataDir,'store.json');
 if(fs.existsSync(file)){
  const old=JSON.parse(fs.readFileSync(file,'utf8'));
  db.transaction(()=>{
   for(const u of old.users||[])db.prepare('INSERT OR IGNORE INTO users(id,name,email,salt,hash,role,status,phone,created) VALUES(?,?,?,?,?,?,?,?,?)').run(u.id,u.name,u.email,u.salt,u.hash,'customer','active','',now());
   for(const o of old.orders||[])put('orders',o.ref,{...o,paymentStatus:o.status==='paid'?'paid':'pending',fulfillment:'unfulfilled',source:'website',customer:old.users?.find(u=>u.id===o.userId)?{name:old.users.find(u=>u.id===o.userId).name,email:old.users.find(u=>u.id===o.userId).email}:null,archived:false,updated:now()});
  })();
 }
 put('settings','legacyImported',{done:true});
}
if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD){
 const email=process.env.ADMIN_EMAIL.toLowerCase().trim();const existing=db.prepare('SELECT * FROM users WHERE email=?').get(email);
 if(!existing){if(process.env.ADMIN_PASSWORD.length<12)throw new Error('ADMIN_PASSWORD must be at least 12 characters.');addUser({name:process.env.ADMIN_NAME||'Store owner',email,password:process.env.ADMIN_PASSWORD,role:'admin'});console.log('Owner account created. Remove ADMIN_PASSWORD from the environment after first startup.');}
 else if(existing.role!=='admin')throw new Error('ADMIN_EMAIL belongs to a customer. Choose a separate owner email; automatic promotion is not allowed.');
}
export function publicUser(u){if(!u)return null;const {salt,hash,...safe}=u;return safe;}
export function content(){return {...defaultContent,...read('settings','content')};}
