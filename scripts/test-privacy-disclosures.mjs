// copied into project node_modules temporary folder to resolve Vite
import {build} from 'vite';
import {mkdtempSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.cwd(); const temp=mkdtempSync(resolve(root,'node_modules/.seo-tests-'));
const tests=['privacyConsentDisclosures.test.tsx','googleTag.test.ts'];
try {
 for(const test of tests) {
   const out=resolve(temp,test.replace(/\.tsx?$/, ''));
   await build({root,configFile:false,mode:'production',logLevel:'error',resolve:{alias:{'@':resolve(root,'src')}},esbuild:{jsx:'automatic'},ssr:{noExternal:['react-helmet-async']},build:{target:'esnext',ssr:resolve(root,'tests',test),outDir:out,emptyOutDir:true,copyPublicDir:false,minify:false,rollupOptions:{output:{entryFileNames:'test.mjs'}}}});
   await import(pathToFileURL(resolve(out,'test.mjs')).href);
 }
}finally{rmSync(temp,{recursive:true,force:true});}
