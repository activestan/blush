import {defineConfig} from 'vite';
import {resolve} from 'node:path';
const pages=['index','shop','product','about','hair-care','faq','cart','account','checkout','contact','delivery','privacy','terms','404','admin'];
export default defineConfig(({mode})=>({
 base:'./',
 define:{'import.meta.env.VITE_STATIC_PREVIEW':JSON.stringify(mode==='pages'?'true':'false')},
 build:{outDir:mode==='pages'?'docs':'dist',emptyOutDir:true,rollupOptions:{input:Object.fromEntries(pages.map(p=>[p,resolve(process.cwd(),p+'.html')]))}}
}));
