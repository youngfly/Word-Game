// 全岛线性光合成。只绘制一次世界，HUD 和加速特效在合成后绘制。
'use strict';
// 仅给有建筑的 128 米区域分配纹理。每格两米，边界多留一圈供双线性过滤。
// RG 以分米保存最高表面，BA 保存附近灯光的强度与高度。
function islandRoofAtlas(places,lights){
  const tiles=new Map(),side=64,stride=side+2;
  const key=(x,z)=>x+128+(z+128)*256;
  function cell(i,j){
    const id=key(i>>6,j>>6);
    let tile=tiles.get(id);
    if(!tile){
      tile=new Uint8Array(side*side*4);
      tiles.set(id,tile);
    }
    return tile;
  }
  function roof(i,j,y){
    const tile=cell(i,j),k=((j&63)*side+(i&63))*4;
    const h=Math.min(65535,Math.round((y+128)*10));
    if(h>tile[k]*256+tile[k+1]){
      tile[k]=h>>8;
      tile[k+1]=h&255;
    }
  }
  // 用主体和飞行碰撞网格的投影插值，保留斜屋顶、退台和桥面。
  for(const p of [places.p,places.roofPoints]){
    for(let k=0;k<p.length;k+=9){
      const x=p[k],z=p[k+2],y=p[k+1];
      const ax=p[k+3]-x,az=p[k+5]-z,bx=p[k+6]-x,bz=p[k+8]-z;
      const det=ax*bz-az*bx;
      if(Math.abs(det)<.05) continue;
      const left=Math.ceil((x+Math.min(0,ax,bx)-1)/2),right=(x+Math.max(0,ax,bx)-1)/2;
      const start=Math.ceil((z+Math.min(0,az,bz)-1)/2),end=(z+Math.max(0,az,bz)-1)/2;
      for(let j=start;j<=end;j++) for(let i=left;i<=right;i++){
        const u=i*2+1-x,v=j*2+1-z;
        const a=(u*bz-v*bx)/det,b=(v*ax-u*az)/det;
        if(a>=0 && b>=0 && a+b<=1) roof(i,j,y+a*(p[k+4]-y)+b*(p[k+7]-y));
      }
    }
  }
  for(const t of places.pyramids||[]){
    const r=t.base/2;
    for(let j=Math.floor((t.z-r)/2);j<(t.z+r)/2;j++)
      for(let i=Math.floor((t.x-r)/2);i<(t.x+r)/2;i++){
        const f=1-Math.max(Math.abs(i*2+1-t.x),Math.abs(j*2+1-t.z))/r;
        if(f>0) roof(i,j,SITE.desert.h+t.height*f);
      }
  }
  for(let k=0;k<lights.length;k+=9){
    const x=lights[k],y=lights[k+1],z=lights[k+2];
    if(y>478 || y< -30) continue;
    for(let j=Math.floor(z/2)-3;j<=Math.floor(z/2)+3;j++)
      for(let i=Math.floor(x/2)-3;i<=Math.floor(x/2)+3;i++){
        const falloff=1-((i*2+1-x)**2+(j*2+1-z)**2)/36;
        if(falloff<=0) continue;
        const tile=cell(i,j),o=((j&63)*side+(i&63))*4;
        const intensity=Math.round(255*falloff*falloff);
        if(intensity>tile[o+2]){
          tile[o+2]=intensity;
          tile[o+3]=Math.round((y+32)/2);
        }
      }
  }
  const columns=Math.ceil(Math.sqrt(tiles.size)),width=columns*stride;
  const index=new Uint8Array(256*256*4),data=new Uint8Array(width*width*4);
  let n=0;
  for(const [id,tile] of tiles){
    const x=n%columns,z=Math.floor(n/columns);
    index[id*4]=x;index[id*4+1]=z;index[id*4+2]=255;
    for(let j=-1;j<=side;j++){
      const row=((z*stride+j+1)*width+x*stride+1)*4;
      if(j>=0 && j<side) data.set(tile.subarray(j*side*4,(j+1)*side*4),row);
      for(let i=-1;i<=side;i++){
        if(i===0 && j>=0 && j<side) i=side;
        const neighbor=tiles.get(id+(i>>6)+(j>>6)*256);
        if(!neighbor) continue;
        const o=((j&63)*side+(i&63))*4;
        data.set(neighbor.subarray(o,o+4),row+i*4);
      }
    }
    n++;
  }
  function texture(pixels,size,filter){
    const t=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
    t.minFilter=t.magFilter=filter;
    t.needsUpdate=true;
    return t;
  }
  return {roofPages:{value:texture(index,256,THREE.NearestFilter)},
    roofField:{value:texture(data,width,THREE.LinearFilter)},roofSize:{value:width}};
}

