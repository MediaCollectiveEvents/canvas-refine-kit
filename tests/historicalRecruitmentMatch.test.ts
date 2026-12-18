import test from 'node:test';
import assert from 'node:assert/strict';
import {recruitmentEvidence} from '../src/lib/audience/recruitment-match';
import type {AttendanceRow} from '../src/lib/audience/results';
const row=(person_id:string,overrides:Partial<AttendanceRow>={}):AttendanceRow=>({event_id:'e1',event_year:'2025',event_date:'2025-06-01',person_id,company:'Alpha',title:'Director',function_area:'Technology',seniority:'Directors & VPs',side:'Unknown',category:'Broadcaster',status:'Attended',identity_verified:true,reliability_eligible:false,...overrides});
const rows=[row('p1'),row('p1',{event_id:'e2',event_date:'2026-11-24',event_year:'2026',reliability_eligible:true}),row('p2',{status:'No show',reliability_eligible:true}),row('p3',{status:'Legacy nonattendance'}),row('source:unmapped',{identity_verified:false}),row('p4',{identity_verified:undefined}),row('p5',{status:'Unknown'}),row('future',{event_date:'2027-05-12',event_year:'2027'}),row('undated',{event_date:null,event_year:'2026'}),row('p6',{event_date:null,event_year:'2024',company:'Beta',function_area:'Commercial'}),row('p1',{company:'Beta',function_area:'Commercial'})];
const asOf='2026-12-18';
test('Verified people deduplicate across events, excluding unresolved identities and future or undated evidence',()=>{
 const result=recruitmentEvidence(rows,{},asOf);
 assert.deepEqual(result,{sourceRows:9,matchingRows:9,verifiedParticipants:4,verifiedAttendees:2,reviewedRegistrants:2,reviewedRegistrationEvidence:true,unresolvedRows:2,unknownOutcomeRows:1,undatedOrNonHistoricalRows:2});
});
test('Criteria intersect on the same observation; multiple values within a criterion are alternatives',()=>{
 assert.equal(recruitmentEvidence(rows,{company:['Beta'],function_area:['Technology']},asOf).verifiedAttendees,0);
 assert.equal(recruitmentEvidence(rows,{company:['alpha','BETA'],function_area:['Commercial']},asOf).verifiedAttendees,2);
 assert.equal(recruitmentEvidence(rows,{event_id:['e2']},asOf).verifiedAttendees,1);
});
test('Legacy outcomes do not imply a reviewed registration; absent cohorts remain unavailable',()=>{
 const result=recruitmentEvidence([row('legacy',{status:'Legacy nonattendance'})],{},asOf);
 assert.equal(result.verifiedParticipants,1);assert.equal(result.reviewedRegistrants,0);assert.equal(result.reviewedRegistrationEvidence,false);
});
