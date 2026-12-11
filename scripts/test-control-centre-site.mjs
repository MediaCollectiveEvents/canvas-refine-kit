import {createServer} from 'vite';
import {readdirSync} from 'node:fs';
const root = process.argv[2] || process.cwd();
const server = await createServer({root, configLoader:'runner', cacheDir:'/private/tmp/tmc-mc001-vite-cache', server:{middlewareMode:true,watch:null},appType:'custom'});
for (const file of readdirSync(root+'/tests',{recursive:true}).filter(f=>/\.test\.tsx?$/.test(f)).sort()) {
  await server.ssrLoadModule('/tests/'+file).catch(error=>{console.error('LOAD '+file+': '+error.message);process.exitCode=1;});
}
await server.close();
