// Capture the email-link fragment before mounting the app or analytics. Never persist credentials.
let pending:{token:string;request:string|null}|null=null;
function capture(){if(typeof window!=='undefined'&&/^\/off-air-survey\/content\/?$/.test(window.location.pathname)){
 const params=new URLSearchParams(window.location.hash.slice(1)),token=params.get('offair_token');
 if(token!==null){
  const request=params.get('request');
  if(/^[A-Za-z0-9_-]{32,256}$/.test(token)&&(!request||/^[0-9a-f-]{36}$/i.test(request)))pending={token,request};
  window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search);
 }
}}
capture();
export function takeOffAirLink(){capture();const value=pending;pending=null;return value;}
