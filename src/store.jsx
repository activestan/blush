import React, {createContext, useContext, useEffect, useState} from 'react';
import {products as seedProducts} from '../shared/catalog.js';
import {defaultContent as seedContent} from '../shared/content.js';
export const STATIC = import.meta.env.VITE_STATIC_PREVIEW === 'true';
export const asset = p => /^(data:|https:)/.test(p||'')?p:`${import.meta.env.BASE_URL}${(p||'').replace(/^\//,'')}`;
export const money = n => new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:0}).format(n);
export const priceFor = (p,l) => p.variants?.find(v=>v.length===Number(l))?.price ?? p.price + (Number(l)-p.lengths[0])*1500;
export const productLink = p => `product.html?id=${encodeURIComponent(p.id)}`;
export const shopLink = category => 'shop.html'+(category?'?category='+encodeURIComponent(category):'');
let csrf=null;
export async function api(url, body, method) {
 if(STATIC) throw new Error('This feature needs the live store backend and is unavailable on GitHub Pages.');
 const mutating=method?method!=='GET':body!==undefined;
 if(mutating&&!csrf){const me=await fetch('/api/auth/me',{credentials:'same-origin'}).then(r=>r.json());csrf=me.csrf;}
 const form=body instanceof FormData;
 const r=await fetch(url,{credentials:'same-origin',method:method||(mutating?'POST':'GET'),...(body!==undefined?{body:form?body:JSON.stringify(body)}:{}),headers:{...(!form?{'Content-Type':'application/json'}:{}),...(csrf?{'X-CSRF-Token':csrf}:{})}});
 const data=await r.json();if(data.csrf!==undefined)csrf=data.csrf;if(!r.ok)throw new Error(data.error||'Something went wrong. Please try again.');return data;
}

function saved(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
const Store=createContext(null);
export const useStore=()=>useContext(Store);
export function StoreProvider({children}){
 const preview=saved('blush-admin-demo-v1',null);
 const [products,setProducts]=useState(()=>STATIC?(preview?.products||seedProducts).filter(p=>!p.status||p.status==='active'):[]);
 const [content,setContent]=useState(()=>({...seedContent,...(STATIC?preview?.content:{})}));
 const [catalogReady,setCatalogReady]=useState(STATIC);
 useEffect(()=>{if(!STATIC)Promise.all([api('/api/products'),api('/api/content')]).then(([p,c])=>{setProducts(p);setContent(c);}).catch(()=>setToast('The store could not load. Please refresh.')).finally(()=>setCatalogReady(true));},[]);
 const [cart,setCart]=useState(()=>{const a=saved('blush-bag',[]);return Array.isArray(a)?a.filter(i=>typeof i.id==='string'&&Number.isInteger(i.quantity)&&i.quantity>0&&i.quantity<=20).map(i=>({...i,length:Number(i.length)})):[];});
 const [wish,setWish]=useState(()=>{const a=saved('blush-favourites',[]);return Array.isArray(a)?a.filter(id=>typeof id==='string'):[];});
 const [user,setUser]=useState(null),[authReady,setAuthReady]=useState(STATIC),[toast,setToast]=useState('');
 useEffect(()=>{localStorage.setItem('blush-bag',JSON.stringify(cart));},[cart]);
 useEffect(()=>{localStorage.setItem('blush-favourites',JSON.stringify(wish));},[wish]);
 useEffect(()=>{if(!STATIC)api('/api/auth/me').then(d=>setUser(d.user)).catch(()=>{}).finally(()=>setAuthReady(true));},[]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),3800);return()=>clearTimeout(t);},[toast]);
 const lines=cart.map(i=>({...i,product:products.find(p=>p.id===i.id)})).filter(i=>i.product&&i.product.lengths.includes(Number(i.length)));
 const subtotal=lines.reduce((s,i)=>s+priceFor(i.product,i.length)*i.quantity,0),count=cart.reduce((s,i)=>s+i.quantity,0);
 function add(p,length,quantity=1){setCart(prev=>{const exists=prev.find(i=>i.id===p.id&&i.length===length);return exists?prev.map(i=>i===exists?{...i,quantity:Math.min(20,i.quantity+quantity)}:i):[...prev,{id:p.id,length,quantity}];});setToast('A little luxury, added to your bag.');}
 function update(id,length,quantity){setCart(prev=>prev.map(i=>i.id===id&&i.length===length?{...i,quantity:Math.min(20,quantity)}:i).filter(i=>i.quantity>0));}
 function toggleWish(id){setWish(prev=>prev.includes(id)?prev.filter(i=>i!==id):[...prev,id]);}
 return <Store.Provider value={{products,content,catalogReady,cart,setCart,lines,subtotal,count,user,setUser,authReady,wish,toggleWish,add,update,toast,setToast}}>{children}</Store.Provider>;
}
