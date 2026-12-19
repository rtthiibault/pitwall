/* Objectifs facultatifs. Un engagement est soldé une seule fois à l'arrivée. */
(function(F){
  const X=F.activity,{store,mg,esc,fmt,btn,link,row,show,panel,commands}=X;
  const goal=t=>t===0?'Devancer le coéquipier':'Finir dans le top '+t;
  function offers(m){
    const c=m.cal,[a,b]=c.duel.r,score=Math.max(0,Math.min(100,c.pop+Math.max(-10,Math.min(10,a-b))));
    return [{target:15,length:3,need:2,bonus:12},{target:10,length:6,need:3,bonus:32},
      ...(score>=55?[{target:5,length:6,need:2,bonus:48}]:[])];
  }
  function dossier(){
    const m=store.career(),c=m.cal,d=c.deal;
    const history=(c.milestones||[]).map(x=>row('S'+x.season+' · '+esc(x.title),esc(x.text))).join('');
    const quotes=c.media.map(x=>panel('Saison '+x.season+' · GP '+(x.gp+1),(x.answers||[]).map(a=>row(esc(a.q||'Réponse'),esc(a.t))).join('')||'Ancien entretien sans transcription.', 'Popularité '+fmt(x.pop)+' · forme '+fmt(x.form))).join('');
    show('Ma carrière',row('Popularité',c.pop+' / 100')+row('Duel en course',c.duel.r.join(' – '))+
      (d?row('Prime de résultat · '+goal(d.target),d.hits+' / '+d.need+' · '+d.done+' courses sur '+d.length):'')+
      panel('Moments clés',history||'Tes engagements et résultats apparaîtront ici.',(c.milestones||[]).length+' événements',true)+
      panel('Entretiens',quotes||'Réponds aux médias pour archiver tes déclarations.')+
      panel('Palmarès',c.champs.map(v=>row('Saison '+v.season,'P'+v.myPos+' · '+v.pts+' pts')).join('')||'Termine une saison pour inscrire ton premier résultat.')+btn('moves','Parcours en équipe'));
  }
  commands.dossier=dossier;
  function entry(c,title,text){
    const log=c.milestones??=[];log.unshift({season:c.season,title,text});if(log.length>120)log.pop();
    const t=Date.now();
    c.news.unshift({id:'goal'+t+'-'+log.length,t,cat:'course',src:'Le Fil du Muret',title,body:text});
    c.news.length=Math.min(80,c.news.length);
  }
  commands.promise=v=>{
    const c=store.career().cal,t=Number(v);
    if(c.promise||c.run||c.over||store.careerQualiFor()||![0,10,5].includes(t))return;
    if(!confirm(goal(t)+' au moins une fois sur ce GP ? Engagement public valable pour les trois courses.'))return;
    c.promise={target:t,gp:c.gp,hit:false};
    entry(c,'GP '+(c.gp+1)+' · engagement public',goal(t)+' au moins une fois ce week-end.');
    store.save();X.api.refresh();
  };
  commands.deal=i=>{
    const m=store.career(),c=m.cal,d=offers(m)[i];
    if(!d||!store.careerOpen()||c.over||c.deal||!m.chassis)return;
    if(!confirm('Signer cette prime avec '+m.chassis.name+' pour la saison '+c.season+' ? Le changement d’écurie annulera cet accord.'))return;
    c.deal={...d,done:0,hits:0};entry(c,'Accord avec '+m.chassis.name,goal(d.target)+' · '+d.need+' fois en '+d.length+' courses.');
    store.save();X.api.refresh();
  };
  X.careerResult=(m,r)=>{
    const c=m.cal,d=c.deal,p=c.promise;
    const won=!r.dnf&&r.mate&&(r.mate.dnf||r.pos<r.mate.pos);
    if(p&&p.gp===c.gp){
      p.hit=!!(p.hit||(p.target?!r.dnf&&r.pos<=p.target:won));
      if(c.run+1===store.RUNS_PER_GP){
        const n=p.hit?(p.target===5?4:2):-1;
        c.pop=Math.min(100,Math.max(0,c.pop+n));
        entry(c,r.gp+' · '+(p.hit?'Promesse tenue':'Objectif manqué'),goal(p.target)+' · popularité '+(n>0?'+':'')+n);
        delete c.promise;
      }
    }
    if(d&&d.done<d.length){
      d.done++;if(!r.dnf&&r.pos<=d.target)d.hits++;
      if(d.done===d.length){
        if(d.hits>=d.need)store.addPC(d.bonus,'Prime de contrat · '+m.chassis.name);
        entry(c,'Bilan du contrat · '+m.chassis.name,d.hits+' objectifs réussis · '+(d.hits>=d.need?d.bonus:0)+' PC');
      }
    }
    if(!r.dnf&&r.pos<=3)entry(c,r.gp+' · P'+r.pos,m.driver.name+' sur le podium avec '+m.chassis.name);
    const diff=c.duel.r[0]-c.duel.r[1];
    if(!r.mate||(r.mate.dnf&&r.dnf))return;
    if(Math.abs(diff)===3&&((diff>0&&won)||(diff<0&&!won)))entry(c,'Duel · trois courses d’écart',(diff>0?m.driver.name:m.mate.name)+' prend l’avantage.');
  };
  X.modules.push((page,tab,cid,add,api)=>{
    if(page!=='carriere')return;
    const {m,drvM,ch,mate}=api.ctx(),c=m.cal;
    if(!drvM||!ch||!mate)return;
    const section=X.$('.journey')?.dataset.section;
    if(['weekend','presse','duel'].includes(section)&&!c.over){
      const p=c.promise;
      let html=p?row(goal(p.target),p.hit?'Réussi':'GP en cours'):
        c.run||store.careerQualiFor()?'Prochain engagement au début du prochain GP.':
        '<p>Avant les premières qualifications, choisis une promesse à tenir au moins une fois sur les trois courses. Un échec coûte un point de popularité.</p>'+[0,10,5].map(t=>btn('promise',goal(t)+' · +'+(t===5?4:2),t)).join('');
      const d=c.deal;
      if(d){
        const left=d.length-d.done,need=Math.max(0,d.need-d.hits);
        html+=row('Direction · '+goal(d.target),need===0?(left?'Prime acquise à l’échéance':'Prime versée'):need>left?'Hors d’atteinte':need+' fois en '+left+' courses');
      }else if(store.careerOpen())html+=link('carriere/contrats','Négocier un objectif avec la direction');
      const results=c.gps.filter(g=>g.season===c.season).flatMap(g=>g.res);
      if(section==='duel'){
        const recent=results.slice(-10);
        html+=row('Dix derniers duels · du plus ancien au dernier',recent.map(r=>r.dnf?r.mate==='AB'?'=':'D':r.mate==='AB'||r.pos<r.mate?'V':'D').join(' ')||'En attente');
      }
      add(panel('Engagement du Grand Prix',html,p?goal(p.target):'Presse et rivalité',section!=='weekend'),section==='weekend'?'.fm-lead':'.fm-header');
    }
    if(['contrats','sponsors'].includes(section)){
      const d=c.deal;
      const body=d?row(goal(d.target)+' · '+d.hits+'/'+d.need,d.done+'/'+d.length+' courses · '+d.bonus+' PC possibles'):
        c.over?link('carriere/weekend','Ouvrir la prochaine saison'):!store.careerOpen()?'Les négociations reprendront au début de la prochaine saison.':
        '<p>Négocie une prime facultative avec ton écurie. Un seul accord par saison, sans pénalité financière. Le top 5 se débloque à 55 de popularité ajustée de l’écart du duel (±10).</p>'+
        offers(m).map((o,i)=>row(goal(o.target)+' · '+o.need+' fois en '+o.length+' courses',btn('deal','Signer · +'+o.bonus+' PC',i))).join('');
      add(panel('Négociation · '+ch.name,body,'Prime de résultat',true),'.fm-header');
    }
    if(c.over&&section==='weekend')add(panel('Prochaine saison',row('Nouvelles places sur le marché',link('carriere/contrats','Examiner les contrats'))+btn('dossier','Revoir la saison'),'Mercato',true),'.fm-lead');
  });
})(globalThis.F1);