function installIslandLighting(places,roots,ground){
  const uniforms={...islandRoofAtlas(places,GLOW.p),
    islandWet:WIND.rain,islandNight:metroNight,islandSky:waterSky,islandSun:waterLight};
  const masonry=islandFinish('masonry');
  masonry.name='全岛建筑';
  const seen=new Set();
  // 识别各建筑原有的玻璃色号，不把蓝瓦、壁画和木窗整体变成镜面。
  const glass=[P.glass,...[0x416173,0x7797a5,0x456281,0x39647a,0x7fadc0,0x254974,0x356783,0x35718c,0x345871,
    0x30617a,0x689eb1,0x255977,0x224356,0x397a96,0x284455,0x2a4753].map(col)];
  const panes=glass.map(c=>'distance(color.rgb,vec3('+c.toArray().map(v=>v.toFixed(6)).join(',')+'))<.0001').join(' || ');
  function enhance(mat){
    if(seen.has(mat) || !(mat.isMeshStandardMaterial || mat.isMeshPhongMaterial) ||
       mat.transparent || mat.name.startsWith('镜湖窗面')) return;
    seen.add(mat);
    if(THREE.TSL){
      mat.islandAtlas={...uniforms,glass,ground:mat===ground};
      return;
    }
    const compile=mat.onBeforeCompile,cache=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>cache+(mat===ground?'-ground-contact':'-island-roofs');
    mat.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader='varying float islandPane;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        islandPane=0.;
        #if defined(USE_COLOR) && !defined(ISLAND_GROUND)
          islandPane=(${panes})?1.:0.;
        #endif`);
      if(mat===ground) shader.defines.ISLAND_GROUND=1;
      shader.fragmentShader=`
        varying float islandPane;
        uniform sampler2D roofPages,roofField;
        uniform float roofSize,islandWet,islandNight;
        uniform vec3 islandSky,islandSun;
        vec3 islandSample(vec2 p){
          vec2 tile=floor(p/128.);
          vec3 page=texture2D(roofPages,(tile+128.5)/256.).rgb;
          vec2 uv=(floor(page.xy*255.+.5)*66.+1.+mod(p,128.)*.5)/roofSize;
          vec4 entry=texture2D(roofField,uv)*page.z;
          return vec3(dot(entry.rg,vec2(256.,1.))*25.5-128.,entry.b,entry.a*510.-32.);
        }
      `+shader.fragmentShader.replace('#include <output_fragment>',`
        if(length(vViewPosition)<360.){
          vec3 toEye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
          vec3 surface=cameraPosition-toEye*length(vViewPosition);
          vec3 face=inverseTransformDirection(normal,viewMatrix);
          float amount=1.-smoothstep(190.,360.,length(vViewPosition));
          #ifdef ISLAND_GROUND
          // 建筑轮廓外的漫射遮蔽，只作用在地面，陡坡和远景淡出。
          vec2 dx=vec2(2.25,0.);
          vec4 roofs=vec4(islandSample(surface.xz+dx).x,islandSample(surface.xz-dx).x,
                          islandSample(surface.xz+dx.yx).x,islandSample(surface.xz-dx.yx).x);
          float shade=dot(smoothstep(vec4(1.),vec4(5.),roofs-surface.y),vec4(.19));
          outgoingLight*=1.-min(.4,shade)*amount*smoothstep(.54,.95,face.y);
          #else
          float fres=1.-saturate(dot(face,toEye));
          float rainFilm=islandWet*smoothstep(.3,.95,face.y);
          float sheen=max(islandPane,.44*rainFilm);
          if(sheen>.01){
            vec3 ray=reflect(-toEye,face);
            float cover=0.,lit=0.;
            for(int n=0;n<10;n++){
              float t=3.+float(n)*(2.5+.85*float(n));
              vec3 q=surface+face*1.2+ray*t;
              vec3 field=islandSample(q.xz);
              float weight=smoothstep(-.8,1.8+t*.022,field.x-q.y)*(1.-cover);
              lit+=weight*field.y*(1.-smoothstep(2.,9.,abs(q.y-field.z)));
              cover+=weight;
            }
            vec3 env=mix(vec3(.072,.113,.14)*(1.-.85*islandNight),islandSky,smoothstep(-.24,.65,ray.y));
            env+=vec3(1.,.76,.45)*pow(saturate(dot(ray,islandSun)),64.)*(1.-islandNight);
            env=mix(env,vec3(.072,.103,.148)*(1.-.86*islandNight),cover*.88);
            env+=vec3(.57,.32,.12)*lit*islandNight;
            outgoingLight=mix(outgoingLight,env,amount*sheen*(.31+.55*fres*fres));
          }
          #endif
          if(islandNight>.01){
            vec3 lightField=islandSample(surface.xz);
            float glow=lightField.y*(1.-smoothstep(1.,7.,abs(lightField.z-surface.y)));
            outgoingLight+=vec3(.17,.083,.025)*glow*amount*islandNight*(.22+diffuseColor.rgb);
          }
        }
        #include <output_fragment>
        #ifdef ISLAND_GROUND
          // 254/255 标记沙地和雪地，避开积水路面使用的 alpha 区间。
          if((vSand>.18 && vRock.y>5.) || vCover.z>.5) gl_FragColor.a=254./255.;
        #endif`);
    };
  }
  enhance(ground);
  for(const root of roots) root.traverse(mesh=>{
    if(!mesh.isMesh || mesh.name==='镜湖新城 · 幕墙') return;
    if(mesh.material===MAT) mesh.material=masonry;
    if(Array.isArray(mesh.material)) mesh.material.forEach(enhance);
    else enhance(mesh.material);
  });
}

