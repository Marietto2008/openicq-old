import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src15/app.js'],bundle:true,format:'esm',minify:true,write:false,target:'es2022'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.writeFileSync('OpenICQ_rete/index.html',fs.readFileSync('src15/pagina.html','utf8').replace('/*APP*/',()=>js));
