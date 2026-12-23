// 镜湖街区构件。以立面正前方为局部 +Z，构件底部和背面保留烘焙的遮蔽色。
'use strict';
function cityCraft(scene){
  const batches=new Map(),group=new THREE.Group();
  group.name='镜湖 · 近景建筑构件';
  scene.add(group);
  const ink=col(0x233342),ivory=col(0xede4cd),metal=col(0x8095a1),gold=col(0xd9ac68);
  const palette=[0x205948,0x9f4234,0x244568,0x994868,0x985e32,0x28686c].map(col);
  function facade(x,y,z,a=0){
    const key=Math.floor(x/180)+','+Math.floor(z/180);
    if(!batches.has(key)) batches.set(key,{parts:[],p:[],uv:[]});
    const batch=batches.get(key),c=Math.cos(a),s=Math.sin(a);
    function box(w,h,d,u,v,t,color){
      const m=new THREE.Matrix4().makeRotationY(a);
      m.scale(new THREE.Vector3(w,h,d)).setPosition(x+c*u+s*t,y+v+h/2,z+c*t-s*u);
      batch.parts.push({m,color});
    }
    // 同一张图集的下部为橱窗，上部为店招，顶点预先转到世界坐标。
    function panel(u,v,t,w,h,id,sign=false){
      for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const dx=u+w*(i-.5);
        batch.p.push(x+c*dx+s*t,y+v+j*h,z+c*t-s*dx);
        batch.uv.push((id%3+.006+i*.988)/3,1-(Math.floor(id/3)+(sign?.195-j*.188:.992-j*.786))/2);
      }
    }
    function boutique(u,v,t,w,h,id){
      panel(u,v,t,w,h,id);
      box(w+.1,.13,.23,u,v-.13,t,ivory);
      box(w+.1,.14,.23,u,v+h,t,ink);
      for(const k of [-1,1]) box(.115,h,.18,u+k*w*.49,v,t+.04,gold);
      box(.09,h,.14,u+w*.17,v,t+.05,ink);
      box(w,.075,.16,u,v+h*.79,t+.04,gold);
    }
    function logo(u,v,t,w,h,id){
      box(w+.28,h+.23,.19,u,v-.115,t-.11,palette[id]);
      panel(u,v,t,w,h,id,true);
      box(w+.36,.07,.3,u,v+h+.08,t-.06,gold);
    }
    // 机房门、百叶格栅和检修盖都贴合原机房轮廓。
    function service(w,h,d){
      const f=d/2;
      box(w+.18,.18,d+.18,0,h-.19,0,metal);
      box(w*.39,h*.58,.14,w*.2,h*.22,f,ink);
      for(let i=0;i<6;i++) box(w*.37,.095,.19,w*.2,h*(.25+.09*i),f+.08,metal);
      box(1.62,2.32,.15,-w*.26,.02,f,ink);
      box(1.39,2.18,.105,-w*.26,.025,f+.08,metal);
      box(.38,.085,.14,-w*.26+.39,1,f+.16,gold);
      for(const u of [-1,1]){
        box(w*.34,.06,d*.7,w*u*.23,h-.02,0,ink);
        for(let k=-3;k<=3;k++) box(w*.31,.06,d*.052,w*u*.23,h+.04,d*k*.091,metal);
      }
    }
    function entry(w,id){
      const c=palette[id];
      box(6.1,.37,.62,0,.39,.42,ink);
      for(const k of [-1,1]){
        box(2.3,4.5,.19,k*1.26,.76,.57,col(0x315567));
        box(.09,4.5,.22,k*1.26,.76,.7,metal);
        box(.09,1.38,.23,k*.25,1.76,.78,gold);
        box(.54,5,.78,k*2.94,.4,.34,c);
        box(.22,1.76,.2,k*2.94,2.16,.79,ivory);
        box(.16,6.3,.36,k*(w/2-1.35),.4,.29,metal);
      }
      box(7.76,.18,2.4,0,5.79,1.02,ink);
      box(7.8,.12,.18,0,5.66,2.22,gold);
      box(5.2,.12,.16,0,4.01,.78,gold);
    }
    function rooftop(w,d,air){
      // 靠后檐放置成组光伏板，屋面中央和前檐为降落区。
      const n=Math.floor((w-5)/3.2),back=-d*.355;
      if(n<2 || d<16) return;
      const span=n*3.2;
      box(span,.25,2.84,0,.035,back,metal);
      for(let j=0;j<n;j++){
        const u=(j-(n-1)*.5)*3.2;
        box(3.06,.16,2.62,u,.29,back,col(0x203f61));
        box(.048,.038,2.58,u,.45,back,metal);
      }
      for(const k of [-1,1]){
        box(span,.045,.046,0,.45,back+k*.44,metal);
        box(.115,.026,d*.63,k*(w/2-1.31),.023,0,gold);
        box(w*.62,.026,.12,0,.023,d*.34+k*.48,metal);
      }
      air.box(span,.5,2.86,0,0,back,metal);
    }
    return {box,boutique,logo,service,entry,rooftop};
  }
  function finish(){
    const base=new THREE.BoxGeometry(),pos=base.attributes.position,ao=[];
    for(let i=0;i<pos.count;i++){
      const light=.82+.25*pos.getY(i)+.09*pos.getZ(i);
      ao.push(light,light,light);
    }
    base.setAttribute('color',new THREE.Float32BufferAttribute(ao,3));
    const material=new THREE.MeshLambertMaterial({vertexColors:true});
    const shops=typeof document==='undefined'?null:cityShowcases();
    const bounds=new THREE.Box3(),unit=new THREE.Box3().setFromBufferAttribute(pos);
    for(const [key,{parts,p,uv}] of batches){
      if(parts.length){
        const geo=base.clone(),box=new THREE.Box3();
        const mesh=new THREE.InstancedMesh(geo,material,parts.length);
        parts.forEach(({m,color},i)=>{
          mesh.setMatrixAt(i,m);mesh.setColorAt(i,color);
          box.union(bounds.copy(unit).applyMatrix4(m));
        });
        geo.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
        mesh.frustumCulled=mesh.receiveShadow=true;
        mesh.name='立面细部 '+key;
        group.add(mesh);
      }
      if(shops && p.length){
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
        geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
        geo.computeVertexNormals();
        const mesh=new THREE.Mesh(geo,shops);
        mesh.name='街景橱窗 '+key;
        mesh.receiveShadow=true;
        group.add(mesh);
      }
    }
    batches.clear();
    base.dispose();
  }
  return {facade,finish,group};
}

