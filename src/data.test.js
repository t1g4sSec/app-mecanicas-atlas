import {test} from 'node:test';
import assert from 'node:assert/strict';
import {repair,loan,tow} from './data.js';
test('conserto respeita 6% e teto total incluindo mão de obra',()=>{assert.deepEqual(repair(100000,10000),{limit:6000,total:8000,capped:false});assert.deepEqual(repair(1000000,100000),{limit:28000,total:30000,capped:true});assert.equal(repair(1000000,100000,true).total,0)});
test('empréstimo divide juros e retorno ao baú',()=>assert.deepEqual(loan(100000),{interest:20000,total:120000,shop:5000,worker:15000,chest:105000}));
test('guincho soma taxa fixa, km e reboque',()=>{assert.deepEqual(tow(0),{distance:0,extra:0,total:3000});assert.deepEqual(tow(5),{distance:2500,extra:0,total:5500});assert.deepEqual(tow(5,true),{distance:2500,extra:2000,total:7500});assert.equal(tow(5,true,true).total,0)});
test('guincho cobra km fracionado proporcionalmente, sem centavos',()=>{assert.equal(tow(2.5).distance,1250);assert.equal(tow(1.333).distance,667)});
