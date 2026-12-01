import React from 'react';
import {createRoot} from 'react-dom/client';
import {StoreProvider,STATIC} from './store.jsx';
import {Header,Footer,BottomNav,Toast,EmptyState,PreviewNotice} from './components.jsx';
import {HomePage,ShopPage,ProductPage,AboutPage,HairCarePage,FaqPage,InfoPage} from './pages.jsx';
import {CartPage,AccountPage,CheckoutPage} from './commerce.jsx';
import './styles.css';
import AdminApp from './admin.jsx';
const filename=location.pathname.endsWith('/')?'index.html':location.pathname.split('/').filter(Boolean).pop()||'index.html';
const page=filename==='index.html'?'home':filename.replace(/\.html$/,'');
const components={home:HomePage,shop:ShopPage,product:ProductPage,about:AboutPage,'hair-care':HairCarePage,faq:FaqPage,cart:CartPage,account:AccountPage,checkout:CheckoutPage};
function App(){const Page=components[page];return <StoreProvider>{page==='admin'?<AdminApp/>:<><Header page={page}/><main id="main" tabIndex="-1">{Page?<Page/>:['delivery','contact','privacy','terms'].includes(page)?<InfoPage page={page}/>:<div className="wrap"><EmptyState title="This page took a little detour." description="Let’s take you back to the pretty things." href="index.html" cta="Back to home"/></div>}</main>{STATIC&&<div className="wrap global-preview"><PreviewNotice compact/></div>}<Footer/><BottomNav page={page}/><Toast/></>}</StoreProvider>}
createRoot(document.getElementById('root')).render(<App/>);
