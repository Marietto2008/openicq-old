import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src16/app.js'],bundle:true,format:'esm',minify:true,write:false,target:'es2022'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.writeFileSync('OpenICQ_rete/index.html',fs.readFileSync('src16/pagina.html','utf8').replace('/*APP*/',()=>js));

fs.writeFileSync('OpenICQ_rete/versione.txt',js.match(/Io Ti Vedo prova /)&&fs.readFileSync('src16/app.js','utf8').match(/VERSIONE='(\w+)'/)[1]+'\n');
