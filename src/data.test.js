import {test} from 'node:test';
import assert from 'node:assert/strict';
import {repair,loan} from './data.js';
test('conserto respeita 6% e teto total incluindo mão de obra',()=>{assert.deepEqual(repair(100000,10000),{limit:6000,total:8000,capped:false});assert.deepEqual(repair(1000000,100000),{limit:28000,total:30000,capped:true});assert.equal(repair(1000000,100000,true).total,0)});
test('empréstimo divide juros e retorno ao baú',()=>assert.deepEqual(loan(100000),{interest:20000,total:120000,shop:5000,worker:15000,chest:105000}));
