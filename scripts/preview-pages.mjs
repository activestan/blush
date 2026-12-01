import express from 'express';
import path from 'node:path';
const app=express();
const root=path.resolve('docs');
app.use(express.static(root));
// The second mount tests the same repo-subdirectory behavior used by GitHub Pages.
app.use('/blush-n-bundles',express.static(root));
app.use((req,res)=>res.status(404).sendFile(path.join(root,'404.html')));
const port=Number(process.env.PORT)||3000;
app.listen(port,'0.0.0.0',()=>console.log(`Mobile-first GitHub Pages preview ready on port ${port}`));
