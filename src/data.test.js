import {test} from 'node:test';
import assert from 'node:assert/strict';
import {repair,loan,tow} from './data.js';
test('conserto respeita 6% e teto de reparo separado da mão de obra',()=>{assert.deepEqual(repair(100000,10000),{limit:6000,total:8000,capped:false});assert.deepEqual(repair(1000000,100000),{limit:30000,total:32000,capped:true});assert.equal(repair(1000000,100000,true).total,0)});
test('empréstimo calcula juros por prazo e divide retorno',()=>{assert.deepEqual(loan(100000,7),{interest:20000,total:120000,shop:5000,worker:15000,chest:105000});assert.equal(loan(100000,15).total,127000);assert.equal(loan(100000,21).total,135000);assert.throws(()=>loan(100000,14),RangeError)});
test('deslocamento usa helicóptero acima de 5 km e guincho para reboque',()=>{assert.deepEqual(tow(5,true),{rate:500,distance:2500,extra:2000,total:7500});assert.deepEqual(tow(6,false),{rate:750,distance:4500,extra:0,total:7500});assert.deepEqual(tow(6,true),{rate:500,distance:3000,extra:2000,total:8000});assert.equal(tow(2.5).distance,1250);assert.equal(tow(1.333).distance,667)});

test('conserto preserva o limite quando o valor proposto é menor ou igual ao teto', () => {
  assert.deepEqual(repair(500000, 30000), {limit: 30000, total: 32000, capped: false});
  assert.deepEqual(repair(500001, 10000), {limit: 30000, total: 12000, capped: true});
  assert.equal(repair(100000, 0).total, 2000);
});

test('empréstimo mantém o retorno ao caixa e a divisão dos juros em cada prazo', () => {
  for (const days of [7, 15, 21]) {
    const result = loan(100000, days);
    assert.equal(result.shop + result.worker, result.interest);
    assert.equal(result.chest + result.worker, result.total);
  }
});

test('deslocamento troca de tarifa apenas acima de 5 km sem reboque', () => {
  assert.equal(tow(5).rate, 500);
  assert.equal(tow(5.01).rate, 750);
  assert.equal(tow(5.01, true).rate, 500);
  assert.equal(tow(0).total, 3000);
});
