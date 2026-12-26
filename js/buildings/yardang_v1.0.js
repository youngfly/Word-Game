/* 云端漫游 · 雅丹魔鬼城 */
'use strict';

function buildYardangs(b,scene) {
  const layout=mulberry32(78031), rng=mulberry32(54210), scatter=mulberry32(12565);
  const g=new GeoBuilder(), rubble=new GeoBuilder(),solid=b.collision.at(0,0,0);
  const strata=[0xc89664,0xb5794c,0xa26540,0xbc8355,0xd09762,0xad704d,
    0xc78a5e,0xb3774a,0x995d3c,0xcd9563,0xe1af78,0xc88e5a,0xe8be89].map(col);
  // 高度、相对宽度。软岩内凹，硬层和台肩向外挑出。
  const strataRadii=[[0,1.21],[.09,1.01],[.18,.86],[.247,.83],[.269,.89],
    [.32,.85],[.48,.8],[.65,.75],[.73,.66],[.81,.65],[.844,.77],[.96,.74],[1,.65]];
  function ridge(u,v,width,length,height,kind) {
    const [x,z]=yardangPoint(u,v),base=getHeight(x,z);
    const tower=kind==='tower'||kind==='mushroom',fin=kind==='fin';
    const yaw=YARDANG.ang+(rng()-.5)*(tower?.47:.22),c=Math.cos(yaw),s=Math.sin(yaw);
    const n=tower?28:fin?32:48, phase=rng()*6.28, lean=(rng()-.5)*.31;
    const tint=.81+rng()*.28, drop=tower?.08:fin?.67:.36+rng()*.29;
    const shape=t=>Math.sign(t)*Math.pow(Math.abs(t),tower?.78:.69);
    const profile=Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n, along=shape(Math.cos(a));
      const groove=Math.pow(Math.max(0,Math.cos(a*(tower?7:13)+phase)),3);
      const edge=1+.087*Math.sin(5*a+phase)+.045*Math.sin(11*a)-.12*groove+.055*(rng()-.5);
      const across=shape(Math.sin(a))*edge*(tower?1:1-.44*along);
      const weather=.042*Math.sin(4*a+phase)+.026*Math.sin(7*a)+.022*rng();
      return {across,along,weather,groove};
    });
    let prev;
    for(let k=0;k<strataRadii.length;k++) {
      const [h,r]=strataRadii[k];
      let radius=r;
      if(kind==='mushroom') radius*=1-.44*smoothstep(.08,.41,h)*(1-smoothstep(.78,.85,h));
      if(fin) radius*=1-.53*h;
      if(kind==='mesa') radius=lerp(r,.88,.49);
      const ring=profile.map(({across,along,weather,groove})=>{
        const incised=radius+weather*h-.13*groove*Math.sin(Math.PI*h);
        const dx=width*(across*incised+lean*h+.037*Math.sin(along*6+phase));
        const dz=length*(along*(.36+.64*incised)-(tower?.04:.29)*h);
        const px=x+c*dx+s*dz,pz=z-s*dx+c*dz,floor=getHeight(px,pz);
        const rise=height*h*(1-drop*(along+1)*.5+weather);
        const py=k===0?floor-2:Math.max(floor+.1,lerp(floor,base,smoothstep(0,.54,h))+rise);
        return [px,py,pz];
      });
      if(prev) for(let i=0;i<n;i++) {
        const j=(i+1)%n;
        const light=tint*(.96+.08*rng()-.17*profile[i].groove);
        panel(g,prev[i],prev[j],ring[j],ring[i],strata[k].clone().multiplyScalar(light));
      }
      // 行人与车辆按崖脚轮廓阻挡，挑檐保留在飞行碰撞中。
      if(k===1) for(let i=0;i<n;i++) {
        const bottom=solid.p.length/9;
        solid.tri([x,base+height,z],ring[i],ring[(i+1)%n],P.stoneD);
        solid.bottom[bottom]=base-32;
      }
      prev=ring;
    }
    const center=[x+width*lean*c-s*length*(tower?.04:.29),base+height*(1.018-drop*.5),
      z-width*lean*s-c*length*(tower?.04:.29)];
    for(let i=0;i<n;i++) g.tri(center,prev[i],prev[(i+1)%n],strata[12].clone().multiplyScalar(tint));
    // 顺坡崩落的薄片和碎石堆。沿谷底留出无障碍的沙道。
    for(let j=0;j<5;j++){
      const side=scatter()<.5?-1:1,along=scatter()*1.7-.85;
      const a=u+side*width*(1.14-(tower?0:.39*along)),p=v+along*length;
      for(let k=0;k<7;k++){
        const q=a+(scatter()-.5)*8,l=p+(scatter()-.5)*11;
        if(Math.abs(q)<13) continue;
        const [rx,rz]=yardangPoint(q,l),r=(.15+scatter()**2*1.25)*(k===0?1.45:.78);
        rubble.ball(r,rx,getHeight(rx,rz)-r*.13,rz,strata[1+Math.floor(scatter()*9)],1.09,.36+.36*scatter(),1.35,0);
      }
    }
  }

  // 天然石窗：用同一批断面封合内壁、拱背和两侧岩面，拱下保留横穿支谷的净空。
  function rockWindow(u,v) {
    const [x,z]=yardangPoint(u,v),base=getHeight(x,z);
    const point=(a,h,d)=>{
      const [px,pz]=yardangPoint(u+a,v+d);
      return [px,base+h,pz];
    };
    const bands=[[0,0],[0,.55],[0,1],[.24,1.07],[.37,.92],[.71,.96],[.84,1.13],[1,.91],[1,0],
      [1,-1],[.84,-1.12],[.71,-.97],[.37,-.9],[.24,-1.04],[0,-1]];
    let prev;
    for(let i=0;i<=42;i++){
      const a=Math.PI*i/42,t=Math.sin(a),q=Math.cos(a);
      const inner=18.5*q+2.1*t+1.25*Math.sin(5*a);
      const outer=38*q+2*Math.sin(7*a);
      const soffit=-14+42*Math.pow(t,.76)+1.12*Math.sin(11*a);
      const crown=-14+57*Math.pow(t,.57)+2.1*Math.sin(7*a)+.64*Math.cos(16*a);
      const ring=bands.map(([h,d])=>{
        const f=Math.max(0,h);
        return point(lerp(inner,outer,f),lerp(soffit,crown,f),
          d*(7.6+4.6*q*q+.84*Math.cos(9*a))+2.1*Math.sin(3*a)+.64*(rng()-.5));
      });
      if(prev) for(let k=0;k<ring.length;k++) {
        const j=(k+1)%ring.length,top=bands[k][0];
        const tone=top<=0?2:top>=.83?11:top<.3?5:7;
        panel(g,prev[k],ring[k],ring[j],prev[j],strata[tone].clone().multiplyScalar(.9+.13*rng()));
      }
      prev=ring;
    }
    for(const sign of [-1,1]) {
      ridge(u+sign*28,v,12,17,sign>0?35:39,'tower');
      ridge(u+sign*34,v+12,7,11,17,'fin');
    }
  }

  rockWindow(62,-45);
  for(const sign of [-1,1]) for(let row=0;row<3;row++) {
    let v=-426+layout()*63;
    while(v<377) {
      const choice=layout(),kind=choice<.19?'mushroom':choice<.35?'tower':choice<.56?'fin':'mesa';
      const tower=kind==='tower'||kind==='mushroom';
      const len=tower?12+13*layout():34+46*layout();
      if(sign>0 && !row && v<5 && v+2*len> -102) {v=14;continue;}
      const bend=10*Math.sin(.018*v+row);
      const u=sign*(60+row*74+bend+17*(layout()-.5));
      const w=tower?10+7*layout():kind==='fin'?9+6*layout():17+7*layout();
      const h=21+layout()*43+(row===1?10:0);
      ridge(u,v+len,w,len,h,kind);
      if(!tower) {
        const count=1+Math.floor(layout()*3);
        for(let j=0;j<count;j++) {
          const scale=.32+.27*layout();
          ridge(u+sign*w*(.84+.15*layout()),v+len*(.41+j*.52),
            w*scale,len*(.2+layout()*.16),h*(.44+layout()*.62),'tower');
        }
        // 残垄顺着长尾渐次没入沙地。
        ridge(u-sign*w*.4,v+2*len,w*.53,15+layout()*13,h*.22,'fin');
      }
      v+=2*len+17+layout()*37;
    }
  }
  // 支谷口的砾石滩沿主风向拉长，避免在主路上摆放大块障碍。
  for(let j=0;j<84;j++) {
    const u=(scatter()<.5?-1:1)*(13+scatter()*29),v=scatter()*772-386;
    for(let k=0;k<13;k++) {
      const [x,z]=yardangPoint(u+scatter()*4-2,v+scatter()*14-7);
      const r=.075+scatter()**3*.49;
      rubble.ball(r,x,getHeight(x,z)-r*.085,z,strata[2+k%8],1,.52,1.52,0);
    }
  }
  const mat=new THREE.MeshStandardMaterial({roughness:.86,vertexColors:true,side:THREE.DoubleSide});
  if(THREE.TSL) mat.userData.yardang=true;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.strata=SAND.noise;
    shader.vertexShader='varying vec3 cliff;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncliff=position;');
    shader.fragmentShader='uniform sampler2D strata; varying vec3 cliff;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec3 face=abs(normalize(cross(dFdx(cliff),dFdy(cliff))));
      float cap=smoothstep(.58,.94,face.y);
      float weather=texture2D(strata,cliff.xz*.013).g;
      float bed=cliff.y+.85*sin(cliff.z*.055)+.48*sin(cliff.x*.14)+weather*.47;
      vec2 rockUV=mix(vec2(cliff.x+.67*cliff.z,bed),cliff.xz,cap);
      float grain=texture2D(strata,rockUV*vec2(.023,.19)).g-.5;
      float nearRock=1.-smoothstep(.09,.94,length(fwidth(rockUV)));
      float bands=sin(bed*2.56+grain*1.8);
      float crack=texture2D(strata,rockUV*vec2(.066,.009)+weather*.028).g;
      float seam=1.-smoothstep(.012,.067,abs(crack-.43));
      float pock=texture2D(strata,rockUV*.38).r-.5;
      float flake=1.-smoothstep(.0,.16,abs(sin(bed*6.2+grain*2.1)));
      float patina=texture2D(strata,cliff.xz*.049).b;
      float wall=.34*grain+.086*bands-.19*seam-.16*flake*nearRock;
      diffuseColor.rgb*=.78+.39*weather+mix(wall,.44*(patina-.5),cap)+nearRock*.28*pock;
      `);
  };
  const mesh=g.mesh(mat);
  mesh.name=YARDANG.name;
  scene.add(mesh);
  const talus=rubble.mesh(mat,false);
  talus.name='雅丹 · 崖脚碎石';
  scene.add(talus);
  for(const value of g.p) b.flight.p.push(value);
}
