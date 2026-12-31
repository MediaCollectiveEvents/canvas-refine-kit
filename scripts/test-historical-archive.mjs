import { build } from "vite";
import { mkdtempSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const root=process.cwd(), tmp=mkdtempSync(resolve(root,"node_modules/.archive-test-"));
const tests=["historicalArchive.test.tsx","events.test.ts","eventPageTemplate.test.tsx","industryEvents.test.ts","eventPlanner.test.ts","eventCalendar.test.ts","eventDiscovery.test.ts"];
try {
 for (const test of tests) {
  const out=resolve(tmp,test.replace(/\.tsx?$/,""));
  await build({ root, configFile:false, mode:"production", logLevel:"error",
    resolve:{alias:{"@":resolve(root,"src")}}, esbuild:{jsx:"automatic"},
    ssr:{noExternal:["react-helmet-async"]},
    build:{target:"esnext",ssr:resolve(root,"tests",test),outDir:out,emptyOutDir:true,copyPublicDir:false,minify:false,rollupOptions:{output:{entryFileNames:"test.mjs"}}}
  });
  await import(pathToFileURL(resolve(out,"test.mjs")).href);
 }
} finally { rmSync(tmp,{recursive:true,force:true}); }
