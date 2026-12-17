import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=resolve('candidate');
const manifest=JSON.parse(await readFile(root+'/seo-pages/manifest.json','utf8'));
const routes=new Map(manifest.routes.map(r=>[r.path,r.file]));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff','.ico':'image/x-icon'};
createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1'); const p=decodeURIComponent(u.pathname).replace(/\/$/,'')||'/';
 if(p==='/blog'||p.startsWith('/blog/')){res.writeHead(301,{Location:p.replace(/^\/blog/,'/insights')+u.search});return res.end();}
 if(p==='/events/calendar'){res.writeHead(302,{Location:'/events'+u.search});return res.end();}
 let file=routes.get(p)??(p==='/eventhub/owner'?'eventhub/owner/index.html':p==='/eventhub'||/^\/eventhub\/(mpts-reception-2027|partner-password-reset|reset-password|activate|walk-in|speaker-edit|speakers\/[^/]+)$/.test(p)?'eventhub/index.html':p.slice(1));
 let target=resolve(root,file);if(!target.startsWith(root+'/')){res.writeHead(403);return res.end();}
 if((await stat(target)).isDirectory())target+='/index.html';
 const body=await readFile(target);res.writeHead(200,{'Content-Type':mime[extname(target)]??'application/octet-stream'});res.end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(404,{'Content-Type':'text/html'});res.end(await readFile(root+'/seo-pages/404.html'));}}).listen(8080,'127.0.0.1');
