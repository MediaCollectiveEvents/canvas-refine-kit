import assert from 'node:assert/strict';
import test from 'node:test';
import {commercialAccountViews,filterCommercialAccounts} from '../src/lib/commercial/account-views';
import type {CommercialRegister} from '../src/lib/commercial/types';
const register:CommercialRegister={
 accounts:[{id:'a',name:'Alpha'},{id:'b',name:'Beta'},{id:'c',name:'Gamma'},{id:'d',name:'Delta'}],
 sponsorships:[{id:'1',account_id:'a',event_id:'off-air',starts_on:'2026-11-24',ends_on:null,detail:''},{id:'2',account_id:'a',event_id:'mpts-reception-2027',starts_on:'2027-05-12',ends_on:null,detail:''}],
 opportunities:[{id:'1',account_id:'b',title:'Proposal',stage:'proposal'},{id:'2',account_id:'b',title:'Open',stage:'open'},{id:'3',account_id:'a',title:'Agreed',stage:'agreed'},{id:'4',account_id:'c',title:'Closed',stage:'closed'}],history:[],relationships:[]
};
test('Commercial views count accounts once, not sponsorship or opportunity rows',()=>{
 assert.deepEqual(commercialAccountViews(register),{all:4,sponsors:1,opportunities:2});
 assert.deepEqual(filterCommercialAccounts(register,'sponsors').map(x=>x.id),['a']);
 assert.deepEqual(filterCommercialAccounts(register,'opportunities').map(x=>x.id),['a','b']);
});
test('Search intersects the view; closed opportunities and unknown accounts are not treated as prospects',()=>{
 assert.deepEqual(filterCommercialAccounts(register,'opportunities','  BETA ').map(x=>x.id),['b']);
 assert.deepEqual(filterCommercialAccounts(register,'opportunities','Gamma'),[]);
 assert.deepEqual(filterCommercialAccounts(register,'all').map(x=>x.id),['a','b','d','c']);
 assert.deepEqual(filterCommercialAccounts(register,'sponsors','Delta'),[]);
});