function createIslandFilm(renderer,camera){
  // 所有设备走同一合成流程，仅根据显卡支持选择颜色缓冲格式。
  const webgl2=renderer.capabilities?.isWebGL2;
  const type=webgl2 && renderer.extensions.has('EXT_color_buffer_float')
    ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const size=new THREE.Vector2(),pixel={value:new THREE.Vector2()};
  const frame=new THREE.WebGLRenderTarget(1,1,{type,
    depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType),
    samples:webgl2?Math.min(4,renderer.capabilities.maxSamples):0});
  const small=()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type});
  const bright=small(),halo=small();
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);
  quad.frustumCulled=false;
  const lens=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const clip={value:new THREE.Vector2()},focal={value:1};
  const pass=(uniforms,fragmentShader)=>new THREE.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:'varying vec2 p;\n'+fragmentShader
  });
  function diffuse(source,first){
    return pass({source:{value:source.texture},pixel},`
      uniform sampler2D source;
      uniform vec2 pixel;
      vec3 sampleLight(vec2 uv){
        vec3 c=texture2D(source,uv).rgb;
        ${first?`float peak=max(c.r,max(c.g,c.b));
        c*=smoothstep(.48,1.08,peak)*min(1.,2./max(.01,peak));`:''}
        return c;
      }
      void main(){
        vec2 r=pixel*${first?'1.':'5.'};
        vec3 c=sampleLight(p)*4.;
        c+=sampleLight(p+r)+sampleLight(p-r)+sampleLight(p+vec2(r.x,-r.y))+sampleLight(p+vec2(-r.x,r.y));
        c+=2.*(sampleLight(p+vec2(r.x,0.))+sampleLight(p-vec2(r.x,0.))+
               sampleLight(p+vec2(0.,r.y))+sampleLight(p-vec2(0.,r.y)));
        gl_FragColor=vec4(c/16.,1.);
      }`);
  }
  const isolate=diffuse(frame,true),spread=diffuse(bright,false);
  const viewUp={value:new THREE.Vector3()},projection={value:new THREE.Vector2()};
  const cameraToWorld={value:new THREE.Matrix3()};
  const grade=pass({film:{value:frame.texture},depths:{value:frame.depthTexture},
    viewUp,projection,cameraToWorld,eye:{value:camera.position},waterLevelRoad:roadWater,
    rain:WIND.rain,seconds:WIND.time,roadNoise:SAND.noise,
    halo:{value:halo.texture},bright:{value:bright.texture},pixel,clip,focal,night:metroNight},`
    uniform sampler2D film,depths,halo,bright;
    uniform sampler2D roadNoise;
    uniform vec3 viewUp,eye;
    uniform mat3 cameraToWorld;
    uniform vec2 projection;
    uniform vec2 pixel,clip;
    uniform float waterLevelRoad,rain,seconds;
    float sceneDepth(vec2 uv){
      float depth=texture2D(depths,uv).x;
      return clip.x*clip.y/(clip.y-depth*(clip.y-clip.x));
    }
    // 在已有颜色和深度缓冲中查找反射射线与街景的交点，离屏时渐变回路面材质的环境色。
    vec3 roadMirror(vec3 base,float z,float cover){
      vec3 origin=vec3((p*2.-1.)/projection,-1.)*z;
      vec3 incident=normalize(origin);
      float grazing=clamp(1.+dot(incident,viewUp),0.,1.);
      vec3 ray=reflect(incident,viewUp);
      vec2 pos=(eye+cameraToWorld*origin).xz;
      vec2 slope=texture2D(roadNoise,pos*.146).gb-.5;
      vec2 cell=pos*1.35;
      vec3 seed=texture2D(roadNoise,(floor(cell)+.5)/256.).rgb;
      float age=fract(seconds*1.47+seed.r);
      vec2 offset=fract(cell)-.25-.5*seed.gb;
      float r=length(offset);
      float ring=sin(79.*(r-age*.26))*exp(-45.*abs(r-age*.26))*(1.-age);
      slope+=rain*ring*offset/max(.01,r)*(1.-smoothstep(9.,32.,z));
      ray.xy+=slope*(.018+.025*rain);
      float span=ray.z>0.?min(125.,(z-clip.x)/ray.z):125.;
      vec3 endPoint=origin+span*ray;
      vec2 delta=.5+.5*projection*endPoint.xy/(-endPoint.z)-p;
      float previous=0.;
      for(int i=1;i<=20;i++){
        float u=float(i)/20.;
        float t=u*(.35+.65*u);
        vec2 uv=p+delta*t;
        if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))) break;
        float rayZ=1./mix(1./z,-1./endPoint.z,t);
        float surface=sceneDepth(uv);
        if(rayZ>surface+.05){
          float lo=previous,hi=t;
          for(int j=0;j<4;j++){
            float mid=.5*(lo+hi);
            if(1./mix(1./z,-1./endPoint.z,mid)>sceneDepth(p+delta*mid)) hi=mid;
            else lo=mid;
          }
          uv=p+delta*hi;
          float gap=1./mix(1./z,-1./endPoint.z,hi)-sceneDepth(uv);
          vec2 border=min(uv,1.-uv);
          float fade=smoothstep(0.,.055,min(border.x,border.y))
            *(1.-smoothstep(.4,2.4+.04*z,gap))*smoothstep(.002,.025,hi);
          vec3 reflected=texture2D(film,uv).rgb;
          return mix(base,reflected,cover*fade*(.35+.46*grazing*grazing));
        }
        previous=t;
      }
      return base;
    }
    uniform float focal,night;
    // 透视深度在同一平面上呈线性变化。对向取样消除斜坡自身的深度梯度。
    float pairAO(vec2 offset,float center,float scale,float radius){
      vec2 dz=(center-vec2(texture2D(depths,p-offset).x,texture2D(depths,p+offset).x))*scale;
      float delta=max(dz.x,dz.y);
      return smoothstep(.09,.82,(dz.x+dz.y)/radius)*
        (1.-smoothstep(1.1,3.6,delta))*smoothstep(.05,.38,delta/radius);
    }
    float contacts(float d,float z){
      float scale=z*z*(clip.y-clip.x)/(clip.y*clip.x);
      float radius=clamp(.68*focal/z,2.,14.);
      float sum=0.;
      for(int i=0;i<4;i++){
        float a=.78539816*float(i);
        vec2 dir=vec2(cos(a),sin(a));
        vec2 inner=vec2(dir.x*.924-dir.y*.383,dir.x*.383+dir.y*.924);
        sum+=pairAO(pixel*floor(dir*radius+.5),d,scale,z*radius/focal);
        sum+=pairAO(pixel*floor(inner*max(1.5,radius*.4)+.5),d,scale,z*max(1.5,radius*.4)/focal);
      }
      return min(.58,sum*.105)*(1.-smoothstep(115.,340.,z));
    }
    void main(){
      vec4 surfaceColor=texture2D(film,p);
      vec3 src=surfaceColor.rgb;
      float d=texture2D(depths,p).x;
      float z=clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
      // 不透明路面的 alpha 保存积水覆盖率，晴天和普通像素跳过反射采样。
      if(waterLevelRoad>.04 && z<155. && surfaceColor.a<.99 && surfaceColor.a>.15)
        src=roadMirror(src,z,min(1.,(1.-surfaceColor.a)*1.25));
      // 沙丘与积雪已有单独的遮蔽，深度差会把连续坡面的网格折角误画成黑线。
      bool groundShaded=surfaceColor.a>.993 && surfaceColor.a<.998;
      float ao=z<340. && !groundShaded?contacts(d,z):0.;
      vec3 c=src*(1.-ao*vec3(.88,.81,.69));
      vec3 bloom=texture2D(bright,p).rgb*.055+texture2D(halo,p).rgb*.16;
      c+=bloom*(.68+.75*night);
      float y=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(y),c,1.07);
      c*=mix(vec3(.91,.985,1.085),vec3(1.064,1.017,.958),smoothstep(.055,.56,y));
      c*=1.+.10*smoothstep(.035,.31,y);
      // 高光软肩，保留夜间灯具色相。
      float peak=max(c.r,max(c.g,c.b));
      float hot=max(0.,peak-.73);
      c*=(.73+hot/(1.+hot*3.7))/max(.73,peak);
      vec2 v=p*2.-1.;
      c*=1.-.115*smoothstep(.35,1.94,dot(v,v));
      gl_FragColor=vec4(max(vec3(0.),c),1.);
      #include <encodings_fragment>
    }`);
  function draw(material,target){
    quad.material=material;
    renderer.setRenderTarget(target);
    renderer.render(quad,lens);
  }
  return {
    begin(view=camera,warmup=false){
      renderer.getDrawingBufferSize(size);
      if(frame.width!==size.x || frame.height!==size.y){
        frame.setSize(size.x,size.y);
        bright.setSize(Math.ceil(size.x/3),Math.ceil(size.y/3));
        halo.setSize(Math.ceil(size.x/8),Math.ceil(size.y/8));
      }
      pixel.value.set(1/size.x,1/size.y);
      clip.value.set(view.near,view.far);
      view.updateMatrixWorld();
      cameraToWorld.value.setFromMatrix4(view.matrixWorld);
      viewUp.value.set(0,1,0).transformDirection(view.matrixWorldInverse);
      projection.value.set(view.projectionMatrix.elements[0],view.projectionMatrix.elements[5]);
      focal.value=size.y*view.projectionMatrix.elements[5]*.5;
      frame.scissorTest=warmup;
      if(warmup) frame.scissor.set(0,0,8,8);
      renderer.setRenderTarget(frame);
    },
    finish(){
      draw(isolate,bright);
      draw(spread,halo);
      draw(grade,null);
    }
  };
}
