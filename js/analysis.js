/* Les prévisions n'utilisent que les tours terminés. Les rapports restent compacts dans les 30 courses du mode. */
(function(F){
  const X=F.activity,{mg,store,$,row,btn,esc,fmt,show,commands,select,panel}=X;
  const round=n=>Math.round(n*100)/100;
  const pct=n=>Math.round(100*n);
  const fields=['Position','Chrono (s)','Carburant (kg)','ERS (%)','Pneus (°C)','Moteur (°C)','Usure (%)','Eau en piste (%)'];
  const lapTime=(r,id,l)=>r.tArr[id][l]-r.tArr[id][l-1];
  function outlook(r,L,id){
    const v=r.tele[L],me=r.me.i,grid=r.laps[L-1]?.filter(x=>!x.out)||[];
    const pos=grid.findIndex(x=>x.i===me),mine=grid[pos],ahead=grid[pos-1];
    if(!v||!mine)return {title:'Stratégie',html:'Les écarts seront disponibles à la fin du premier tour.'};
    const target=grid.find(x=>x.i===id)||ahead||grid[1];
    const flag=r.flags[L],safety=['sc','vsc'].includes(flag?.k);
    const loss=(safety?9:19)+Math.max(1.8,2.93-.34*r.me.M('pit'));
    const exit=1+grid.filter(x=>x!==mine&&x.gap<mine.gap+loss).length;
    const left=r.LAPS-L,margin=mg.fuelDelta(v.fuel,v.burn,left);
    const rival=target&&r.field.find(x=>x.i===target.i);
    const gap=target?target.gap-mine.gap:0;
    const undercut=ahead&&ahead.wear>.45&&mine.gap-ahead.gap<2.5&&left>3;
    const wet=r.weather[L]?.wet||0;
    const warn=[safety&&flag.t,margin<-.2&&'Carburant bas',v.tEng>mg.ENG_CRIT&&'Refroidir',v.tTyre>mg.TYRE_HI&&'Pneus chauds',
      wet>.25&&mg.isSlick(mine.ty)&&'Piste mouillée',mine.wear>.75&&'Usure élevée',undercut&&'Undercut possible',target&&gap>0&&gap<1&&'Rival à moins de 1 s'].filter(Boolean);
    const estimate=(delay)=>{
      const pace=x=>{
        const times=[];
        for(let l=L;l>Math.max(0,L-3);l--)if(!r.field.find(y=>y.i===x.i).pitLoss[l])times.push(lapTime(r,x.i,l));
        return times.length?times.reduce((a,b)=>a+b)/times.length:null;
      };
      const ref=pace(mine);
      if(ref===null)return exit;
      return 1+grid.filter(x=>x!==mine&&x.gap+((pace(x)??ref)-ref)*delay<mine.gap+loss).length;
    };
    let base=L;
    while(base>0&&base>L-3&&!r.me.pitLoss[base])base--;
    const rate=(v.wear-r.tele[base].wear)/(L-base);
    const remaining=v.wear>=.75?'Seuil atteint':rate>0?'≈ '+Math.ceil((.75-v.wear)/rate)+' tours':'Mesure en cours';
    return {title:warn[0]||'Box ≈ P'+exit,html:
      `<p>${esc(warn.join(' · ')||'Tour '+L+' · Aucun seuil franchi')}</p>`+
      row('Arrêt immédiat · perte estimée '+fmt(loss)+' s','≈ P'+exit)+
      (left>3?row('Dans 3 tours · rythme récent','≈ P'+estimate(3)):'')+
      '<small>Projection sur trois chronos hors arrêts, à régime de course constant, sans autre arrêt ni incident.</small>'+
      row('Marge à l’arrivée au mélange actuel',fmt(margin)+' tour(s)')+
      row('ERS au prochain tour, même mode',fmt(Math.max(0,Math.min(100,v.bat+(mg.ERS[v.ers]?.d||0))))+' %')+
      row('Avant 75 % d’usure · rythme récent',remaining)+
      row('Moteur / pneus',fmt(v.tEng)+' °C / '+fmt(v.tTyre)+' °C')+
      (rival?row('Rival suivi',select('Rival',grid.filter(x=>x!==mine).map(x=>[x.i,r.field.find(y=>y.i===x.i).name]),target.i))+
        row(esc(rival.name)+' · '+target.ty+' usés à '+pct(target.wear)+' %',(gap<0?'Devant ':'Derrière ')+fmt(Math.abs(gap))+' s')+
        row('Dernier tour · toi / rival',fmt(lapTime(r,me,L))+' / '+fmt(lapTime(r,target.i,L))+' s'):'')};
  }
  X.engineer=(r,ctx,getLap)=>{
    const history=[],me=r.me.i,start=r.me.used[0];
    let rival,latest;
    const log=(lap,msg)=>history.push([lap,msg]);
    const events=L=>[...r.events.filter(e=>e.lap<=L&&(e.who===me||e.who==null)&&e.txt).map(e=>[e.lap,e.txt]),...history].sort((a,b)=>b[0]-a[0]).slice(0,45);
    const open=()=>{
      const L=getLap();
      show('Muret · pause au tour '+L,outlook(r,L,rival).html+panel('Journal radio',journal(events(L))));
      X.dialog.dataset.live='1';
    };
    commands.Rival=id=>{rival=Number(id);open();};
    const tick=L=>{
      const b=$('#xEngineer');
      if(!b||L===latest)return;
      latest=L;
      const title=outlook(r,L,rival).title;
      b.textContent=title;b.title='Stratégie · estimations, rival et radio';

    };
    function finish(){
      if(X.dialog?.dataset.live)X.close();
      const data=[];
      for(let l=1;l<=r.laps.length;l++){
        const grid=r.laps[l-1],i=grid.findIndex(x=>x.i===me),v=r.tele[l];
        if(!v||v.out||i<0)break;
        data.push([i+1,round(lapTime(r,me,l)),round(mg.KG(v.fuel,r.LAPS)),Math.round(v.bat),Math.round(v.tTyre),Math.round(v.tEng),pct(v.wear),pct(r.weather[l]?.wet||0),grid[i].ty,v.mix,v.ers,r.flags[l]?.k||'',round(r.me.pitLoss[l]||0)]);
      }
      return {data,events:events(r.LAPS),cid:ctx.race.circuitId,of:r.LAPS,start};
    }
    return {tick,log,open,finish};
  };
  function journal(lines){return lines.map(([n,t])=>row('T'+n,esc(t))).join('')||'Aucun message enregistré.';}
  function chart(a,k){
    k=Number(k);
    const values=a.data.map(d=>d[k]),lo=Math.min(...values),hi=Math.max(...values);
    const points=values.map((v,i)=>[6+i*588/Math.max(1,values.length-1),k===0?8+110*(v-lo)/(hi-lo||1):118-110*(v-lo)/(hi-lo||1)]);
    return `<svg class="pwX-plot" viewBox="0 0 600 126" aria-label="${fields[k]}"><path stroke="#ffffff26" d="M6 8H594M6 63H594M6 118H594"/>
      ${points.map(([x],i)=>a.data[i][12]?`<path stroke="#ffcd5a" stroke-dasharray="4" d="M${x} 0v126"/>`:'').join('')}
      <polyline fill="none" stroke="#62e6ff" stroke-width="2.6" points="${points.join(' ')}"/><circle fill="white" r="5" cx="${points[0][0]}" cy="${points[0][1]}"/></svg>`+
      row('Min. '+fmt(lo),'Max. '+fmt(hi))+`<input aria-label="Tour analysé" type="range" min="1" max="${values.length}" value="1" class="pwX-lap"><output></output>`;
  }
  let report;
  commands.report=index=>{
    report=store.mgr().races[index]?.analysis;
    if(!report)return;
    const a=report,stops=a.data.flatMap((d,i)=>d[12]?[{tyre:d[8],lap:i+1}]:[]);
    show('Débriefing · '+store.mgr().races[index].gp,
      (a.data.length?select('Courbe',fields.map((l,i)=>[i,l]),0)+'<div id="pwX-graph"></div>':'Aucun tour terminé.')+
      panel('Relais et arrêts',row('Départ',esc(a.start))+stops.map(s=>row('T'+s.lap+' → '+s.tyre,fmt(a.data[s.lap-1][12])+' s')).join('')+
        (a.start&&stops.length<=2?btn('reuse','Reprendre ce plan pour la prochaine course'):'')+'<small>Les traits dorés indiquent les arrêts. Le plan est adapté à la longueur du GP suivant.</small>',stops.length+' arrêt(s)',true)+
      panel('Décisions et radio',journal(a.events),a.events.length+' événements'));
    if(a.data.length)commands.Courbe(0);
  };
  commands.Courbe=k=>{
    const g=$('#pwX-graph');g.innerHTML=chart(report,k);
    const slider=$('input',g);
    slider.oninput=()=>{
      const i=slider.value-1,d=report.data[i],p=$('polyline',g).points.getItem(i),c=$('circle',g);
      c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);
      $('output',g).innerHTML=row('Tour '+(i+1)+' · P'+d[0]+' · '+esc(d[8])+' · '+fmt(d[1])+' s',fields[k]+' · '+fmt(d[k]))+
        row(esc(mg.MIX[d[9]]?.name)+' / '+esc(mg.ERS[d[10]]?.name),esc(d[11]||'')+(d[12]?' · BOX':''));
    };slider.oninput();
  };
  commands.reuse=()=>{
    const a=report;if(!mg.TYRES[a.start])return;
    store.setTyre(a.start);store.setPlan(a.data.flatMap((d,i)=>d[12]?[{tyre:d[8],lap:i+1}]:[]),a.of);
    X.close();X.api.notify('Plan enregistré · vérifie la météo avant le départ');
    if(!$('.race-modal'))X.api.refresh();
  };
})(globalThis.F1);
