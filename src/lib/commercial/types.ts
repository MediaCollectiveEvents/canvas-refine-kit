export type Stage = 'open'|'proposal'|'agreed'|'closed';
type Account = {id:string; name:string};
type Opportunity = {id:string; account_id:string; title:string; stage:Stage};
type Sponsorship = {id:string; account_id:string; event_id:string|null; starts_on:string; ends_on:string|null; detail:string};
type History = {id:string; opportunity_id:string; kind:string; occurred_on:string; detail:string};
export type CommercialRegister = {accounts:Account[]; opportunities:Opportunity[]; sponsorships:Sponsorship[]; history:History[]; relationships:{account_id:string;person_id:string;relationship:string}[]};
export type CommercialAction = 'create_account'|'link_person'|'create_opportunity'|'change_stage'|'record_history'|'record_sponsorship';

type SourceRow = {source_row:number; company:string; source_url:string|null};
export type CommercialIntelligence = {available:false} | {
  available:true;
  participationRows:number;
  attendances:number;
  profiles:(SourceRow & {market_side:string|null; category:string|null; proposal:string|null})[];
  external:(SourceRow & {event:string; edition:string; date:string|null; relationship:string; tier:string|null; identity:string})[];
  corporate:(SourceRow & {related:string|null; relationship:string|null})[];
  prospects:{source_row:number; company:string; lane:number; external_editions:number|null; attendances:number|null; category:string|null}[];
  exceptions:{source_row:number; source_file:string; kind:string; subject:string; note:string|null}[];
  historicalLabelsInReview:number;
  monitoringSources:number;
};
