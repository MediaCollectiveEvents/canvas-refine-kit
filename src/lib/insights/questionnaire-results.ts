import questions from '@/content/offairReplayQuestions.json';
export interface QuestionnaireAttendee {
 email:string; name:string; company:string; completedAt:string|null; questionnaireVersion:string|null; answers:Record<string,unknown>|null;
}
export interface NextEventInterestRow {email:string;attend:boolean;guest:boolean;updatedAt:string;}
export interface QuestionnaireReport {
 sourceAvailable:boolean; enabled:boolean; attendees:QuestionnaireAttendee[]; excludedAttendedRows:number|null; unmatchedResponses:number|null;
}
export const groups=[
 {key:'overall',title:'Overall event experience',options:['Excellent','Very good','Good','Fair','Poor'],multiple:false},
 {key:'welcome',title:'Welcoming and inclusive experience',options:questions.agree,multiple:false},
 {key:'safe',title:'Open and honest conversations',options:questions.agree,multiple:false},
 {key:'values',title:'Most valued aspects',options:questions.values,multiple:true},
 {key:'topics',title:'Preferred discussion topics',options:questions.topics,multiple:true},
 {key:'formats',title:'Future event formats',options:questions.formats,multiple:true},
 {key:'channels',title:'Communication preferences',options:questions.channels,multiple:true},
 {key:'roles',title:'Interest in participating',options:questions.roles,multiple:true},
] as const;
export const completed=(row:QuestionnaireAttendee)=>!!row.completedAt&&row.questionnaireVersion==='offair-2026-v1';
export function summarize(report:QuestionnaireReport){
 const completionRows=report.sourceAvailable?report.attendees.filter(completed):[];
 const rows=completionRows.filter(row=>row.answers!==null);
 return {eligible:report.sourceAvailable?report.attendees.length:null,responses:report.sourceAvailable?completionRows.length:null,availableFeedback:report.sourceAvailable?rows.length:null,
 rate:report.sourceAvailable&&report.attendees.length?Math.round(completionRows.length/report.attendees.length*100):null,
 marketing:rows.filter(row=>row.answers?.marketing===true).length,
 groups:groups.map(group=>({...group,counts:group.options.map((label,index)=>({label,count:rows.filter(row=>{const value=row.answers?.[group.key];return group.multiple?Array.isArray(value)&&value.includes(index):value===index;}).length}))}))};
}
export function answerText(row:QuestionnaireAttendee,group:typeof groups[number]){
 const value=row.answers?.[group.key];
 if(group.multiple)return Array.isArray(value)?group.options.filter((_,index)=>value.includes(index)).join('; '):'';
 return typeof value==='number'?group.options[value]??'':'';
}
