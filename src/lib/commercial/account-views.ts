import type {CommercialRegister} from './types';
export type CommercialAccountView='all'|'sponsors'|'opportunities';
function accountIds(data:CommercialRegister){
 return {
  sponsors:new Set(data.sponsorships.map(row=>row.account_id)),
  opportunities:new Set(data.opportunities.filter(row=>row.stage==='open'||row.stage==='proposal'||row.stage==='agreed').map(row=>row.account_id)),
 };
}
export function filterCommercialAccounts(data:CommercialRegister,view:CommercialAccountView,query=''){
 const ids=accountIds(data), search=query.trim().toLowerCase();
 return data.accounts.filter(row=>(view==='all'||ids[view].has(row.id))&&row.name.toLowerCase().includes(search)).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
export function commercialAccountViews(data:CommercialRegister){
 const ids=accountIds(data);
 return {all:data.accounts.length,sponsors:data.accounts.filter(row=>ids.sponsors.has(row.id)).length,opportunities:data.accounts.filter(row=>ids.opportunities.has(row.id)).length};
}
