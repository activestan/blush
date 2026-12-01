import React, {createContext, useContext, useEffect, useState} from 'react';
import {products} from '../shared/catalog.js';
export const STATIC = import.meta.env.VITE_STATIC_PREVIEW === 'true';
export const asset = p => `${import.meta.env.BASE_URL}${p.replace(/^\//,'')}`;
export const money = n => new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:0}).format(n);
export const priceFor = (p,l) => p.price + (Number(l)-p.lengths[0])*1500;
export const productLink = p => `product.html?id=${encodeURIComponent(p.id)}`;
export const shopLink = category => 'shop.html'+(category?'?category='+encodeURIComponent(category):'');
export async function api(url, body) {
 if(STATIC) throw new Error('This feature needs the live store backend and is unavailable on GitHub Pages.');
 const r=await fetch(url,{credentials:'same-origin',...(body!==undefined?{method:'POST',body:JSON.stringify(body)}:{}),headers:{'Content-Type':'application/json'}});
 const data=await r.json();if(!r.ok)throw new Error(data.error||'Something went wrong. Please try again.');return data;
}
function saved(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
const Store=createContext(null);
export const useStore=()=>useContext(Store);
export function StoreProvider({children}){
 const [cart,setCart]=useState(()=>{const a=saved('blush-bag',[]);return Array.isArray(a)?a.filter(i=>products.some(p=>p.id===i.id&&p.lengths.includes(Number(i.length)))&&Number.isInteger(i.quantity)&&i.quantity>0&&i.quantity<=20).map(i=>({...i,length:Number(i.length)})):[];});
 const [wish,setWish]=useState(()=>{const a=saved('blush-favourites',[]);return Array.isArray(a)?a.filter(id=>products.some(p=>p.id===id)):[];});
 const [user,setUser]=useState(null),[authReady,setAuthReady]=useState(STATIC),[toast,setToast]=useState('');
 useEffect(()=>{localStorage.setItem('blush-bag',JSON.stringify(cart));},[cart]);
 useEffect(()=>{localStorage.setItem('blush-favourites',JSON.stringify(wish));},[wish]);
 useEffect(()=>{if(!STATIC)api('/api/auth/me').then(d=>setUser(d.user)).catch(()=>{}).finally(()=>setAuthReady(true));},[]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),3800);return()=>clearTimeout(t);},[toast]);
 const lines=cart.map(i=>({...i,product:products.find(p=>p.id===i.id)}));
 const subtotal=lines.reduce((s,i)=>s+priceFor(i.product,i.length)*i.quantity,0),count=cart.reduce((s,i)=>s+i.quantity,0);
 function add(p,length,quantity=1){setCart(prev=>{const exists=prev.find(i=>i.id===p.id&&i.length===length);return exists?prev.map(i=>i===exists?{...i,quantity:Math.min(20,i.quantity+quantity)}:i):[...prev,{id:p.id,length,quantity}];});setToast('A little luxury, added to your bag.');}
 function update(id,length,quantity){setCart(prev=>prev.map(i=>i.id===id&&i.length===length?{...i,quantity:Math.min(20,quantity)}:i).filter(i=>i.quantity>0));}
 function toggleWish(id){setWish(prev=>prev.includes(id)?prev.filter(i=>i!==id):[...prev,id]);}
 return <Store.Provider value={{products,cart,setCart,lines,subtotal,count,user,setUser,authReady,wish,toggleWish,add,update,toast,setToast}}>{children}</Store.Provider>;
}
