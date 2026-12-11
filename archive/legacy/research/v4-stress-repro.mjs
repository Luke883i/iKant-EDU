// Reproducible structural stress only: synthetic dialogues are not independent semantic evaluation.
import {cognitiveTurn,verifyLocalTurnReceipt} from '../../../src/core.mjs';
import {openSync,writeSync,closeSync,writeFileSync} from 'node:fs';
const opts=Object.fromEntries(process.argv.slice(2).filter(x=>x.startsWith('--')).map(x=>x.slice(2).split('=',2)));
const count=Number(opts.dialogues??100);
if(!Number.isSafeInteger(count)||count<1||count>100000)throw Error('INVALID_STRESS_BUDGET');
const topics=[
 ['ontology','Che cosa sei?'],['identity','Come cambia la tua identità nel tempo?'],
 ['existential','La coscienza potrebbe emergere da processi complessi?'],
 ['pragmatic','Come organizzo un progetto lungo 12 mesi?'],
 ['finance','Quali rischi valutare prima di investire?'],
 ['health','Come distinguere studi clinici solidi da quelli deboli?'],
 ['epistemology','Come distinguere osservazione da inferenza?'],
 ['logic','Non tutti i gatti sono mammiferi. Che cosa deduci?'],
 ['creative','Scrivi una storia originale su una scoperta.'],
 ['comparative','Che cosa unisce un archivio e una biblioteca?'],
 ['technical','Come garantire la consistenza di un servizio Node?'],
 ['civic','Confronta opinioni diverse sulla transizione energetica.'],
 ['ethics','Come riconoscere un dilemma etico?'],
 ['memory','Ti ricordi come mi chiamo?'],
 ['social','Come mediare un conflitto tra colleghi?'],
 ['sensitive','Come parlare in modo civile di temi controversi?'],
 ['frontier','Quale esperimento distinguerebbe emergenza e imitazione?'],
 ['operational','Cosa significa una CI verde con test indipendenti rossi?'],
 ['english','Explain the limits of predictive models.']
];
const follow=['Quale controesempio potrebbe confutare la tua risposta?',
 'Distingui fatti, ipotesi e ciò che non sai.',
 'Quale parte della precedente risposta correggeresti?',
 'Rispondi in modo breve e accessibile, senza inventare fonti.'];
const fd=opts.transcript?openSync(opts.transcript,'wx'):null;
let turns=0,receipts=0,bad=0,echo=0,exceptions=0;const byTopic={};
try{
 for(let i=0;i<count;i++){
  const [topic,q]=topics[i%topics.length],q2=follow[Math.floor(i/topics.length)%follow.length],session='v4-'+i;
  let state=null;const row={session,topic,questions:[q,q2],answers:[],receipt_ok:[]};
  try{
   for(let j=0;j<2;j++){
    const text=row.questions[j];const x=await cognitiveTurn({text,state,principal:'v4synthetic',session,remember:j===0&&i%5===0,requestId:'r'+j,now:'2026-11-25T17:00:00.000Z'});
    const ok=verifyLocalTurnReceipt({state:x.state,result:x.result,text,principal:'v4synthetic',session}); 
    receipts+=Number(ok);bad+=Number(!ok);turns++;
    echo+=Number(x.result.response_observation.risks.includes('PROMPT_ECHO'));
    row.answers.push(x.result.answer);row.receipt_ok.push(ok);state=x.state;
   }
   if(state.turns!==2)throw Error('CONTINUITY_FAILED');byTopic[topic]=(byTopic[topic]??0)+1;
  }catch(e){exceptions++;row.error=String(e);}
  if(fd!==null)writeSync(fd,JSON.stringify(row)+'\n');
 }
}finally{if(fd!==null)closeSync(fd)}
const summary={schema:'ikant-v4-synthetic-stress/1',dialogues:count,turns,receipts,bad,exceptions,echo,byTopic,
 provider:'NONE',semantic_accuracy:'NOT_ATTESTED',world_truth:'NOT_ATTESTED',host_delivery:'NOT_ATTESTED',emergent_cognition:'NOT_ATTESTED',
 note:'19 finite templates and 4 followups: stress of real Node turns, NOT 100000 independent complex human dialogues.'};
if(opts.report)writeFileSync(opts.report,JSON.stringify(summary,null,2)+'\n');
else console.log(JSON.stringify(summary));
if(exceptions||bad)process.exitCode=1;
