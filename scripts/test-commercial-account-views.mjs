import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,watch:null},appType:'custom'});
try{await server.ssrLoadModule('/tests/commercialAccountViews.test.ts');}finally{await server.close();}
