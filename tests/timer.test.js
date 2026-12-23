import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {timerSequence,parseWod,validateWorkout,generateSeconds} from '../parser.js';

const template=JSON.parse(fs.readFileSync(new URL('../template.seconds',import.meta.url)));
const text="3 x 3'ON - 2'OFF\n12 TOES TO BAR";
const makeWorkout=()=>({name:'Test',text,model:parseWod(text)});

test('Ini precedes work and recovery exactly once after save and reopen',()=>{
  const w=makeWorkout();
  for(let n=0;n<2;n++){
    validateWorkout(w);
    const intervals=timerSequence(w.model.intervals);
    const timer=generateSeconds(template,{name:w.name,intervals}).items[0];
    assert.deepEqual(timer.intervals.map(i=>i.duration),[10,180,10,120,10,180,10,120,10,180,10,120]);
    assert.ok(timer.intervals.every((i,k)=>k%2 || (i.name==='Ini' && i.rest)));
    assert.equal(w.model.intervals.length,6);
    w.model=JSON.parse(JSON.stringify(w.model));
  }
});
test('Ini follows edits and removal',()=>{
  const list=makeWorkout().model.intervals;
  list.splice(1);
  list[0].duration=40;
  assert.deepEqual(timerSequence(list).map(i=>i.duration),[10,40]);
  assert.deepEqual(timerSequence([]),[]);
});
test('Invalid saved or QR data rejected before display',()=>{
  for(const bad of [{blocks:[null]},{blocks:[{type:'EMOM',rounds:'3'}]},{warnings:[{}]},{intervals:[null]}]){
    const w=makeWorkout();
    Object.assign(w.model,bad);
    assert.throws(()=>validateWorkout(w),/non valido|Controlla/);
  }
  validateWorkout({name:'Old',text,model:{intervals:parseWod(text).intervals}});
});
