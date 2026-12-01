// Test-only preload: never import in the application or use with a real merchant.
import fs from 'node:fs';
import nodemailer from 'nodemailer';
const original=globalThis.fetch;const checkouts=[];
const record=value=>fs.appendFileSync(process.env.MOCK_LOG,JSON.stringify(value)+'\n');
const response=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
globalThis.fetch=async(url,options={})=>{const u=String(url);if(u==='https://api.flutterwave.com/v3/payments'){const p=JSON.parse(options.body);checkouts.push(p);return response({status:'success',data:{link:'https://checkout.example.invalid/'+checkouts.length}});}if(u.startsWith('https://api.flutterwave.com/v3/transactions/')){const id=Number(u.split('/').at(-2));const o=checkouts[id===6?1:0];return response({status:'success',data:{id,tx_ref:id===5?'wrong-ref':o.tx_ref,amount:id===2?o.amount+1:o.amount,currency:id===3?'USD':'NGN',status:id===4?'failed':'successful'}});}if(u.startsWith('https://api.telegram.org/')){record({channel:'telegram',...JSON.parse(options.body)});return response({ok:true});}return original(url,options);};
nodemailer.createTransport=()=>({sendMail:async message=>{record({channel:'email',...message});return {accepted:[message.to]};},close(){}});
