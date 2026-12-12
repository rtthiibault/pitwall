/* Maquettes de jeu. Repère de l'atelier : X = largeur, Y = hauteur, Z = face visible.
   Chaque sous-ensemble possède son propre déplacement pour la vue éclatée. */
import * as T from 'three';
const pi = Math.PI, tau = pi * 2, sides = [-1, 1];
const vec = (x,y,z) => new T.Vector3(x,y,z);
const across = [0,0,pi/2], forward = [pi/2,0,0];

export function component(id, level) {
  const part = new T.Group(), l = level, n = level / 5;
  let section = part, feature;
  const materials = new Map(), geometries = new Map();
  function metal(color, metalness=.54, roughness=.32) {
    const m = new T.MeshStandardMaterial({ color, metalness, roughness });
    materials.set(color,m);
    return m;
  }
  const carbon = metal(0x24304c,.42,.3), black = metal(0x0b1021,.12,.58),
    alloy = metal(0xb9cce0,.79,.24), titanium = metal(0x667796,.74,.34),
    orange = metal(0xff9827,.36,.25), red = metal(0xff293c,.32,.28),
    cyan = metal(0x1bcde5,.33,.2), pale = metal(0xf4f8ff,.32,.28);
  const mod = l ? orange : titanium;
  function block(x,y,z) {
    section = new T.Group();
    section.userData.move = vec(x,y,z);
    part.add(section);
  }
  function shape(geo, mat, x,y,z, rot) {
    const o = new T.Mesh(geo, mat);
    if (rot?.length) o.rotation.set(...rot);
    o.position.set(x,y,z);
    section.add(o);
    return o;
  }
  function geo(key,make) {
    if (!geometries.has(key)) geometries.set(key,make());
    return geometries.get(key);
  }
  function box(mat,x,y,z,w,h,d,rot) {
    const o = shape(geo('cube',()=>new T.BoxGeometry()),mat,x,y,z,rot);
    o.scale.set(w,h,d);
    return o;
  }
  function drum(mat,x,y,z,r,h,rot=forward,count=32) {
    const o = shape(geo('cyl'+count,()=>new T.CylinderGeometry(1,1,1,count)),mat,x,y,z,rot);
    o.scale.set(r,h,r);
    return o;
  }
  function ring(mat,x,y,z,r,t,rot) {
    return shape(geo([r,t].join(),()=>new T.TorusGeometry(r,t,10,48)),mat,x,y,z,rot);
  }
  function pipe(mat,r,...pts) {
    const curve = new T.CatmullRomCurve3(pts.map(p=>vec(...p)));
    return shape(new T.TubeGeometry(curve,Math.max(4,pts.length*5),r,10,false),mat,0,0,0);
  }
  function panel(mat,x,y,z,pts,d,rot,bevel=.024) {
    const path = new T.Shape(pts.map(p=>new T.Vector2(...p)));
    const g = new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
    g.translate(0,0,-d/2);
    return shape(g,mat,x,y,z,rot);
  }
  function round(mat,x,y,z,w,h,d,c=.09,rot) {
    const a=w/2,b=h/2;
    return panel(mat,x,y,z,[[c-a,-b],[a-c,-b],[a,c-b],[a,b-c],[a-c,b],[c-a,b],[-a,b-c],[-a,c-b]],d,rot,.018);
  }
  function radial(count,f) {
    for(let i=0;i<count;i++) {
      const t=i*tau/count;
      f(Math.cos(t),Math.sin(t),t,i);
    }
  }
  const bolts=(x,y,z,r,count=6)=>radial(count,(a,b)=>drum(alloy,x+a*r,y+b*r,z,.042,.065,forward,6));
  function axle(x,y,z,r=1) {
    drum(carbon,x,y,z,.39*r,.3);
    ring(titanium,x,y,z+.155,.32*r,.035);
    bolts(x,y,z+.17,.245*r);
    drum(alloy,x,y,z+.19,.155*r,.14,forward,6);
    drum(black,x,y,z+.266,.078*r,.02);
  }
  function gear(x,y,z,r,d,col,teeth) {
    const outline=[];
    radial(teeth,(_a,_b,t)=>{
      for(const [delta,k] of [[0,.88],[.22,1],[.63,1],[.8,.88]]) {
        const a=t+delta*tau/teeth;
        outline.push([Math.cos(a)*r*k,Math.sin(a)*r*k]);
      }
    });
    panel(col,x,y,z,outline,d,null,.008);
    drum(carbon,x,y,z,r*.65,d+.035);
    ring(alloy,x,y,z+d/2+.03,r*.52,.032);
    drum(titanium,x,y,z,r*.24,d+.12,forward,8);
  }

  if (['fw_main','fw_gurney','fw_end','rw','active','beam_wing'].includes(id)) {
    const front=id.startsWith('fw'), beam=id==='beam_wing', end=id==='fw_end', flap=id==='fw_gurney';
    const a=front?2.45:beam?1.65:1.9, h=front?.81:beam?.49:1.35;
    feature=({fw_main:'Courbure du plan et ailettes latérales',fw_gurney:'Hauteur du volet et renforts',fw_end:'Dérives et déflecteurs',active:'Ouverture du volet mobile et vérin',rw:'Inclinaison des plans et fentes latérales',beam_wing:'Cambrure du plan inférieur et dérives'})[id];
    // Profils creux à corde variable, cambrure continue sur l'envergure.
    const count=beam?2:3;
    for(let j=0;j<count;j++){
      block(0,(j-.7)*.53,(1-j)*.22);
      const bend=front?.18+n*.27:.09+n*.13;
      const pts=[];
      for(let v=0;v<=40;v++) {
        const u=(v%20)/20, t=v===40?0:v<20?u:1-u;
        const x=(t*2-1)*a, y=bend*(x*x/(a*a)-.4);
        pts.push([x,y+(v<20?.055:-.055)]);
      }
      pts.pop(); pts.push([-a,-.055+bend*.6]);
      const angle=id==='active'&&j===2? .54-n*.72 : front?.28+j*.08:.48-n*.3;
      panel(j===0?carbon:j===1?titanium:mod,0,j*(h*.34),.48-j*.47,pts,j===0?.73:.45,[angle,0,0],.014);
    }
    for(const s of sides) {
      block(s*.51,.05,0);
      panel(end?mod:red,a*s,h*.46,0,[[-.9,-h*.5],[.45,-h*.5],[.74,-.08],[.57,h*.57],[-.65,h*.57],[-.9,h*.2]],.075,[0,pi/2,0]);
      box(pale,(a+.055)*s,h*.43,0,.026,.062,1.51,[.18,0,0]);
      for(let i=0;i<1+l;i++){
        const d=front?i*.14:i*.16;
        if(!flap) box(mod,(a+.11)*s,.06+d,.27-i*.075,end?.3:.12,.05,.67,[.31,0,0]);
      }
      block(0,-.55,0);
      if(front) box(titanium,.26*s,.42,.12,.08,.86,.37,[-.3,0,0]);
      else panel(carbon,s*.32,-.44,0,[[-.5,-.4],[-.08,-.43],[.38,.55],[-.16,.5]],.12,[0,pi/2,0]);
    }
    block(0,.64,0);
    if(front) {
      panel(red,0,.69,0,[[-.31,-.18],[.31,-.18],[.39,.14],[.24,.23],[-.24,.23],[-.39,.14]],1.54,[-.22,0,0]);
      box(pale,0,.93,0,.18,.04,1.53,[-.22,0,0]);
      if(flap) for(const s of sides){
        box(mod,1.31*s,.7,-.64,1.91,.09+.29*n,.05);
        for(let i=0;i<=l;i++) box(mod,(.43+i*.31)*s,.64,-.52,.045,.18,.29);
      }
    } else if(!beam) {
      round(carbon,0,.82,-.42,.27,.25,.83);
      drum(mod,0,.71,-.1,.07,.63,[-.7,0,0]);
    }
  } else if (['floor','floor_edge','diffuser','heatshield','cooling'].includes(id)) {
    const side=id==='floor_edge', heat=id==='heatshield', vent=id==='cooling', floor=id==='floor';
    feature=heat?'Feuilles isolantes et entretoises':vent?'Nombre et inclinaison des ouïes':side?'Ailettes du bord d’attaque':floor?'Canaux sous le plancher':'Nombre et hauteur des cloisons';
    block(0,-.4,0);
    const w=side?3:floor?3.38:3.85;
    round(heat?orange:carbon,0,0,0,w,2.1,.12,.23,forward);
    for(const s of sides) {
      box(red,s*(w/2-.06),.09,0,.085,.11,1.74);
      drum(alloy,s*(w/2-.17),.08,.82,.055,.08,[],6);
    }
    block(0,.45,0);
    const k=3+l, dy=heat?.08:vent?.21:.35+n*.32;
    for(let i=0;i<k;i++) {
      const t=i/(k-1)-.5;
      if(heat) round(i%2?titanium:mod,0,.15+i*.109,0,3.3,1.68,.04,.16,forward);
      else if(vent) box(i%2?carbon:mod,0,.22,t*1.65,3.2,.08,.35,[.4+n*.45,0,0]);
      else panel(i===k-1||i===0?red:mod,t*(w-.61),.09,0,[[-.93,0],[-.82,dy],[-.3,dy*.86],[.91,side?.22:.02],[.91,0]],.064,[0,pi/2,t*.19]);
    }
    if(floor) {
      // Prolongement du plancher, patin central et deux entrées Venturi.
      block(0,-.2,-.81);
      round(carbon,0,0,-1.89,w,1.88,.12,.19,forward);
      for(const s of sides) {
        round(titanium,s*.84,.25,-1.72,1.32,.44,1.63,.18);
        round(black,s*.84,.24,-2.56,1.17,.29,.04,.12);
        box(mod,s*1.52,.11,-1.75,.075,.22,1.83);
      }
      block(0,.84,0);
      box(alloy,0,.485,-1.79,.16,.12,2.1);
    }
    if(!vent&&!heat&&!side) {
      block(0,.95,0);
      box(titanium,0,.08+dy*.79,0,w-.53,.06,1.85,[-Math.atan(dy/2),0,0]);
      box(red,0,.09+dy*1.14,.91,w-.51,.09,.08);
    }
  } else if (['mirrors','airbox','brake_ducts','sidepods','plenum','engine_cover','nose','mono','balance','ballast','halo'].includes(id)) {
    if (id==='mirrors') {
      feature='Ailettes du support et finesse de la coque';
      for(const s of sides){
        block(s*.5,.35,0);
        round(red,s*1.21,.36,0,1.52,.69-n*.16,.56,.14);
        round(carbon,s*1.21,.36,.31,1.34,.52-n*.16,.055,.09);
        round(alloy,s*1.21,.36,.36,1.22,.44-n*.16,.04,.08);
        block(s*.28,-.43,0);
        pipe(carbon,.095,[s*.3,-.55,0],[s*.86,-.35,0],[s*1.16,.16,0]);
        for(let i=0;i<=l;i++)box(mod,s*(.63+i*.13),-.19,0,.055,.38,.27,[0,0,-s*.33]);
      }
    } else if (['airbox','brake_ducts','sidepods','plenum'].includes(id)) {
      const pair=id==='sidepods', intake=id==='airbox', chamber=id==='plenum';
      feature=chamber?'Volume et nervures de la chambre':'Ouverture et guides du flux d’air';
      for(const s of pair?sides:[0]) {
        const x=s*1.28,w=pair?1.95:intake?1.68:2.33,h=pair?.84:intake?1.62:1.18;
        block(s*.44,0,-.4);
        round(carbon,x,0,-.34,w,h,1.38,h*.3,[-.16,0,0]);
        round(red,x,.12,.34,w+.1,h,.45,h*.34);
        block(s*.3,.03,.48);
        round(black,x,.12,.59,w-.14,h-.16,.062,h*.28);
        for(let i=0;i<2+l;i++)box(mod,x+((i+1)/(l+3)-.5)*(w-.25),.12,.66,.058,h-.23,.16,[0,0,.17]);
        if(chamber)for(let i=0;i<6;i++)drum(alloy,(i-2.5)*.37,-.75,0,.159,.64,[]);
      }
    } else {
      const cockpit=id==='halo'||id==='mono', weights=id==='balance'||id==='ballast';
      feature=weights?'Répartition des masses sur la platine':cockpit?'Arceau et renforts de la cellule':'Largeur du profil et nervures de la coque';
      block(0,-.45,0);
      round(carbon,0,0,0,weights?3.5:2,weights?1.84:3,.26,.41,forward);
      block(0,.34,0);
      if(cockpit) {
        round(titanium,0,.25,0,1.93,2.72,.35,.47,forward);
        round(black,0,.44,0,1.31,2,.03,.38,forward);
        round(red,0,.66,-.83,1.24,1.18,.34,.31,[-.26,0,0]);
        block(0,.87,0);
        pipe(id==='halo'?mod:carbon,.124-.032*n,[-.86,.51,-.82],[-.75,1.22,.08],[0,1.19,.96],[.75,1.22,.08],[.86,.51,-.82]);
        pipe(titanium,.09,[0,.33,1.29],[0,1.19,.96]);
      } else if(!weights) {
        const h=id==='nose'?.56:1.17;
        panel(red,0,.38,0,[[-.81,-1.23],[.81,-1.23],[.64,0],[.45-.27*n,1.39],[n*.27-.45,1.39],[-.64,0]],h,[pi/2-.19,0,0]);
        box(pale,0,.43+h/2,0,.16,.03,2.56,[pi/2-1.76,0,0]);
      }
      for(const s of sides){
        block(s*.44,0,0);
        for(let i=0;i<2+l;i++){
          if(weights) round(i%2?alloy:mod,s*(id==='balance'?1.1-.56*n:.79),.27+.135*i,0,1.21,1.38,.085,.12,forward);
          else box(mod,s*(cockpit?.96:.78),.29,-1.04+i*.33,.18,.34,.086,[-.37,0,0]);
        }
      }
    }
  } else if (['rims','brakes','brake_life','hubs','tyres','clutch','launch'].includes(id)) {
    const tire=id==='tyres', rim=tire||id==='rims', brake=id.startsWith('brake'), hub=id==='hubs';
    const endurance=id==='brake_life';
    feature=endurance?'Épaisseur de la piste et ailettes de ventilation':brake?'Perçages du disque et étrier':rim?'Dessin des rayons et capteurs':hub?'Billes de roulement et cage':'Empilement des disques et fixations';
    block(0,0,-.55);
    if(tire) {
      drum(black,0,0,0,1.42,.97,forward,64);
      for(const s of sides) {
        ring(black,0,0,.4*s,1.32,.128);
        ring(red,0,0,.494*s,1.216,.036);
      }
    }
    const r=hub?.82:1.04;
    drum(titanium,0,0,0,r,rim?1.06:.18,forward,64);
    block(0,0,.15);
    if(rim||hub||brake){
      const z=rim?.54:.107;
      drum(brake?alloy:black,0,0,z,r*.95,.034,forward,64);
      ring(rim?mod:carbon,0,0,z+.025,r*.957,.047);
      radial(6+l,(a,b,t)=>{
        if(brake) {
          for(let j=0;j<4;j++)drum(black,a*(.58+j*.088)-b*j*.054,b*(.58+j*.088)+a*j*.054,z+.025,.031,.02,forward,8);
        } else if(hub) {
          shape(geo('bearing',()=>new T.SphereGeometry(.129,16,12)),mod,.574*a,.574*b,z+.035);
        } else box(mod,.611*a,.611*b,z+.057,.694,.144-.009*l,.073,[0,0,t+.21]);
      });
      if(brake) {
        if(endurance) {
          block(0,0,-1.08);
          const d=.12+n*.25;
          drum(carbon,0,0,-d-.1,1.04,.111,forward,64);
          radial(16+l*4,(a,b,t)=>box(mod,a*.81,b*.81,-d*.5-.09,.4,.054,d,[0,0,t+.21]));
          block(0,0,.55);
          ring(mod,0,0,.134,.951,.047);
          ring(titanium,0,0,.135,.466,.044);
        }
        block(.6,.11,0);
        round(endurance?carbon:red,.91,0,.01,.46,1.18,endurance?.77:.54,.145);
        for(let i=0;i<2+l;i++)box(mod,.92,(i-(l+1)/2)*.128,endurance?.414:.301,.28,.062,.032);
        bolts(.91,0,endurance?.408:.298,.155,4);
      }
    } else {
      for(let i=0;i<2+l;i++){
        block(0,0,(i+1)*.26);
        drum(i%2?titanium:carbon,0,0,.17+.129*i,.91,.12);
        ring(mod,0,0,.17+.129*i,.9,.024);
      }
    }
    block(0,0,1.01);
    const depth=rim?.65:hub||brake?.19:.45+.129*l;
    if(id==='launch')gear(0,0,depth,.73,.11,red,16);
    axle(0,0,depth);
  } else if(['gearbox_p','gearbox_rel','ratios','diff'].includes(id)) {
    const ratios=id==='ratios', diff=id==='diff', heavy=id==='gearbox_rel';
    feature=ratios?'Diamètre et denture des huit rapports':diff?'Satellite et couronne':'Denture et épaisseur des pignons';
    block(0,0,-.72);
    round(carbon,0,0,-.89,3.04,1.81,.17,.26);
    for(const s of sides) {
      const x=s*.703;
      drum(alloy,x,0,0,.148,2.38);
      for(let i=0;i<(ratios?4:diff?1:3);i++) {
        block(.36*s,0,(i-1)*.66);
        const delta=s*(i-1.5)*(ratios?.122:.06);
        gear(x,0,-.43+i*(ratios?.41:.62),.738+delta,heavy?.18+n*.24:.18,i%2?titanium:mod,12+l*2+i);
      }
      block(s*.47,0,1.03);
      if(diff)gear(x,0,.31,s>0?.53:.91,.42,red,16+l);
      axle(x,0,1);
    }
  } else if (['susp_f','susp_r','dampers','arb','steering','driveshafts','hydraulics','pitcrew','injection'].includes(id)) {
    const suspension=id.startsWith('susp'), spring=id==='dampers'||suspension;
    const tool=id==='pitcrew', inject=id==='injection', arb=id==='arb';
    feature=tool?'Manchon et bagues de la clé de roue':inject?'Ailettes de l’injecteur':spring?'Pas du ressort et position des ancrages':arb?'Bras et bagues de réglage':'Cannelures et manchons';
    block(0,0,0);
    drum(alloy,0,0,0,.115,3.68,across);
    if(suspension) for(const s of sides) {
      block(0,.61*s,0);
      pipe(carbon,.069,[-1.54,.59*s,-.69],[1.37,0,0],[-1.54,.59*s,.69]);
      drum(red,-1.49,.55*s,0,.105,1.45);
    }
    block(0,.64,0);
    if(spring) {
      drum(carbon,-.36,0,0,.223,1.59,across);
      const points=[];
      for(let i=0;i<=120;i++){
        const a=i/120*tau*(5+l);
        points.push([-1.01+i/66,Math.cos(a)*.37,Math.sin(a)*.37]);
      }
      pipe(mod,.052,...points);
      for(const s of sides)drum(red,-.1+s*.94,0,0,.45,.11,across);
      if(id==='susp_r')pipe(alloy,.091,[-1.6,.7,-.5],[-.6,.73,0],[1.53,0,0]);
    } else if(tool) {
      drum(red,-.38,0,0,.53,1.57,across);
      round(carbon,-.51,-.82,0,.48,1.29,.49,.11,[0,0,-.18]);
      round(red,-.65,-1.34,0,.83,.32,.71,.13);
      box(alloy,-.18,-.59,0,.19,.3,.22);
    } else if(arb) {
      for(const s of sides)pipe(red,.125,[s*1.35,0,0],[s*1.92,.1,0],[s*1.95,.29,1.33]);
    } else {
      drum(inject?red:carbon,0,0,0,inject?.32:.257,2.27,across);
      if(id==='steering') drum(red,-.67,.33,0,.212,.9,[0,0,.38]);
      if(id==='hydraulics')pipe(cyan,.064,[-.8,0,0],[-.82,.62,0],[.74,.61,0],[.84,0,0]);
    }
    for(const s of sides) {
      block(s*.6,0,0);
      if(spring) {
        ring(titanium,1.72*s,0,0,.212,.092);
        drum(alloy,1.72*s,0,0,.107,.32,forward,6);
      } else {
        drum(titanium,s*1.27,0,0,.343,.76,across,12);
        drum(alloy,s*1.73,0,0,.226,.47,across,6);
        for(let i=0;i<2+l;i++) drum(mod,s*(.92+i*.102),0,0,.39,.052,across);
      }
    }
  } else if (['engine_life','ice','exhaust','manifolds','wastegate','turbo','mguk','regen','oil','oiltank','fuel'].includes(id)) {
    if(id==='ice'||id==='engine_life') {
      const motor=id==='ice';
      feature=motor?'Nervures des couvre-culasses':'Segments de piston et bielles';
      block(0,-.56,0);
      drum(titanium,0,-.45,0,.24,3.24,across);
      if(motor) round(carbon,0,-.16,0,3.07,.95,1.32,.17);
      for(const s of sides) {
        block(0,.54,s*.77);
        for(let i=-1;i<=1;i++) {
          const y=motor?.53:.78-Math.abs(i)*.32;
          pipe(titanium,.103,[i,-.44,0],[i,y,.62*s]);
          drum(alloy,i,y,.62*s,.383,.61,[s*.62,0,0]);
          if(!motor)for(let k=0;k<l+1;k++) {
            const j=k*.082-.16;
            drum(mod,i,y+.82*j,s*(.62+.58*j),.396,.042,[s*.62,0,0]);
          }
          if(motor)pipe(alloy,.101,[i,.26,s*.69],[i,.42,s*1.13],[i-.28,-.43,s*1.06]);
        }
        if(motor) {
          block(0,1.2,s*.98);
          round(red,0,.814,s*.881,3.1,.37,.91,.11,[s*.62,0,0]);
          for(let i=0;i<3+l;i++) box(mod,(i-1-l/2)*.351,1.003,s*1.02,.148,.073,.86,[s*.62,0,0]);
        }
      }
    } else if(id==='exhaust'||id==='manifolds') {
      feature='Collecteurs et colliers thermiques';
      block(-.62,0,0);
      round(carbon,-.5,0,-.69,2.76,.63,.17,.16);
      for(let i=-1;i<=1;i++) {
        block(0,i*.53,.43);
        pipe(alloy,.176,[i-.5,0,-.79],[i-.5,i*.64,.22],[.72,i*.23,.47],[1.32,0,.47]);
        for(let k=0;k<=l;k++)drum(mod,i-.5,i*k*.087,-.62+k*.118,.198,.056,[pi/2-i*.6,0,0]);
      }
      block(.77,0,.42);
      drum(titanium,1.42,0,.47,.436,id==='manifolds'?.6:1.46,across);
      drum(black,id==='manifolds'?1.73:2.16,0,.47,.365,.03,across);
    } else if(['oil','oiltank','fuel','wastegate'].includes(id)) {
      feature='Raccords, renforts et conduites';
      block(0,-.52,0);
      if(id==='fuel') round(carbon,0,0,0,2.1,1.57,1.35,.27);
      else drum(id==='wastegate'?red:titanium,0,0,0,.76,1.63,[]);
      for(let i=0;i<2+l;i++) {
        if(id==='fuel') box(mod,(i-(1+l)/2)*.245,0,0,.105,1.62,1.396);
        else ring(mod,0,-.59+i*.19,0,.76,.048,forward);
      }
      block(0,.5,0);
      drum(alloy,0,.85,0,.475,.19,[]);
      drum(carbon,0,1.06,0,.262,.25,[],8);
      for(const s of sides)pipe(s>0?red:cyan,.066,[0,1,0],[s*1.24,1,0],[s*1.28,-.53,0],[s*.5,-.59,0]);
      if(id==='oil')gear(0,0,.81,.58,.21,alloy,14);
    } else {
      const turbo=id==='turbo';
      feature=turbo?'Aubes de la turbine':'Enroulements du rotor et refroidissement';
      block(0,0,-.83);
      drum(titanium,0,0,-.46,.953,1.26);
      for(let i=0;i<5;i++)ring(carbon,0,0,-.96+i*.18,.942,.057);
      if(turbo) {
        ring(alloy,0,0,0,.97,.298);
        pipe(alloy,.236,[-.93,0,0],[-.62,.83,0],[.16,1.06,0],[1.47,1.06,0]);
        drum(red,1.47,1.06,0,.37,.149,across);
      } else pipe(id==='regen'?cyan:red,.086,[-.56,.75,-.53],[-.36,1.37,-.63],[1.3,1.41,-.74]);
      block(0,0,.09);
      ring(turbo?carbon:red,0,0,.214,.865,.086);
      drum(black,0,0,.17,.8,.047);
      radial(7+2*l,(a,b,t)=>box(mod,a*.52,b*.52,.31,.544,.089,.224,[0,.15,t+(turbo?.49:0)]));
      block(0,0,.78);
      axle(0,0,.44,.72);
    }
  } else if(['intercooler','radiators','battery','inverter','electronics','sensors','maps','push','simu'].includes(id)) {
    const cooling=id==='intercooler'||id==='radiators', screen=['simu','push','maps'].includes(id);
    feature=screen?'Commandes et canaux de télémétrie':cooling?'Densité des ailettes':'Modules et connecteurs';
    block(0,0,-.52);
    round(carbon,0,0,0,3.04,1.81,.49);
    for(const s of sides) {
      if(cooling||id==='battery') {
        pipe(s<0?cyan:red,.14,[1.36*s,.31*s,0],[1.97*s,.31*s,0],[2*s,.96*s,.3]);
        drum(alloy,2*s,.96*s,.31,.199,.17,[],10);
      }
      if(screen) {
        round(titanium,.91*s,-1.03,-.05,.14,.57,.15,.035);
        round(carbon,.91*s,-1.27,0,.46,.075,.85,.025);
      }
    }
    block(0,0,.42);
    if(cooling){
      for(const s of sides)round(id==='intercooler'?alloy:red,s*1.41,0,0,.28,1.92,.56);
      for(let i=0;i<10+4*l;i++)box(i%3?titanium:mod,-1.2+2.4*i/(9+4*l),0,.28,.05,1.62,.28);
      for(const s of sides)box(alloy,0,.84*s,.24,2.52,.11,.41);
    } else if(screen){
      round(black,0,0,.27,2.81,1.57,.05);
      for(let i=0;i<3+l;i++) {
        const h=.29+Math.sin(1+i)*.18;
        box(i===l+2?mod:cyan,-1.05+i*.29,h/2-.62,.32,.205,h,.04);
      }
      for(let i=0;i<2;i++) pipe(i?red:cyan,.027,[-1.2,.22,.33],[-.69,.55-i*.39,.33],[.4,.15+i*.3,.33],[1.17,.54-i*.5,.33]);
      if(id!=='maps') {
        block(0,-.5,.87);
        round(titanium,0,-.79,.73,id==='simu'?1.41:1.04,.55,.24);
        for(const s of sides){
          round(black,s*.64,-.78,.73,.32,.79,.34);
          drum(s>0?red:cyan,s*.32,-.79,.88,.107,.081);
        }
      }
    } else {
      round(id==='battery'?titanium:carbon,0,0,.3,2.79,1.56,.09);
      for(let i=0;i<3+l;i++) {
        const x=-1.24+(i+.5)*2.48/(3+l);
        if(id==='battery') drum(i%2?titanium:mod,x,0,.59,.131,1.34,[]);
        else {
          box(i%2?mod:titanium,x,.13,.433,.237,.86,.15);
          drum(id==='inverter'?red:cyan,x,-.55,.449,.076,.087);
          if(id==='sensors') pipe(alloy,.041,[x,.4,.46],[x,.68,.58],[x,.78,.91]);
        }
      }
      block(0,0,1.02);
      for(const s of sides) drum(id==='electronics'?alloy:mod,s*1.17,.59,.82,.127,.21,forward,6);
    }
  } else if(id==='hv'||id==='wiring') {
    feature='Faisceaux et broches des connecteurs';
    for(const s of sides) {
      block(.49*s,0,0);
      round(titanium,s*1.45,0,0,.63,1.29,.49);
      for(let i=0;i<3+l;i++) drum(alloy,1.87*s,(i-(l+2)/2)*.142,0,.046,.387,across);
    }
    block(0,.29,.26);
    for(let i=0;i<3+l;i++){
      const y=(i-(l+2)/2)*.142;
      pipe(id==='hv'?orange:[mod,cyan,red][i%3],.054,[-1.29,y,0],[-.54,y+.59,0],[.65,y-.57,0],[1.29,y,0]);
    }
  } else if(id==='radio') {
    feature='Coussinets et grille des écouteurs';
    block(0,.75,0);
    pipe(carbon,.124,[-1,0,0],[-.76,.87,0],[0,1.2,0],[.76,.87,0],[1,0,0]);
    for(const s of sides){
      block(s*.47,0,0);
      drum(black,s*.79,-.23,0,.59,.34,across);
      drum(red,s, -.23,0,.53,.27,across);
      for(let i=0;i<2+l;i++)box(mod,s*1.14,(i-(1+l)/2)*.111-.23,0,.09,.05,.57);
    }
    block(.17,-.55,.46);
    pipe(titanium,.051,[1.05,-.35,.2],[.86,-.57,.79],[.13,-.54,.99]);
    round(black,.11,-.54,.99,.42,.23,.21);
  } else throw Error('Maquette absente pour '+id);
  const center=new T.Box3().setFromObject(part).getCenter(new T.Vector3());
  part.position.sub(center);
  const root=new T.Group();
  root.add(part);
  root.userData.feature=feature;
  root.userData.expand=amount=>{
    for(const group of part.children) group.position.copy(group.userData.move).multiplyScalar(amount);
  };
  root.userData.dispose=()=>{
    const used=new Set();
    part.traverse(o=>{if(o.geometry)used.add(o.geometry);});
    for(const g of used) g.dispose();
    for(const m of materials.values()) m.dispose();
    root.removeFromParent();
  };
  return root;
}
