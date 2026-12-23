import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateSeconds,parseWod,timerSequence} from '../parser.js';
import {shareTimer,shortcutURL} from '../transfer.js';

const template=JSON.parse(fs.readFileSync(new URL('../template.seconds',import.meta.url)));
const notes="3 x 3'ON - 2'OFF\n12 TOES TO BAR\nForza & velocità + 🏋️";
const intervals=timerSequence(parseWod(notes).intervals);
const json=JSON.stringify(generateSeconds(template,{name:'Prova',notes,intervals}));
const filename='Prova.seconds';

test('Apple shortcut receives the full UTF-8 timer including notes and Ini',()=>{
  const url=new URL(shortcutURL(json));
  assert.equal(url.protocol,'shortcuts:');
  assert.equal(url.hostname,'run-shortcut');
  assert.equal(url.searchParams.get('name'),'WOD to Seconds');
  assert.equal(url.searchParams.get('input'),'text');
  const decoded=Buffer.from(url.searchParams.get('text'),'base64').toString('utf8');
  assert.equal(decoded,json);
  assert.equal(JSON.parse(decoded).items[0].intervals.length,12);
});
test('Excessively long links are rejected without truncation',()=>{
  assert.throws(()=>shortcutURL('a'.repeat(96001)),/troppo grande/);
});
for(const type of ['', 'application/octet-stream']){
  test('iOS share sends the exact timer as one attachment with type '+(type||'inferred'),async()=>{
    let calls=0;
    const device={canShare:({files})=>!type||files[0].type===type,share:data=>{calls++;return data;}};
    const result=shareTimer(device,{json,filename},true);
    assert.equal(calls,1);
    assert.deepEqual(Object.keys(result),['files']);
    assert.equal(result.files.length,1);
    assert.equal(result.files[0].name,filename);
    assert.equal(result.files[0].type,type);
    assert.equal(await result.files[0].text(),json);
  });
}
test('Unsupported share and cancellation do not trigger duplicate sends',async()=>{
  let calls=0;
  const device={canShare:()=>false,share:async()=>{calls++;throw new DOMException('Cancel','AbortError');}};
  assert.throws(()=>shareTimer(device,{json,filename},true),/non condivide/);
  device.canShare=()=>true;
  await assert.rejects(shareTimer(device,{json,filename},true),{name:'AbortError'});
  assert.equal(calls,1);
});
