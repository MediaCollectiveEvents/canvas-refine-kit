export type Stage = 'open'|'proposal'|'agreed'|'closed';
type Account = {id:string; name:string};
type Opportunity = {id:string; account_id:string; title:string; stage:Stage};
type Sponsorship = {id:string; account_id:string; event_id:string|null; starts_on:string; ends_on:string|null; detail:string};
type History = {id:string; opportunity_id:string; kind:string; occurred_on:string; detail:string};
export type CommercialRegister = {accounts:Account[]; opportunities:Opportunity[]; sponsorships:Sponsorship[]; history:History[]; relationships:{account_id:string;person_id:string;relationship:string}[]};
export type CommercialAction = 'create_account'|'link_person'|'create_opportunity'|'change_stage'|'record_history'|'record_sponsorship';
