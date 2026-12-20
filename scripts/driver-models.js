/* Bustes de la grille. Coordonnées locales en unités de demi-largeur de tête. */
import * as T from 'three';
const suits={
  mc:['#f77710','#17191d'],fe:['#e21822','#fff1d3'],rb:['#151e40','#ff2833'],me:['#1b2431','#28e3c2'],
  am:['#006959','#d8fa24'],ha:['#fafafa','#e41f37'],au:['#11131c','#fc321a'],al:['#156eee','#ff93c4'],
  wi:['#114bb3','#38c8ed'],vc:['#e9efff','#1a4eed'],ca:['#17181c','#ededde']};
// écurie, teint, cheveux, coupe, pilosité, largeur, mâchoire, sourcils, yeux, numéro
export const drivers={
 norris:['mc',1,2,'curly','shadow',1,.84,1,1,4],
 piastri:['mc',0,2,'wave','',1.04,.87,0,1,81],
 leclerc:['fe',1,2,'quiff','short',.97,.78,2,2,16],
 hamilton:['fe',4,0,'braids','goatee',1,.83,1,0,44],
 max_verstappen:['rb',0,3,'swept','short',1.08,.96,1,2,3],
 hadjar:['rb',2,0,'crop','',.98,.83,1,0,6],
 antonelli:['me',1,1,'curly','',1.02,.83,2,1,12],
 russell:['me',0,3,'wave','',.94,.76,1,2,63],
 alonso:['am',2,1,'recede','beard',1,.88,2,0,14],
 stroll:['am',1,0,'messy','shadow',1.04,.91,2,0,18],
 gasly:['al',0,3,'quiff','beard',.95,.75,1,2,10],
 colapinto:['al',1,2,'messy','',1,.81,2,0,43],
 bearman:['ha',0,1,'wave','',1,.92,1,0,87],
 rafael_camara:['ha',2,0,'curly','',.97,.77,2,0,37],
 albon:['wi',2,1,'swept','',.96,.79,0,0,23],
 sainz:['wi',2,1,'quiff','short',1,.86,2,0,55],
 hulkenberg:['au',0,4,'crop','short',.96,.91,1,2,27],
 bortoleto:['au',1,0,'messy','',.99,.84,2,0,5],
 lawson:['vc',0,4,'messy','',.98,.87,0,2,30],
 arvid_lindblad:['vc',2,1,'curly','',.98,.8,2,0,41],
 bottas:['ca',0,5,'mullet','moustache',1.04,.94,0,2,77],
 perez:['ca',2,0,'swept','shadow',1.04,.89,2,0,11],
 ocon:['ha',1,0,'crop','shadow',.94,.79,2,0,31],
 tsunoda:['vc',2,0,'messy','',1.09,.92,1,0,22],
 ryo_hirakawa:['ha',2,0,'swept','',1,.91,1,0,61]
};
export function bust(id){
  const [team,tone,h,cut,beard,breadth,jaw,brow,eyes,num]=drivers[id];
  const [base,trim]=suits[team],skin=['#efb18d','#e7a37d','#cf8c63','#a86945','#914e32'][tone],
    hair=['#181316','#291d19','#40291e','#6a402b','#936338','#d7b27c'][h],
    root=new T.Group(),head=new T.Group();
  head.scale.x=breadth;head.position.y=.23;root.add(head);
  const geom=new T.SphereGeometry(1,14,10),materials=new Map();
  function add(parent,g,c,x=0,y=0,z=0){
    if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.79}));
    const m=new T.Mesh(g,materials.get(c));m.position.set(x,y,z);parent.add(m);return m;
  }
  function oval(c,x,y,z,w,v,d,tilt=0,parent=head){
    const m=add(parent,geom,c,x,y,z);m.scale.set(w,v,d);m.rotation.z=tilt;return m;
  }
  function stroke(c,points,width){
    return add(head,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),14,width,6),c);
  }
  function rings(parent,c,rows){
    const p=[],indices=[],n=48;
    rows.forEach(([y,w,d,z],i)=>{
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n;
        p.push(w*Math.sin(a),y,z+Math.cos(a)*d);
        if(i){const k=i*n+j,l=i*n+(j+1)%n;indices.push(k-n,l-n,k,k,l-n,l);}
      }
    });
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();
    return add(parent,g,c);
  }
  // Combinaison, passepoils, col montant et fermeture.
  rings(root,base,[[-2.2,1.9,.75,0],[-1.85,1.83,.77,0],[-1.56,1.64,.72,0],[-1.39,1.32,.68,0],[-1.15,.62,.56,0],[-1.12,0,0,0]]);
  rings(root,skin,[[-1.39,.51,.5,0],[-.53,.47,.5,0]]);
  rings(root,base,[[-1.39,.63,.63,0],[-1.08,.57,.53,0],[-1.04,.51,.5,0]]);
  rings(root,trim,[[-1.15,.59,.56,0],[-1.09,.584,.55,0]]);
  const block=(c,x,y,z,w,v,d,a=0)=>{const m=add(root,new T.BoxGeometry(w,v,d),c,x,y,z);m.rotation.z=a;};
  block('#202431',0,-1.81,.75,.062,.77,.07);
  block('#d6d9db',0,-1.52,.762,.093,.13,.06);
  for(const s of [-1,1]){
    block(trim,1.15*s,-1.43,.34,1.05,.095,.16,-s*.33);
    block(trim,1.39*s,-1.85,.495,.16,.68,.14,s*.33);
    for(let i=0;i<3;i++)block(trim,s*(.42+.111*i),-1.64,.722,.075,.15,.035,-.4);
  }
  rings(head,skin,[[-1.19,0,0,.32],[-1.14,.36,.37,.31],[-1.01,jaw*.78,.62,.18],[-.76,jaw,.77,.07],[-.35,.956,.9,.008],[-.16,1,.94,0],[.12,.98,.92,0],[.34,.99,.96,0],[.71,.96,.93,0],[1,.81,.81,0],[1.24,.49,.59,0],[1.36,0,0,0]]);
  const mix=(a,b,k)=>'#'+new T.Color(a).lerp(new T.Color(b),k).getHexString();
  const lip=mix(skin,'#7a2425',.65),shade=mix(skin,'#561c19',.43),dark=mix(hair,'#180f11',.4);
  for(const s of [-1,1]){
    oval(skin,s*.98,-.17,-.03,.168,.307,.155,-s*.21);
    oval(shade,s*1.052,-.15,.101,.063,.17,.025,-s*.19);
    const x=s*(id==='piastri'?.408:.395),y=.04+(num%4)*.009;
    const eyeH=['albon','tsunoda','ryo_hirakawa','max_verstappen'].includes(id)?.102:.138;
    const eye=(c,d,w,h,b)=>{const m=oval(c,x,y,.862+d,w,h,b,s*.048);m.rotation.y=s*.38;};
    eye(shade,-.012,.251,eyeH+.046,.091);
    eye('#fff6de',0,.228,eyeH,.096);
    oval('#21191b',x-.025*s,y,.947,.113,eyeH*.96,.032);
    oval(['#5f3723','#778659','#56839a'][eyes],x-.025*s,y-.006,.966,.095,eyeH*.83,.025);
    oval('#120f12',x-.025*s,y+.013,.987,.061,.084,.013);
    oval('#fff',x-.056,y+.053,1,.028,.028,.013);
    stroke(dark,[[s*.18,y+.017,.937],[s*.36,y+eyeH,.93],[s*.55,y+eyeH*.75,.86],[s*.626,y+.024,.795]],.015);
    const arch=.32+brow*.019;
    stroke(dark,[[s*.15,arch-.05,.966],[s*.38,arch,.913],[s*.548,arch+.012,.837],[s*.72,arch-.04,.687]],.041+.01*brow);
    oval(shade,s*.107,-.377,1.036,.058,.027,.039);
    oval(skin,s*.104,-.335,.974,.092,.063,.091);
  }
  oval(skin,0,-.116,.925,.109,.266,.107);
  oval(skin,0,-.296,1,.14,.109,.121);
  const smile=.02*(num%4);
  oval(lip,0,-.661,.87,.224,.056,.046);
  stroke('#591e1c',[[-.315,-.592+smile,.82],[-.16,-.608,.892],[0,-.603,.918],[.16,-.608,.892],[.315,-.592+smile,.82]],.023);
  if(beard){
    const colour=beard==='shadow'?mix(skin,dark,.35):beard==='short'?mix(dark,skin,.18):dark;
    for(const s of [-1,1]){
      if(!['moustache','goatee'].includes(beard))
        stroke(colour,[[s*.948,-.23,.209],[s*jaw*.95,-.677,.34],[s*.63,-.898,.616],[s*.33,-1.012,.717],[0,-1.035,.74]],beard==='beard'?.151:beard==='short'?.092:.056);
      if(beard!=='shadow'){
        const thick=beard==='moustache'?.104:beard==='goatee'?.051:.038;
        stroke(beard==='moustache'?'#946335':colour,[[0,-.476,.978],[s*.166,-.495,.94],[s*.32,-.548,.865],[s*.379,-.603,.829]],thick);
      }
    }
    if(['goatee','beard'].includes(beard))oval(colour,0,-.971,.726,.39,.244,.114);
  }
  let seed=num+1;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const tint=()=>mix(hair,'#f1cb92',.003+rand()*.026);
  oval(hair,0,.885,-.125,1.044,.588,1.065);
  for(const s of [-1,1])oval(hair,s*.899,.546,-.09,.177,.594,.64,-s*.074);
  if(cut==='curly'||cut==='messy'||cut==='crop'){
    const short=cut==='crop',radius=short?.124:cut==='messy'?.231:.179;
    for(let j=0;j<4;j++)for(let i=0;i<15;i++){
      const a=(i/14-.5)*3.63+rand()*.119,r=radius*(.75+rand()*.49),k=1-j*.091;
      oval(tint(),Math.sin(a)*k,.954-.36*Math.abs(Math.sin(a))+.146*j+rand()*.171,Math.cos(a)*k-.043,r,r*(cut==='messy'?1.43:1.04),r*.87,rand()-.5);
    }
  }else if(cut==='braids'){
    for(let j=-5;j<=5;j++){
      const x=j*.17,k=Math.sqrt(1-x*x);
      stroke(hair,[[x,.94*k,.888*k],[x,1.278*k,.613*k],[x,1.45*k,0],[x,1.18*k,-.695],[x,.15,-.93],[x*1.13,-1.28,-.43]],.098);
    }
    for(const s of [-1,1])for(let i=0;i<4;i++)stroke(tint(),[[s*.922,.52,.09],[s*1.013,.09,-.31],[s*(1.008-i*.073),-1.14-rand()*.21,-.18]],.064);
  }else{
    if(cut==='mullet')for(const s of [-1,1])oval(hair,s*.743,-.227,-.62,.327,1,.427);
    for(let j=-6;j<=6;j++){
      const x=j/6,k=Math.sqrt(1-.84*x*x),w=cut==='quiff'?.35:cut==='wave'?.26:.188;
      oval(tint(),x*.873,(cut==='recede'?1.22:1.058)*k+rand()*.117,.685*k,w,.273*k,.32,cut==='wave'?-x*.8:.47);
    }
  }
  head.rotation.y=(num%3-1)*.116;
  return root;
}
