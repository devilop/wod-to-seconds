import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseWod,generateSeconds,timerSequence} from '../parser.js';
import fs from 'node:fs';
const template=JSON.parse(fs.readFileSync(new URL('../template.seconds',import.meta.url)));
const repeat=(n,...times)=>Array.from({length:n},()=>times).flat();
const examples=[
  // Structures adapted from wodcat.com/wod/wod-190418 and wodprep.com/wod/power-dance/
  ['EMOM 15min Even - 10 Box Jump Over | Push Press Odd - Rest',repeat(15,60),8,/Rest/],
  ['AMRAP in 18 minutes:7 Power Snatches (135/95 lbs)\n14 Box jumps 24"/20"\n21 Cal SkiErg',[1080],0,/Power.*135.*SkiErg/],
  ['E M 0 M 6’\nPari: riposo\nDispari: 8 squat',repeat(6,60),3,/8 squat/],
  ['EMOM 4\nEven minutes: Row\nOdd minutes: Ski',repeat(4,60),0,/Ski/],
  ['E4MOM 16 min\nFront squat',repeat(4,240)],
  ['E5MOM x 3 sets\n12 pull ups\n20 box jumps',repeat(3,300),0,/pull.*box/],
  ['E10MOM 30 min\n800 m run',repeat(3,600)],
  ['EMOM: 4 min\nMin 1: 5 clean\nMin 2: Rest',repeat(4,60),2],
  ['EMOM 4 min\n1. 10 pull ups\n2. 15 push ups',repeat(4,60),0,/10 pull/],
  ['EMOM 6 min\n1° 8 wall ball\n2-3: REST',repeat(6,60),4],
  ['EMOM 6 min\n10-12 burpees\n4.5 kg carry',repeat(6,60),0,/10-12/],
  ['EMOM 3 min 10 Burpees',repeat(3,60),0,/10 Burpees/],
  ['Every 90 seconds for 4 sets\n2 snatch',repeat(4,90)],
  ['Every 1:30 x 5\n2 clean',repeat(5,90)],
  ['Ogni 2 minuti x 3 serie\n5 squat',repeat(3,120)],
  ['Cada 2 minutos durante 8 minutos\n5 sentadillas',repeat(4,120)],
  ['Every 3 min x 3 sets: 10 pull-ups',repeat(3,180),0,/pull-ups/],
  ['12-minute AMRAP\n10 clean',[720]],
  ['AMRAP 10:00\n10 squat\n200 m run',[600]],
  ['A M R A P 12\n10 clean',[720]],
  ["3 x 5' AMRAP\n10 DL\n2' rest",[300,120,300,120,300],2],
  ['3 rounds\nAMRAP 4 min\n8 burpees\nRest 2 minutes between rounds',[240,120,240,120,240],2],
  ['AMRAP 3:00 x 2 sets\n20 cal bike\nRecupero 1 min',[180,60,180],1],
  ['2 x AMRAP 5 min\n8 air squat',[300,300]],
  ['FOR TIME: 400 m run\nTC 15',[900],0,/400 m run/],
  ['3 giri a tempo\n400m run\nT.C. 12:00',[720],0,/3 round/],
  ['10 DL\n20 push ups\nTime cap: 8 min',[480],0,/10 DL.*20 push/],
  ['Ladder 21-15-9\nFront Squat\nPull up\nTC 9 min',[540],0,/21-15-9/],
  ['3 rounds for time\n10 deadlift\nRest 2 min between rounds\nTime cap 20 min',[1200],0,/Rest 2 min/],
  ['FOR TIME\n10 burpees\nEvery minute do 5 squats\nTime cap 10 min',[600],0,/5 squats/],
  ['TABATA 6 x 30/15\nRow',repeat(6,30,15),6],
  ['Tabata 4 rounds 30s ON 15s OFF\nSquat',repeat(4,30,15),4],
  ['40s ON 20s OFF x 8',repeat(8,40,20),8],
  ['3 giri 30s lavoro / 15s recupero\nRow',repeat(3,30,15),3],
  ["4 x 45'' ON — 15'' OFF\nSquat",repeat(4,45,15),4],
  ['3 rounds\n1:30 ON / 0:30 OFF\nBike',repeat(3,90,30),3],
  ['HIIT 2 rounds 40/20\nRow\nBike',repeat(4,40,20),4],
  ['Circuito 3 giri\n40s Squat\n20s riposo',repeat(3,40,20),3],
  ['3 rounds:\n30s bike\n30s rest',repeat(3,30,30),3],
  ['INTERVAL\n2 min 400 m run\nRest 30s',[120,30],1],
  ['Death by Burpees\nCap 5 min',repeat(5,60),0,/1 Burpees/],
  ['A) EMOM 2 min\n8 DB Row\nRecupero 45s\nB. AMRAP 5 min\n8 squat\nC: FOR TIME\n5 pull ups\nTC 10 min',[60,60,45,300,600],1],
  ['Partner WOD - AMRAP 15 min\nYou go I go\n10 cal bike',[900],0,/You go I go/],
  ['AMRAP 10 min\n10 burpees\nDescanso 1 min\nEMOM 2 min\nSquat',[600,60,60,60],1],
];
for(const [text,expected,rests=0,label] of examples)test(text.split('\n')[0],()=>{
  const {intervals}=parseWod(text);
  assert.deepEqual(intervals.map(i=>i.duration),expected);
  assert.equal(intervals.filter(i=>i.rest).length,rests);
  if(label)assert.match(intervals[0].name,label);
  const out=generateSeconds(template,{name:'Test',notes:text,intervals:timerSequence(intervals)}).items[0];
  assert.deepEqual(out.intervals.map(i=>i.duration),expected.flatMap(d=>[10,d]));
  assert.equal(out.notes,text);
});
for(const invalid of ['AMRAP 3:75\nBike','EMOM 6 min\n1° A\n3° B','EMOM 6 min\nOdd: squat','INTERVAL\n400 m run',
  'Every 5 min for 15\nBike','Death by Burpees','3 x AMRAP 4 min\nRow\nRest between rounds','AMRAP 5 min\n10 squat\nTime cap 10 min',
  'TABATA 10 min\nSquat','40s ON 20s OFF\nBike','FOR TIME\n400 m run','E4MOM 14 min\n5 clean']){
  test('Reject '+invalid.split('\n')[0],()=>assert.throws(()=>parseWod(invalid)));
}
for(const [input,times] of [
  ['5 sets every 2 min\n5 deadlifts @ 70%',repeat(5,120)],
  ['5 rounds\nFor time\n5 clean\nTime cap 12 min',[720]],
  ['3 sets of 5 min AMRAP\n10 squat\nRest 1 min',[300,60,300,60,300]],
  ['12:00 AMRAP\n8 clean',[720]],
  ['For Time\n3 x 3′ON - 2′OFF\nRow',repeat(3,180,120)],
  ['E2MOM 12 min\nFront squat 6-6-4-4-2-2',repeat(6,120)],
  ['Fran\n21-15-9\nThrusters\nPull ups\nTC 10 min',[600]]
])test('Extra '+input.split('\n')[0],()=>assert.deepEqual(parseWod(input).intervals.map(i=>i.duration),times));
test('No made-up cap for standalone rep ladders',()=>assert.throws(()=>parseWod('21-15-9\nThrusters\nPull ups'),{code:'MISSING_TIME_CAP'}));
test('Strength is not converted into rest alone',()=>assert.throws(()=>parseWod('5x5 Front squat\nRest 2 min')));
test('A range of reps retains the prescribed weight',()=>assert.equal(parseWod('EMOM 4 min\n6-8 squat @ 42,5 kg').intervals[0].name,'6-8 squat @ 42,5 kg'));
test('Tabata in seconds with double quotes',()=>assert.deepEqual(parseWod('TABATA 4 x 30"/15"\nRow').intervals.map(i=>i.duration),repeat(4,30,15)));
test('Recovery in the remainder of an EVERY window stays in the work window',()=>assert.deepEqual(parseWod('EVERY 2 min x 3 sets\n10 DL\nRest remainder of interval').intervals.map(i=>i.duration),[120,120,120]));
test('Inline repeated AMRAP with recovery',()=>assert.deepEqual(parseWod('3 x AMRAP 4 min / Rest 1 min\n5 DL').intervals.map(i=>i.duration),[240,60,240,60,240]));
