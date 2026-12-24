// Der Stummschalter-Hinweis steht fest im Stimmen-Kasten, direkt unter „Probe“ (nicht im langen Grautext) (node tests/t_stumm_hinweis.cjs)
const s=require('fs').readFileSync('index.html','utf8');let bad=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)bad++};
const a=s.indexOf('id="voiceBox"'),b=s.indexOf('id="voiceMute"');
ok('Hinweis liegt im Stimmen-Kasten und nach „Probe“',a>0&&b>a&&b>s.indexOf('id="voiceTry"')&&b-s.indexOf('id="voiceTry"')<400);
ok('Text nennt Stummschalter und Lautstärke',/id="voiceMute"[^>]*>[^<]*Stummschalter[^<]*Lautstärke/.test(s));
process.exitCode=bad?1:0;
