export const palette = [0,5,1,2,3,4,6];
export const swatches = ['#c9fa65','#80baff','#ffb16b','#ed8fc7','#b7a1ff','#70dbc8','#f2d463'];
export function exerciseKey(name) {
  return name.toLowerCase().replace(/\b\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)?\s*(?:kg|lbs?|cal|reps?|ripetizioni|metri|m)?\b/g,'').replace(/[@()–—:,]/g,' ').replace(/\s+/g,' ').trim();
}
export function seconds(text) {
  const clock = text.match(/\b(\d+):(\d{2})\b/);
  if(clock && Number(clock[2])>=60)throw Error("Tempo non valido. Usa minuti e secondi da 00 a 59.");
  if(clock) return Number(clock[1])*60+Number(clock[2]);
  const units = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*(minuti|minuto|minutes?|minutos?|mins?|min|secondi|secondo|seconds?|segundos?|secs?|sec|s\b|m\b|['′"″])/gi)];
  if(!units.length) return null;
  return Math.round(units.reduce((sum,m)=>sum+Number(m[1].replace(',','.'))*(/^(m|')|′/i.test(m[2])?60:1),0));
}
// Normalize prescriptions only. Keep the original text for export and OCR corrections.
const emomType=/^E(?:\d+)?MOM$/i;
const durationToken=String.raw`(?:\d+:\d{2}|\d+(?:[.,]\d+)?\s*(?:minutes?|minuti|minutos?|mins?|secondi|seconds?|segundos?|secs?|[ms'′"″]))`;
const repeatedAMRAP=new RegExp(String.raw`^(\d+)\s*(?:x|×|sets?\s*(?:of)?|rounds?\s*(?:of)?|serie\s*(?:da)?)\s*:?\s*AMRAP\s*(?:in\s*)?(${durationToken})\s*:?$`,'i');
const pair=new RegExp(String.raw`^(?:(\d+)\s*(?:x|×|rounds?|sets?|giri|serie)\s*:?\s*)?(${durationToken})\s*(?:on|work|lavoro)\s*[-–—/,]?\s*(${durationToken})\s*(?:off|rest|recupero|riposo)(?:\s*[x×]\s*(\d+)(?:\s*(?:rounds?|sets?|giri))?)?\s*:?$`,'i');

function normalizeLines(input){
  const cleaned=input.replace(/[’‘′´]/g,"'").replace(/[“”″]/g,'"').replace(/''/g,'"')
    .replace(/[−‐‑]/g,'-').replace(/\r\n?/g,'\n')
    .replace(/^(\d+\s*[x×]\s*AMRAP\s+\d+(?::\d\d|\s*(?:min\w*|['"])))\s*[-–—/,]\s*(?=(?:rest|recupero|\d+[^\n]*\brest)\b)/gim,'$1\n')
    .replace(/^(\d+)\s+(rounds?|giri|sets?)\s*:?\s*\n\s*FOR TIME\b/gim,'$1 rounds FOR TIME')
    .replace(/^(\d+)\s+(?:sets?|serie)\s+(?:of\s+|da\s+)?(\d+\s*(?:min\w*|['"]|:\d\d))\s+AMRAP\b/gim,'$1 x AMRAP $2')
    .replace(/;|\s+poi\s+|\s+then\s+/gi,'\n')
    .replace(/^\s*(\d+)\s*(?:sets?|rounds?|giri|serie)\s*:?\s*\n(?=\d+(?::\d\d|\s*(?:min\w*|sec\w*|['"]|s))\s+(?!(?:on|work|lavoro)\b))/i,'INTERVAL $1 round\n')
    .replace(/^(\d+)\s*(sets?|rounds?|giri|serie)\s*:?\s*\n(?=AMRAP\b|\d+[^\n]*\b(?:ON|WORK|LAVORO)\b)/gim,'$1 $2 ')
    .replace(/^(?:rest|recupero|riposo|descanso)\s*:?\s*(\d+[^\n]*)$/gim,'Rest $1');
  return cleaned.split('\n').flatMap(raw=>{
    let line=raw.replace(/^\s*[-•▪●*]\s*/,'').trim()
      .replace(/^(?:part(?:e)?\s+)?[A-F][).:\-]\s*(?=E\d*MOM|AMRAP|FOR TIME|TABATA|EVERY|INTERVAL|\d+\s*x)/i,'')
      .replace(/^E\s*(\d*)\s*M\s*[O0]\s*M\b/i,'E$1MOM')
      .replace(/^A\s*M\s*R\s*A\s*P\b/i,'AMRAP')
      .replace(/^(?:time\s*cap|t\.?c\.?|limite di tempo|tempo massimo)\s*:?\s*(?=\d)/i,'Time cap ')
      .replace(/^(time cap|cap)\s*:?\s*(\d+)$/i,'Time cap $2 min')
      .replace(/^(\d+)\s*(?:rounds?|sets?|giri)\s*(?:of|di)?\s*:?\s*(\d+)\s*(?:min\w*|')\s+AMRAP\b/i,'$1 x AMRAP $2 min')
      .replace(/^(?:ladder|scala|piramide|pyramid)\s+([\d–-]+)\s*:?$/i,'FOR TIME $1')
      .replace(/^(?:ogni|cada)\b/i,'EVERY').replace(/^(EVERY\s+.+?)\s+(?:per|durante)\s+/i,'$1 FOR ')
      .replace(/^(?:do )?every minute on the minute (?:through|for) /i,'EVERY 1 min FOR ')
      .replace(/^(?:descanso|pausa|riposo|recupero)\b/i,'Rest')
      .replace(/^(\d+(?::\d\d|\s*(?:min\w*|sec\w*|[sm'"])))\s+(?:rest|recupero|riposo|descanso)\b(.*)$/i,'Rest $1$2')
      .replace(/^(\d+):([0-5]\d)\s+(AMRAP|E\d*MOM)\b/i,'$3 $1:$2')
      .replace(/^(?:in coppia|partner wod|team wod)\s*[:–-]?\s*(?=every|amrap|emom|for time)/i,'')
      .replace(/^E(\d+)MOM\s*[x×]\s*(\d+)\s*(?:sets?|rounds?|giri|serie)$/i,'EVERY $1 min x $2 sets')
      .replace(/^(?:circuito?|intervals?|hiit)\b/i,'INTERVAL')
      .replace(/^(\d+)\s*(?:giri|rounds?)\s+(?:a tempo|per tempo)\b/i,'$1 rounds FOR TIME')
      .replace(/^al miglior tempo\b/i,'FOR TIME')
      .replace(/^(EMOM|E\d+MOM|AMRAP|TABATA|FOR TIME|EVERY)\s*:\s*(?=\d+\s*(?:min|sec|['"′]|:\d\d))/i,'$1 ')
      .replace(/^(EMOM|E\d+MOM|AMRAP)\s*(?:x\s*)?(\d{1,3})\s*:?$/i,'$1 $2 min')
      .replace(/^(\d+)\s*[- ]?min(?:ute)?s?\s+(AMRAP|E\d*MOM)\b/i,'$2 $1 min')
      .replace(/^(\d+)\s*[x×]\s*(\d+(?:[:]\d\d|\s*(?:min|['"])))\s*AMRAP\s*:?$/i,'$1 x AMRAP $2')
      .replace(/^(?:AMRAP)\s+(.+?)\s*[x×]\s*(\d+)\s*(?:sets?|rounds?|giri)?\s*:?$/i,'$2 x AMRAP $1')
      .replace(/^TABATA\s+(\d+)\s*[x×]\s*(?=\d+\s*\/?)/i,'TABATA $1 round ')
      .replace(/^(?:FOR TIME|AMRAP|EMOM)\b.*$/i,s=>s.replace(/\s*\(?(?:TC|time cap)\s*:?\s*(?=\d)/i,' Time cap '));
    if(!line)return [];
    if(/^\d+\s*:\s*\d{2}\s*(?:on|work|off|rest)\b/i.test(line)&&!pair.test(line)&&/\bon\b/i.test(line))
      throw Error('Specifica le serie, ad esempio 4 x 1:00 ON / 0:30 OFF.');
    const tabataTimer=line.match(/^TABATA\s+(?:(\d+)\s*rounds?\s*)?(\d+)\s*["s]?\s*\/\s*(\d+)\s*["s]?\s*:?$/i);
    if(tabataTimer)return ['TABATA '+(tabataTimer[1]||8)+' round '+tabataTimer[2]+'/'+tabataTimer[3]];
    const setClock=line.match(/^(\d+)\s*(?:sets?|serie)\s*(?:of|da)?\s*:?\s*(?:every|ogni|cada)\s+(.+)$/i);
    if(setClock)return ['EVERY '+setClock[2]+' x '+setClock[1]+' sets'];
    const circuit=line.match(/^(?:INTERVAL\s+)?(\d+)\s*(?:rounds?|giri|serie)\s*[:–-]?\s*(\d+)\s*(?:s|sec|")?\s*\/\s*(\d+)\s*(?:s|sec|")?$/i);
    if(circuit)return ['INTERVAL '+circuit[1]+' round '+circuit[2]+'/'+circuit[3]];
    const tabata=line.match(/^TABATA\s+(?:(\d+)\s*rounds?\s+)?(\d+)\s*(?:s|sec|")?\s*ON\s*[-–—/,]?\s*(\d+)\s*(?:s|sec|")?\s*OFF$/i);
    if(tabata)return ['TABATA '+(tabata[1]||8)+' round '+tabata[2]+'/'+tabata[3]];
    const timed=line.match(/^(AMRAP|E\d*MOM)\s+(?:in\s+)?(\d+(?::\d{2}|\s*(?:minutes?|minuti|minutos?|mins?|['"])))\s+((?:\d+\s+|\d+\/\d+\s+).+)$/i);
    if(timed&&!/^(?:\d+\s*(?:rounds?|sets?|giri|sec\w*|s)\b)/i.test(timed[3]))return [timed[1]+' '+timed[2],timed[3]];

    const timing=line.match(pair);
    if(timing){
      if(!timing[1]&&!timing[4])throw Error('ON/OFF: specifica il numero di serie, ad esempio 4 x 40s ON / 20s OFF.');
      if(timing[1]&&timing[4])throw Error('ON/OFF: indica una sola volta il numero di serie.');
      return [`${timing[1]||timing[4]} x ${seconds(timing[2])}s ON - ${seconds(timing[3])}s OFF`];
    }
    const alternating=line.split(/\s+(?=(?:odd|even|pari|dispari)\s*[:–—-])/i);
    if(alternating.length>1&&emomType.test(line.split(/\s/)[0]))return alternating;
    const inline=line.match(/^((?:E\d*MOM|AMRAP|EVERY)\b.*?(?:\d:\d\d|\d\s*(?:min\w*|sec\w*|['"]|s)|sets?|rounds?))\s*:\s*(\d+\s*[^\d\s].*)$/i);
    return inline?[inline[1],inline[2]]:[line];
  });
}

function alternatingStations(exercises){
  const groups=new Map();
  for(const ex of exercises){
    const m=ex.match(/^(?:(?:minutes?|minuti|min)\s+)?(odd|even|dispari|pari|impares|pares)\b\s*(?:minutes?|minuti|min)?\s*[:–—-]?\s*(.+)$/i);
    if(!m)continue;
    const key=/^(odd|dispari|impares)$/i.test(m[1])?1:2;
    if(groups.has(key))throw Error('EMOM: usa una riga per i minuti dispari e una per i pari.');
    groups.set(key,m[2]);
  }
  if(!groups.size)return exercises;
  if(groups.size!==2||exercises.length!==2)throw Error('EMOM: specifica sia i minuti dispari sia i pari, incluso il riposo.');
  return [groups.get(1),groups.get(2)];
}

const kindPattern = /\b(E[1-9]\d*MOM|EMOM|AMRAP|TABATA|FOR\s+TIME|EVERY|INTERVAL(?:\s+TRAINING)?)\b/i;
const onOffHeader = /^(\d+)\s*[x×]\s*(\d+(?::[0-5]\d|\s*(?:min(?:utes?)?|sec(?:onds?)?|m|s|['′"″])))\s*ON\s*[-–—−/]\s*(\d+(?::[0-5]\d|\s*(?:min(?:utes?)?|sec(?:onds?)?|m|s|['′"″])))\s*OFF\s*:?$/i;
const restPattern = /^(?:rest|recupero|riposo|pausa)\b/i;
function roundsOf(s){const m=s.match(/(\d+)\s*(?:rounds?|rondas?|giri|serie|sets?)\b/i)||s.match(/(?:rounds?|rondas?|giri|serie|sets?)\s*[:x]?\s*(\d+)/i);return m?Number(m[1]):null;}
export function parseWod(input) {
  if(input.length>20000)throw Error('Testo troppo lungo: massimo 20.000 caratteri.');
  const death=input.trim().match(/^death by\s+([^\n]+)\n(?:time cap|cap|tc)\s*:?\s*(\d+)\s*(?:min\w*|['’′])$/i);
  if(death){
    if(+death[2]<1||+death[2]>2000)throw Error('Death by: scegli da 1 a 2.000 minuti.');
    const plan=parseWod('EMOM '+death[2]+' min\n'+death[1]);
    plan.intervals.forEach((item,i)=>{item.name=(i+1)+' '+death[1];});
    plan.warnings.push('Death by: una ripetizione in più al minuto. Ferma il timer se non completi la serie.');
    return plan;
  }
  if(/death by|until failure|as long as possible|fino (?:al |a )?cedimento/i.test(input))throw Error('Protocollo a esaurimento: indica il numero massimo di intervalli e le ripetizioni per ciascuno.');
  if(/tabata (?:this|something else)/i.test(input))throw Error('Tabata con più esercizi: indica un blocco TABATA per ciascun esercizio e gli eventuali recuperi tra blocchi.');
  if(!input.trim()) throw Error('Scrivi o carica un allenamento.');

  input=input.replace(/\b(?:AFAP|CHIPPER|AS FAST AS POSSIBLE)\b|for-time/gi,'FOR TIME').replace(/(\d+)\s*RFT\b/gi,'FOR TIME $1 rounds');
  input=input.replace(/por tiempo/gi,'FOR TIME').replace(/rondas?/gi,'rounds');
  input=input.replace(/EMOM[^\n]*todos los ejercicios[^\n]*dentro de 1 minuto,?\s*durante (\d+) minutos/gi,'EVERY 1 min FOR $1 min');
  input=input.replace(/every minute(?: on the minute)? for/gi,'EVERY 1 min FOR');
  input=input.replace(/(?:EVERY|OGNI|CADA)\s+(\d+(?::\d{2})?\s*(?:minutes?|minutos?|minuti|mins?|min|seconds?|secondi|segundos?|sec|s\b|['’′]))\s+(?:FOR|PER|DURANTE)\s+([^\n]+)/gi,(_,slot,total)=>`EVERY ${slot} FOR ${total}`);
  input=input.replace(/(?:complete\s+)?as many (?:rounds?(?: and reps?)?|reps?) as possible in/gi,'AMRAP').replace(/(?:più|piu) (?:giri|round|ripetizioni) possibili in/gi,'AMRAP').replace(/ogni ([23]) minuti per/gi,(_,n)=>`E${n}MOM`);
  const lines=normalizeLines(input);
  const last=lines.at(-1);
  if(!lines.some(l=>kindPattern.test(l)||onOffHeader.test(l)||/^time cap\b/i.test(l))){
    const scheme=lines.findIndex(l=>/^\d+(?:\s*[-–—]\s*\d+){2,}(?:\s*reps?)?$/i.test(l));
    if(scheme>=0&&lines.length>scheme+1)lines[scheme]='FOR TIME '+lines[scheme].replace(/\s/g,'');
  }
  if(last && /^time cap\b/i.test(last)&&!lines.some(l=>kindPattern.test(l)||onOffHeader.test(l))&&lines.length>1){
    const cap=lines.pop();
    const start=lines.findIndex(l=>/^\d|^(?:run|row|bike|swim|ski)\b/i.test(l));
    lines.splice(Math.max(0,start),0,cap);
  }
  // A single trailing prescription applies to the preceding exercise list.
  const headers=lines.map((line,index)=>(onOffHeader.test(line)||kindPattern.test(line))?index:-1).filter(index=>index>=0);
  if(headers.length===1&&headers[0]>0&&lines.slice(headers[0]+1).every(line=>/^(?:time\s*cap|cap|durata|duration)\b/i.test(line))){
    const at=headers[0];const before=lines.splice(0,at);lines.push(...before);
  }
  const blocks=[]; let block=null; const warnings=[];
  for(const line of lines){
    const type=line.match(kindPattern);
    const onOff=line.match(onOffHeader);
    if(/^(?:part(?:e)?\s+)?[A-F][).:]$/i.test(line))continue;
    if((onOff||type)&&block?.type==='FOR TIME'&&!block.lines.length&&/^for\s+time\s*:?$/i.test(block.header)&&blocks.length===1){
      blocks.pop();
      warnings.push('Intestazione For Time: applicato il protocollo successivo.');
      block=null;
    }
    if(/^rest\s*(?:of|remainder|remaining|until)\b/i.test(line)&&block&&/^(EVERY|E\d*MOM)$/i.test(block.type))continue;
    if(restPattern.test(line)&&block?.repeat){
      if(block.gap!=null||!seconds(line))throw Error('AMRAP: indica un solo recupero tra le serie.');
      block.gap=seconds(line);
      continue;
    }
    if(restPattern.test(line)&&/between|tra (?:i|le)|fra (?:i|le)|entre/i.test(line)){
      if(block?.type==='FOR TIME'){
        block.lines.push(line);
        warnings.push('FOR TIME: il recupero tra i giri è compreso nel limite totale e va gestito a mano.');
        continue;
      }
      throw Error('Recupero tra le serie: indica il numero di serie, ad esempio 3 x AMRAP 4 min.');
    }
    if(onOff){
      block={type:'ON/OFF',header:line,timing:onOff,lines:[]};
      blocks.push(block);
    }else if(type){
      if(block && ['FOR TIME','AMRAP'].includes(block.type)&&type[1].toUpperCase()==='EVERY'&&!/\b(?:for|x|×)\s*\d/i.test(line)&&block.lines.length){
        block.lines.push(line);
        warnings.push('La consegna periodica resta nelle note del timer unico, senza avvisi intermedi.');
        continue;
      }
      block={type:type[1].toUpperCase().replace(/\s+/g,' '),header:line,lines:[]};
      const repeat=line.match(repeatedAMRAP);
      if(repeat){
        block.repeat=Number(repeat[1]);
        if(!block.repeat||block.repeat>2000)throw Error('AMRAP: indica da 1 a 2.000 serie.');
        block.header='AMRAP '+repeat[2];
      }else if(block.type==='AMRAP'&&/^\d+\s*(?:x|×|sets?|rounds?|serie)/i.test(line)){
        throw Error('Specifica le serie come 3 x AMRAP 4 min e il recupero su una riga separata.');
      }
      blocks.push(block);}
    else if(!block&&/^(?:time\s*cap|cap)\b/i.test(line)){block={type:'FOR TIME',header:'FOR TIME',lines:[line]};blocks.push(block);warnings.push('Time cap senza protocollo: interpretato come FOR TIME, con un unico timer.');}
    else if(restPattern.test(line)&&!block?.type.startsWith('INTERVAL')&&!(block&&/^(E[1-9]\d*MOM|EMOM)$/.test(block.type)&&!seconds(line))){blocks.push({type:'REST',header:line,lines:[]});block=null;}
    else if(block) block.lines.push(line);
    else if(!blocks.length&&/^(?:\d+\s*[x×]\s*\d+|strength|forza|warm[- ]?up|riscaldamento|skill)\b/i.test(line))warnings.push('Parte senza timer da verificare: '+line);
    else if(!blocks.length) warnings.push(`Titolo o testo introduttivo: ${line}`);
    else throw Error(`Riga fuori da un blocco: “${line}”. Aggiungi il tipo di allenamento.`);
  }
  if(blocks.length&&blocks.every(b=>b.type==='REST')&&warnings.length)
    throw Error('Manca il tempo di lavoro. Per la forza usa ad esempio Every 2 min x 5 sets con il movimento sulla riga seguente.');
  if(!blocks.length) throw Error('Indica il formato: EMOM, E2MOM, E3MOM, AMRAP, TABATA, FOR TIME o INTERVAL.');
  const intervals=[];const summaries=[];const assigned=new Map();
  function add(name,duration,rest,round,blockIndex){
    if(!Number.isInteger(duration)||duration<=0||duration>86400) throw Error('Durata non valida: usa secondi interi positivi, massimo 24 ore.');
    if(intervals.length>=2000) throw Error('Massimo 2.000 intervalli per allenamento.');
    const key=rest?'rest':exerciseKey(name)||name.toLowerCase();
    if(!assigned.has(key)&&!rest)assigned.set(key,palette[assigned.size%palette.length]);
    intervals.push({name,duration,rest,exercise_key:key,color:rest?7:assigned.get(key),round,block:blockIndex+1});
  }
  blocks.forEach((b,bi)=>{
    if(b.type==='REST'){const duration=seconds(b.header);if(!duration)throw Error('Specifica la durata del recupero (es. Recupero 90 s).');add('Recupero',duration,true,0,bi);summaries.push({type:b.type,rounds:0});return;}
    const metadata=b.lines.filter(s=>/^(?:time\s*cap\b|cap\b|durata\b|duration\b|rounds?\s*:?\s*\d+\s*$|\d+\s*(?:rounds?|giri|sets?)\s*$)/i.test(s));
    const info=[b.header,...metadata].join(' ');
    let exercises=b.lines.filter(s=>!metadata.includes(s));
    const inline=b.type==='ON/OFF'?null:b.header.match(/\s[-–—]\s(.+)$|:\s+(.+)$/);
    if(inline&&!/^\d+\s*(?:rounds?|giri|sets?)\s*$/i.test(inline[1]||inline[2]))exercises.unshift(inline[1]||inline[2]);
    exercises=exercises.flatMap(s=>s.split(/\s*,(?!\s*\d)\s*|\s+(?:e|and)\s+(?=\d)/i)).filter(Boolean);
    const header=b.header.split(/\s[-–—]\s|:\s+/)[0];
    const timingHeader=b.type==='FOR TIME'?header.replace(/\b\d+\s*m\s+(?:run|row|swim|ski|bike|corsa)\b/gi,''):header;
    let rounds=roundsOf([header,...metadata].join(' ')),total=seconds(timingHeader);
    if(inline&&/^\d+\s*(?:rounds?|giri|sets?)\s*$/i.test(inline[1]||inline[2]))rounds=roundsOf(inline[1]||inline[2]);
    const durations=metadata.map(seconds).filter(v=>v!==null);
    if(new Set([total,...durations].filter(v=>v!==null)).size>1)throw Error('Durate diverse nello stesso blocco. Controlla il tempo indicato.');
    if(durations.length)total=durations[0];
    if(rounds!==null&&(rounds<1||rounds>2000))throw Error('Il numero di round deve essere tra 1 e 2.000.');
    if(b.type==='FOR TIME'&&exercises.some(ex=>/^\d+\s*[x×]\s*\d+\s*(?:min|['"]|s\b)/i.test(ex)))
      throw Error('Sequenza temporizzata ambigua. Separa i blocchi e indica ON e OFF.');
    if(!exercises.length&&b.type==='ON/OFF')exercises=['Lavoro'];
    if(!exercises.length) throw Error(`${b.type}: aggiungi gli esercizi su righe separate oppure dopo “ — ”.`);
    if(b.type==='ON/OFF'){
      const [, repetitions, on, off]=b.timing;
      rounds=Number(repetitions);
      const work=seconds(on), recovery=seconds(off);
      if(!rounds||rounds>1000||!work||!recovery)throw Error('ON/OFF: indica da 1 a 1.000 round e durate positive per lavoro e recupero.');
      for(let round=1;round<=rounds;round++){
        add(exercises.join(' + '),work,false,round,bi);
        add('Recupero',recovery,true,round,bi);
      }
    }else if(b.type==='EVERY'){
      const timing=header.match(/^EVERY\s+(.+?)\s+FOR\s+(.+)$/i);
      const sets=header.match(/^EVERY\s+(.+?)\s*(?:[x×]\s*|FOR\s+(?=\d+\s*(?:sets?|rounds?|giri|serie)))(\d+)\s*(?:sets?|rounds?|serie|giri)?\s*:?$/i);
      const slot=seconds((sets||timing)?.[1]||'');
      const duration=sets?slot*Number(sets[2]):timing&&seconds(timing[2]);
      if(!slot||!duration||!Number.isInteger(duration/slot)||duration/slot>2000)throw Error('EVERY: indica una durata totale multipla della finestra (es. EVERY 5 min FOR 15 min).');
      rounds=duration/slot;
      for(let r=1;r<=rounds;r++)add(exercises.join(' + '),slot,false,r,bi);
      warnings.push('EVERY: tutti gli esercizi in ogni finestra; il recupero residuo è incluso.');
    }else if(/^(E[1-9]\d*MOM|EMOM)$/.test(b.type)){
      const slot=60*Number(b.type.slice(1,-3)||1);
      exercises=alternatingStations(exercises);
      const combined=exercises.length===1&&exercises[0].match(/^(.+?)\s+(\d+(?:[-–—]\d+){2,})$/);
      if(combined)exercises=[combined[1],combined[2]];
      const progression=exercises.find(s=>/^\d+(?:\s*[-–—]\s*\d+)+$/.test(s));
      if(progression){
        const reps=progression.split(/\s*[-–—]\s*/).map(Number);
        const instructions=exercises.filter(s=>/^(?:START|PARTENZA)\b/i.test(s));
        const movements=exercises.filter(s=>s!==progression&&!instructions.includes(s));
        if(movements.length!==1||!total||total/slot!==reps.length)throw Error('Progressione: serve un esercizio e una ripetizione per ogni finestra temporale.');
        reps.forEach((rep,i)=>add(`${rep} ${movements[0]}${i===0&&instructions.length?' · '+instructions.join(' · '):''}`,slot,false,i+1,bi));
        const key=exerciseKey(movements[0]);const color=intervals[intervals.length-1].color;
        intervals.slice(-reps.length).forEach(i=>{i.exercise_key=key;i.color=color;});
        summaries.push({type:b.type,rounds:reps.length});return;
      }
      let numbered=false,nextStation=1;
      const checkStation=n=>{
        if(+n!==nextStation)throw Error('EMOM: numerazione non consecutiva. Controlla la stazione '+nextStation+'.');
        nextStation++;
      };
      exercises=exercises.flatMap(s=>{
        const range=s.match(/^(?:min(?:uti|utes?)?\s*)?(\d+)\s*[°º]?\s*[-–—]\s*(\d+)\s*[°º:]\s*(.+)$/i);
        if(range){const first=+range[1],last=+range[2];if(last<first||last-first>100)throw Error('Intervallo di stazioni non valido.');checkStation(first);nextStation=last+1;numbered=true;return Array(last-first+1).fill(range[3]);}
        const station=s.match(/^(?:(?:min(?:uto|ute)?|station)\s*)?(\d+)\s*(?:[°º:)]\s*|[.-]\s+)(.+)$/i);
        if(station){checkStation(station[1]);numbered=true;return [station[2]];}return [s];
      });
      if(numbered&&nextStation!==exercises.length+1)throw Error('EMOM: numera tutte le stazioni o usa + per collegare più esercizi.');
      let count=total?total/slot:rounds?rounds*exercises.length:null;
      if(!count||!Number.isInteger(count))throw Error(`${b.type}: indica una durata multipla di ${slot} s oppure il numero di round.`);
      if(rounds&&total&&rounds*exercises.length!==count)throw Error(`${b.type}: durata, round e numero di stazioni non coincidono.`);
      for(let i=0;i<count;i++){const name=exercises[i%exercises.length];add(name,slot,restPattern.test(name),Math.floor(i/exercises.length)+1,bi);}
      rounds=count/exercises.length;
      if(!Number.isInteger(rounds))warnings.push(`${b.type}: ultimo giro incompleto (${count} finestre, ${exercises.length} stazioni).`);
      warnings.push(`${b.type}: ${numbered?'stazioni numerate':'ogni riga è una stazione'}; usa “+” per più esercizi nella stessa finestra. Il recupero residuo resta nella finestra.`);
    }else if(b.type==='AMRAP'||b.type==='FOR TIME'){
      if(!total){
        const error=Error(`${b.type}: ${b.type==='FOR TIME'?'serve un time cap':'specifica la durata'} (es. 12 min).`);
        if(b.type==='FOR TIME'){
          error.code='MISSING_TIME_CAP';
          error.lastBlock=bi===blocks.length-1;
          if(!error.lastBlock)error.message='FOR TIME: inserisci il time cap nel blocco, prima del prossimo protocollo.';
        }
        throw error;
      }
      if(b.repeat){
        for(let r=1;r<=b.repeat;r++){
          add('AMRAP · '+exercises.join(' + '),total,false,r,bi);
          if(b.gap&&r<b.repeat)add('Recupero',b.gap,true,r,bi);
        }
        summaries.push({type:b.type,rounds:b.repeat});
        return;
      }
      const scheme=header.match(/\d+(?:[-–—]\d+)+/);
      add(`${b.type}${scheme?' · '+scheme[0]+' reps':''}${rounds?' · '+rounds+' round':''} · ${exercises.join(' + ')}`,total,false,1,bi);
      if(b.type==='AMRAP')rounds=null;
    }else if(b.type==='TABATA'){
      const custom=header.match(/(\d+)\s*(?:s|sec)?\s*\/\s*(\d+)\s*(?:s|sec)?/i);
      const workMatch=info.match(/(\d+)\s*(?:s|sec|secondi)\s*(?:work|lavoro)/i);
      const restMatch=info.match(/(\d+)\s*(?:s|sec|secondi)\s*(?:rest|recupero|riposo)/i);
      if((workMatch&&!restMatch)||(!workMatch&&restMatch))throw Error('TABATA: indica sia lavoro sia recupero, es. 30/15.');
      const work=custom?+custom[1]:workMatch?+workMatch[1]:20;
      const rest=custom?+custom[2]:restMatch?+restMatch[1]:10;
      rounds=rounds||8;
      if(/\b(?:ON|OFF)\b/i.test(header)&&!custom)throw Error('TABATA: indica i secondi di lavoro e recupero, ad esempio TABATA 6 round 30/15.');
      if(total&&!custom&&!workMatch&&total!==rounds*(work+rest))throw Error('TABATA: durata e round diversi. Specifica ad esempio TABATA 8 round 20/10.');
      if(!custom&&!workMatch)warnings.push('TABATA: applicato lo standard 8 round (se non specificati), 20 s lavoro / 10 s recupero, incluso il recupero finale.');
      for(let r=1;r<=rounds;r++){add(exercises[(r-1)%exercises.length],work,false,r,bi);if(rest)add('Recupero',rest,true,r,bi);}
    }else{
      rounds=rounds||1;
      const circuit=header.match(/(\d+)\s*\/\s*(\d+)$/);
      if(circuit){
        for(let r=1;r<=rounds;r++)for(const ex of exercises){
          add(ex,+circuit[1],false,r,bi);
          if(+circuit[2])add('Recupero',+circuit[2],true,r,bi);
        }
        summaries.push({type:b.type,rounds});
        return;
      }
      for(let r=1;r<=rounds;r++)for(const ex of exercises){const duration=seconds(ex.replace(/\b\d+\s*m\b/gi,""));if(!duration)throw Error(`INTERVAL: manca la durata di “${ex}”.`);add(ex,duration,restPattern.test(ex)||/\b(rest|recupero|riposo|descanso)\b/i.test(ex),r,bi);}
    }
    summaries.push({type:b.type,rounds});
  });
  return {intervals,blocks:summaries,warnings:[...new Set(warnings)]};
}
export const setupInterval=Object.freeze({name:'Ini',duration:10,rest:true});
export function timerSequence(intervals){
  return intervals.flatMap(interval=>[setupInterval,interval]);
}
export function validateWorkout(w){
  const m=w?.model;
  if(typeof w?.text!=='string'||!Array.isArray(m?.intervals)||m.intervals.length>2000 ||
    (m.blocks!=null && (!Array.isArray(m.blocks)||m.blocks.some(b=>typeof b?.type!=='string'||
      (b.rounds!==null && (!Number.isFinite(b.rounds)||b.rounds<0))))) ||
    (m.warnings!=null && (!Array.isArray(m.warnings)||m.warnings.some(w=>typeof w!=='string'))))
    throw Error('Allenamento non valido.');
  validateIntervals(w.name,m.intervals);
}
function validateIntervals(name,intervals){
  if(typeof name!=='string'||!name.trim())throw Error('Inserisci il nome dell’allenamento.');
  if(!intervals?.length)throw Error('Nessun intervallo da esportare.');
  for(const i of intervals){
    if(typeof i?.name!=="string"||!Number.isInteger(i.duration)||i.duration<=0||i.duration>86400||!i.name.trim()||typeof i.rest!=='boolean')throw Error('Controlla nomi e durate degli intervalli (da 1 a 86.400 secondi).');
    if(!i.rest&&!palette.includes(i.color))throw Error('Colore non valido per un esercizio.');
  }
}
export function generateSeconds(template,{name,notes='',intervals}){
  validateIntervals(name,intervals);
  const result=structuredClone(template), timer=result.items[0],base=timer.intervals[0],colors=new Map();
  timer.intervals=intervals.map(i=>{
    const key=i.exercise_key||exerciseKey(i.name);
    if(!colors.has(key)&&!i.rest)colors.set(key,i.color);
    // Use a color present in the native template for recovery exports.
    return {...structuredClone(base),name:i.name,duration:i.duration,rest:i.rest,color:i.rest?5:colors.get(key)};
  });
  timer.name=name.trim();timer.notes=notes;timer.numberOfSets=1;timer.identifier=crypto.randomUUID().toUpperCase();result.identifier=crypto.randomUUID().toUpperCase();
  return result;
}