// 画布生成六套商店陈列。窗框另用实体构件，玻璃高光随视角改变。
function cityShowcases(){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=1024;
  const g=canvas.getContext('2d');
  const names=['湖畔咖啡   CAFÉ','拾光面包   BAKERY','镜湖书屋   BOOKS','花间   FLORIST','木舍   HOME','青岚茶社   TEA'];
  const colors=['#16483d','#923927','#1c3859','#883958','#784528','#186165'];
  const rng=mulberry32(8741);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function oval(x,y,w,h,c){g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=c;g.fill();}
  for(let id=0;id<6;id++){
    g.save();g.translate(id%3*512,Math.floor(id/3)*512);
    rect(0,0,512,512,colors[id]);
    g.fillStyle='#ffeac2';g.font='bold 39px "Microsoft YaHei",sans-serif';g.textAlign='center';
    g.fillText(names[id],256,64,462);
    rect(0,103,512,409,'#19222c');
    rect(28,134,456,332,'#493734');
    for(let j=0;j<3;j++){
      const y=264+j*90;
      rect(46,y-77,420,78,'#251f25');
      for(let i=0;i<10;i++){
        const x=68+42*i,h=31+rng()*29;
        const tint=['#b94e35','#e9bc73','#539794','#edefdd','#8e4c54'][(i+j+id)%5];
        if(id===2){
          for(let k=-1;k<=1;k++){
            const m=39+rng()*30;
            rect(x+k*13-5,y-m,11,m,k?tint:'#ceb486');rect(x+k*13-5,y-12,11,3,'#f2d9ab');
          }
        }else if(id===1){
          oval(x,y-12,19,12,'#d48a43');oval(x-4,y-17,11,4,'#ffda92');
        }else if(id===3){
          rect(x-12,y-24,24,24,'#bb764e');
          for(let k=-1;k<=1;k++){oval(x+k*10,y-35,7,18,'#548356');oval(x+k*10,y-49+rng()*10,8,9,tint);}
        }else{
          const m=id===4?h*.65:h;
          rect(x-13,y-m,26,m,tint);rect(x-9,y-m-5,18,5,'#d8b88e');rect(x-10,y-m*.72,20,10,'#f5debf');
        }
      }
      rect(38,y,436,9,'#b97b4c');rect(38,y+9,436,4,'#543326');
    }
    for(const x of [103,256,409]){
      rect(x-2,103,4,54,'#131722');oval(x,158,26,14,colors[id]);oval(x,166,24,6,'#ffdf98');
      const light=g.createRadialGradient(x,171,1,x,171,102);
      light.addColorStop(0,'#ffcf857a');light.addColorStop(1,'#ffca8000');rect(x-102,106,204,172,light);
    }
    rect(0,467,512,45,'#63432e');rect(0,467,512,6,'#ebb272');
    g.restore();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.encoding=THREE.sRGBEncoding;map.anisotropy=4;
  const mat=new THREE.MeshLambertMaterial({map});
  mat.customProgramCacheKey=()=>'jinghu-shop';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{shopNight:metroNight,shopSky:waterSky});
    shader.vertexShader='varying vec3 shopEye;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nshopEye=-mvPosition.xyz;');
    shader.fragmentShader='varying vec3 shopEye;uniform vec3 shopSky;uniform float shopNight;\n'+
      shader.fragmentShader.replace('#include <output_fragment>',`
        float grazing=1.-saturate(dot(normal,normalize(shopEye)));
        outgoingLight+=diffuseColor.rgb*vec3(1.,.79,.51)*(.22+shopNight*.95);
        outgoingLight+=shopSky*(.055+.29*grazing*grazing);
        #include <output_fragment>`);
  };
  return mat;
}
