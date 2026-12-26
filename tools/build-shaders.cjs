// Extract the original shader blocks at build time. No compiler or WASM is shipped to players.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const nagaDir=path.join(root,'tests/webgpu-build/node_modules/web-naga');
if(require(path.join(nagaDir,'package.json')).version!=='1.0.1')throw Error('Expected web-naga@1.0.1');
const naga=require(path.join(nagaDir,'web_naga.js'));
naga.initSync({module:fs.readFileSync(path.join(nagaDir,'web_naga_bg.wasm'))});
const read=name=>fs.readFileSync(path.join(root,'js',name+'_v1.0.js'),'utf8').replace(/\r/g,'');
function block(src,start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i+start.length);
  if(i<0||j<0) throw Error('Missing shader markers '+start+' ... '+end);
  return src.slice(i+start.length,j);
}
const literal=(src,key)=>block(src,'const '+key+'=`','`;');
const scene=read('core/scene'),metro=read('buildings/metro'),film=read('core/islandFilm');
const compiled={};
function compile(name,inputs,maps,body,helpers='',type='vec4'){
  // GLSL helper functions also need access to the shader uniforms. Pass them explicitly,
  // and thread the texture/sampler pairs through the generated WGSL signatures.
  const parameters=inputs.split(',').map(v=>v.trim().split(/\s+/).at(-1)).join(',');
  let code=helpers+'\n'+type+' '+name+'('+inputs+'){'+body.replace(/\bsaturate\(/g,'sat(')+'\n}';
  const functions=[...helpers.matchAll(/\b(?:float|vec[234]|mat[234])\s+(\w+)\s*\(/g)].map(m=>m[1]);
  for(const fn of functions){
    code=code.replace(new RegExp('\\b'+fn+'\\(','g'),(m,i)=>fn+'('+
      (/(?:float|vec[234]|mat[234])\s+$/.test(code.slice(0,i))?inputs:parameters)+',');
  }
  let prefix='#version 450\n';
  const textures=maps.trim().split(' ').filter(Boolean);
  for(const [i,t] of textures.entries()){
    prefix+='layout(binding='+2*i+') uniform texture2D tex_'+t+';\nlayout(binding='+(2*i+1)+') uniform sampler samp_'+t+';\n';
    code=code.replace(new RegExp('texture2D\\(\\s*'+t+'\\s*,','g'),'texture(sampler2D(tex_'+t+',samp_'+t+'),');
  }
  const src=prefix+code.replace(/\b1\.e-/g,'1.0e-').replace(/\bsaturate\(/g,'sat(')+'\nvoid main(){}';
  let wgsl;
  try{
    const front=naga.GlslFrontend.new();
    const module=front.parse(src,naga.ShaderStage.Fragment);
    wgsl=module.to_wgsl();
    module.free();front.free();
  }catch(e){
    fs.writeFileSync(path.join(root,'tests/debug-shader.glsl'),src);
    console.error(name,String(e).slice(0,1000));process.exit(1);
  }
  const args=textures.map(t=>'tex_'+t+',samp_'+t).join(',');
  const decl=textures.map(t=>'tex_'+t+': texture_2d<f32>, samp_'+t+': sampler').join(',');
  wgsl=wgsl.slice(wgsl.indexOf('fn '),wgsl.indexOf('fn main_1(')).trim();
  for(const fn of [...functions,name]){
    wgsl=wgsl.replace(new RegExp('\\b'+fn+'\\(','g'),(m,i)=>{
      const declaration=wgsl.slice(i-3,i)==='fn ';
      return (fn===name?fn:name+'_'+fn)+'('+(args?(declaration?decl:args)+',':'');
    });
  }
  const split=wgsl.indexOf('fn '+name+'(');
  if(split<0) throw Error('Missing entry '+name);
  compiled[name]=(wgsl.slice(split)+'\n'+wgsl.slice(0,split)).trim().replace(/ +/g,' ');
}


// Keep WebGL's lower-left UV convention inside the original grade and reflection pass.
const grade=block(film,'float sceneDepth(vec2 uv){','#include <encodings_fragment>');
const helper='float sceneDepth(vec2 uv){'+grade.split('void main(){')[0].replace(/uniform float focal,night;/,'');
const post=grade.split('void main(){')[1].replace('gl_FragColor=','return ');
const orient=s=>s.replace(/texture2D\((film|bright|halo|depths),([^()]+)\)/g,'texture2D($1,vec2(0.,1.)+vec2(1.,-1.)*($2))');
compile('islandGrade','vec2 p, vec2 pixel, vec2 clip, float focal, float night, vec3 viewUp, vec2 projection, mat3 cameraToWorld, vec3 eye, float waterLevelRoad, float rain, float seconds',
  'film bright halo roadNoise depths',orient(post),orient(helper));
// WebGPU uses an unfiltered depth texture. Use the same nearest-pixel lookup as WebGL.
compiled.islandGrade=compiled.islandGrade
  .replaceAll('tex_depths: texture_2d<f32>, samp_depths: sampler','tex_depths: texture_depth_multisampled_2d')
  .replaceAll('tex_depths,samp_depths','tex_depths')
  .replace(/textureSample\(tex_depths, samp_depths, ([^;]+)\);/g,
    'vec4f(textureLoad(tex_depths, clamp(vec2i(($1)*vec2f(textureDimensions(tex_depths))),vec2i(0),vec2i(textureDimensions(tex_depths))-1),0));');


const reflection=literal(metro,'metroReflection').replace(/uniform [^;]+;/g,'');
const panes=literal(metro,'studioWash').replace('inverseTransformDirection(normalize(cityEye),viewMatrix)','normalize(cityEye)');
const facade=block(metro.slice(metro.indexOf('function metroFacade()')),'if(abs(facadeNormal.y)<.5) {','${studioWash}')
 .replace('const bool fittedPane=false;','bool fittedPane=false;');
compile('towerWindows','vec3 facadePos, vec3 facadeNormal, vec3 cityEye, float wallKey, vec3 cameraPosition, vec3 cityOrigin, vec3 studioSun, vec3 studioSky, float cityNight, vec3 diffuseColor, vec3 outgoingLight',
  'cityHeights','if(abs(facadeNormal.y)<.5){'+facade+panes+'}return outgoingLight;',reflection,'vec3');
const fitted=block(metro,'vec2 axis=abs(facadeNormal.xz);\n          vec2 uv=(paneData.xy','${studioWash}')
 .replace(/vec2\(0\.,\$\{base.*?\);/,'vec2(0.,dimensions.z))/dimensions.xy;');
compile('fittedWindows','vec4 paneData, vec4 dimensions, vec3 facadeNormal, vec3 cityEye, vec3 cameraPosition, vec3 cityOrigin, vec3 studioSun, vec3 studioSky, float cityNight, vec3 outgoingLight',
 'cityHeights','if(paneData.w>.5){bool fittedPane=dimensions.w>.5;vec2 axis=abs(facadeNormal.xz);vec2 uv=(paneData.xy'+fitted+panes+'}return outgoingLight;',reflection,'vec3');
const road=metro.slice(metro.indexOf('function metroPavement'));
const stripe='float stripeCoverage'+block(road,'float stripeCoverage','`+shader.fragmentShader');
const markings=block(road,'`\n      #include <color_fragment>','`)');
const water=literal(scene,'puddleShader').replace(/uniform [^;]+;/g,'');
const reflectionPass=block(road,".replace('#include <output_fragment>',`",'#include <output_fragment>')
  .replace('inverseTransformDirection(normalize(roadView),viewMatrix)','normalize(roadView)');
compile('roadSurface','vec3 street, vec3 roadView, float curbSide','',
  'vec3 diffuseColor;'+markings+'return diffuseColor;',stripe,'vec3');
compile('roadLighting','vec3 street, vec3 roadView, float curbSide, float streetNight, float streetRain, float waterLevelRoad, vec3 cityOrigin, vec3 streetSky, vec3 diffuseColor, vec3 outgoingLight','streetBake roadNoise cityHeights',
  'vec2 p=street.xz;vec2 lane=abs(mod(p+36.,72.)-36.);float curb=min(lane.x,lane.y);float dist=length(roadView);'+reflectionPass+'return vec4(outgoingLight,1.-.8*pool);',reflection+water);


// World-space terrain. Keep normals and lighting separate so Three can apply its shadow maps.
const snow=read('core/snowSurface'),sand=read('core/sand');
const ground=scene.slice(scene.indexOf('mesh.material.onBeforeCompile = shader =>'));
const noiseBlock=block(sand,'`#include <color_fragment>','`);')
 .replace(/vec2\(\$\{YARDANG.x[^;]+;/,'yardang.xy;').replace(/\$\{YARDANG.ang.toFixed\(5\)\}/,'yardang.z');
const groundColor=block(ground,'`#include <color_fragment>','`)')
 .replace('$'+'{snowSurfaceGLSL}',literal(snow,'snowSurfaceGLSL'));
const normals=block(ground,'`#include <normal_fragment_maps>','`)');
compile('groundSurface','vec3 diffuseColor, vec4 vRock, vec3 vCover, float vSand, vec3 vViewPosition, vec3 normal, vec3 cameraPosition, mat4 viewMatrix, vec2 sandMotion, vec2 sandDrift, float sandLift, vec3 soleArea, vec3 snowPrintArea, float groundRain, vec3 yardang',
 'sandMap soleMap grassMap powderMap snowPrintMap',
 'float roughnessFactor;'+noiseBlock+groundColor+normals+
 'return mat4(vec4(diffuseColor,roughnessFactor),vec4(normal,meadowCover),vec4(powder,crystal,compaction,snowPocket),vec4(0.));','','mat4');
const terrainLight=block(ground,'#if NUM_DIR_LIGHTS > 0','#endif`')
 .replace('$'+'{snowLightGLSL}',literal(snow,'snowLightGLSL'))
 .replaceAll('directionalLights[0].direction','sunView').replaceAll('directionalLights[0].color.r','sunRed')
 .replaceAll('reflectedLight.','').replace(/inverseTransformDirection\(\w+,viewMatrix\)/g,'sunWorld');
compile('groundLight','vec3 directDiffuse, vec3 directSpecular, vec3 indirectDiffuse, mat4 surfaceData, vec3 geometryNormal, vec3 vViewPosition, vec4 vRock, float vSand, vec3 sunView, vec3 sunWorld, float sunRed, float groundRain, vec3 duneArea, vec3 snowPrintArea',
 'snowPrintMap duneMap', 'vec3 normal=surfaceData[1].xyz;float meadowCover=surfaceData[1].w,powder=surfaceData[2].x,crystal=surfaceData[2].y,compaction=surfaceData[2].z,snowPocket=surfaceData[2].w;'+terrainLight+'return mat3(directDiffuse,directSpecular,indirectDiffuse);','','mat3');
compile('basalt','vec3 vRock, vec2 vent, float magmaTime, float magmaHeat','sandMap',
 'vec3 outgoingLight=vec3(0.);'+block(scene.slice(scene.indexOf('function volcanicMaterial')),".replace('#include <output_fragment>',`",'#include <output_fragment>')+'return outgoingLight;','','vec3');


// The sea, rivers and lakes share the same foam, ripples, caustics and Fresnel model.
const light=block(scene.slice(scene.indexOf('function surfaceLight')),".replace('#include <output_fragment>',`",'#include <output_fragment>')
 .replace('-viewMatrix[3].xyz*mat3(viewMatrix)','cameraPosition')
 .replace(/\$\{river\?.*?\}/,'waveCoords')
 .replace('$'+'{strength}','strength')
 .replace(/\$\{localDepth\?.*?`([\s\S]*?)`\}/,'$1\nif(vDepth>=0.) waterDepth=vDepth;');
compile('waterLightPass','vec3 vWater, vec3 cameraPosition, vec2 waveCoords, float strength, float vDepth, float uTime, float uBedScale, float uWet, vec3 uLight, vec3 uSky, vec3 uZenith, vec3 uWaterHorizon, vec3 outgoingLight',
 'uWaveDetail uBed',light+'return outgoingLight;','','vec3');
const waterColor=s=>block(scene.slice(scene.indexOf(s)),'`#include <color_fragment>','`);');
compile('lakeTint','vec4 diffuseColor, vec3 vViewPosition, vec2 vWPos, float uTime, vec3 uWhirl','',
 waterColor('function buildLakes(')+'return diffuseColor;');
const sea=waterColor('function buildWater(').replace(/if \(texture2D\(uRiver.*?discard;/,'')
 .replace(/\$\{HALF-400\}\.0/,'halfSize-400.').replace(/\$\{HALF\+480\}\.0/,'halfSize+480.').replace(/vec2\(\$\{SEA_KARST.*?\)/,'bayCenter');
compile('seaTint','vec4 diffuseColor, vec3 vViewPosition, vec2 vWPos, float uTime, float vWave, vec2 bayCenter, float halfSize','',sea+'return diffuseColor;');
const rivers=scene.slice(scene.indexOf('function riverMaterial('));
const river=block(rivers,'$'+'{coords}','`);');
const flow='float flowHash'+block(rivers,'float flowHash',"`+'uniform float uTime;");
compile('riverTint','vec4 diffuseColor, vec2 riverCoord, vec3 vWater','',river+'\nreturn diffuseColor;',flow);
const moat=block(rivers,'coords=`','`;').replace('$'+'{MOAT_SPEED}','moatSpeed');
compile('moatWaves','vec3 vWater, vec2 moatOrigin, vec3 moatPath, float moatSpeed, float uTime','',moat+'return riverCoord;','','vec2');
const sheet='float u=vFlow.x'+block(scene,'float u=vFlow.x','`);');
compile('cascade','vec3 vFlow, float uTime','','vec4 diffuseColor;'+sheet+'return diffuseColor;');
const pools=scene.slice(scene.indexOf('function buildTerraceWater'));
const poolPhase='vec2 poolPhase'+block(pools,'vec2 poolPhase','`;');
const bed=block(pools,'`#include <normal_fragment_maps>','`)')
 .replace('inverseTransformDirection(normal,viewMatrix)','normal').replace('normal=normalize(mat3(viewMatrix)*poolNormal);','');
const bank=block(pools,".replace('#include <output_fragment>',`",'#include <output_fragment>')
 .replaceAll('reflectedLight.directSpecular','vec3(0.)');
compile('travertine','vec4 diffuseColor, vec3 vPool, vec3 vHydro, vec3 normal, vec3 cameraPosition, float poolTime, float poolRain, vec3 poolHorizon, vec3 poolSky, vec3 poolTop, vec4 poolRect, float poolBase','poolBed',
 bed+'vec3 outgoingLight=vec3(0.);'+bank+'return mat4(diffuseColor,vec4(poolNormal,0.),vec4(outgoingLight,fresnel),vec4(0.));',poolPhase,'mat4');

compile('valleyMist','vec3 local, vec2 coord, float opacity, vec2 drift, vec3 horizon, vec3 sky, vec3 sun, float rain, float t','mistNoise',
 'vec2 uv=local.xz'+block(scene,'vec2 uv=local.xz','#include <encodings_fragment>').replace('gl_FragColor=','return '));

const arch=read('buildings/architecture'),sports=read('buildings/sports');
const lawn=literal(arch,'lawnSurfaceGLSL').replace(/uniform [^;]+;/,'');
compile('lawnTint','vec3 diffuseColor, vec4 vLawn','lawnNoise lawnBlades',
 block(arch,'`#include <color_fragment>','`);')+'return diffuseColor;',lawn,'vec3');
compile('sportsTint','vec3 diffuseColor, vec2 vGround, float vFinish, vec3 vViewPosition','lawnNoise lawnBlades sportGrain',
 block(sports,'`#include <color_fragment>','`)')+'return diffuseColor;',lawn,'vec3');
const courtyard=read('buildings/courtLandscape');
const paving=block(courtyard,'`\n      #include <color_fragment>','`);');
const stone='float stoneHash'+block(courtyard,'float stoneHash','`+shader.fragmentShader');
compile('stoneTint','vec3 diffuseColor, vec3 tilePos','',paving+'return diffuseColor;',stone,'vec3');
const roads=scene.slice(scene.indexOf('const pavingShader='));
compile('gravelTint','vec3 diffuseColor, vec3 tilePos, float roadRain, float waterLevelRoad','gravelMap',
 block(roads,'`#include <color_fragment>','`)')+'return diffuseColor;','','vec3');
compile('gravelLight','vec3 outgoingLight, float waterLevelRoad, vec2 roadInfo, vec3 vViewPosition, vec3 normal, vec3 tilePos, vec3 cityOrigin, vec3 roadSky, float roadNight','roadNoise cityHeights',
 block(roads,".replace('#include <output_fragment>',`",'#include <output_fragment>')
 .replace('inverseTransformDirection(normal,viewMatrix)','normal')
 .replace('inverseTransformDirection(-normalize(vViewPosition),viewMatrix)','-normalize(vViewPosition)')+'return vec4(outgoingLight,1.-.8*pool);',reflection+water);
compile('lavaPool','vec3 diffuseColor, vec2 lavaUV, float magmaTime, float magmaHeat','crustMap',
 block(read('buildings/volcano'),'`\n      #include <color_fragment>','`);')+'return diffuseColor;','','vec3');
compile('moatPetals','vec3 position, vec3 moatPath, float uTime, float speed','',
 'float quarter='+block(scene,'float quarter=','`);').replace('$'+'{MOAT_SPEED}','speed')+'return transformed;','','vec3');
const sway=scene.slice(scene.indexOf('function windBend('));
const stems=block(sway.slice(sway.indexOf('const bend=grass')),'`#include <begin_vertex>','`);')
 .replace(/\$\{material.isMeshDepthMaterial\?'':'(.*?)'\}/,'$1').replace('$'+'{bend}','mix(.005*h*h+.012*h,.21*h*h,grass)');
const bamboo=block(scene.slice(scene.indexOf('function bambooWind(')),'`#include <begin_vertex>','`);')
 .replace(/\$\{material.isMeshDepthMaterial\?'0.':'(.*?)'\}/,'$1');
const meadow=block(sway,'`#include <begin_vertex>','`);');
for(const [name,body] of Object.entries({stems,bamboo,meadow})){
 compile(name+'Wind','vec3 position, mat4 instanceMatrix, mat4 modelMatrix, float windTime, vec2 windSpeed, vec2 uv, vec2 leafFlex, float grass','',
  'vec3 transformed=position;'+body+'return transformed;','','vec3');
}
compile('plantTint','vec3 diffuseColor, vec3 vPlantLocal','leafBark',
 'vec3 pLeaf='+block(scene,'vec3 pLeaf=','`}')+'return diffuseColor;','','vec3');

const sample='vec3 islandSample'+block(film,'vec3 islandSample','`+shader.fragmentShader');
const surroundings=block(film.slice(film.indexOf('vec3 islandSample')),"replace('#include <output_fragment>',`",'#include <output_fragment>')
 .replace('inverseTransformDirection(normalize(vViewPosition),viewMatrix)','normalize(vViewPosition)')
 .replace('inverseTransformDirection(normal,viewMatrix)','normal');
for(const isGround of [true,false]){
 const section=surroundings.replace(/#ifdef ISLAND_GROUND([\s\S]*?)#else([\s\S]*?)#endif/,isGround?'$1':'$2');
 compile(isGround?'groundContact':'buildingBounce','vec3 outgoingLight, vec3 diffuseColor, vec3 vViewPosition, vec3 cameraPosition, vec3 normal, float roofSize, float islandWet, float islandNight, vec3 islandSky, vec3 islandSun, float islandPane',
  'roofPages roofField',section+'return outgoingLight;','float sat(float v){return clamp(v,0.,1.);}'+sample,'vec3');
}
const finish=scene.slice(scene.indexOf('function islandFinish'));
const textureFinish=block(finish,'`#include <normal_fragment_maps>','`).replace')
 .replace('inverseTransformDirection(normal,viewMatrix).y','normalUp')
 .replace(/\$\{cloth\?.*?\}/,'scales.x').replace(/\$\{paint\?.*?\}/,'scales.y').replace(/\$\{paint\?.*?\}/,'scales.z')
 .replace(/\$\{paint\?'(.*?)':''\}/,'if(scales.w>.5){$1}');
compile('surfaceFinish','vec3 diffuseColor, vec3 normal, float normalUp, vec3 finishPos, vec3 finishFlags, vec3 vViewPosition, float finishRain, float roughnessFactor, float metalnessFactor, vec4 scales',
 'finishNoise',textureFinish+'return mat3(diffuseColor,normal,vec3(roughnessFactor,metalnessFactor,0.));','','mat3');
const rim=block(finish,"replace('#include <output_fragment>',`",'#include <output_fragment>')
 .replace('inverseTransformDirection(reflect(-sight,normal),viewMatrix)','reflect(-sight,normal)')
 .replace('inverseTransformDirection(normal,viewMatrix)','normal');
compile('finishLight','vec3 outgoingLight, vec3 diffuseColor, vec3 normal, vec3 vViewPosition, vec3 finishHorizon, vec3 finishSky, vec3 finishSun, float finishRain, float roughnessFactor, float glazing, float gilding',
 '',rim+'return outgoingLight;','float sat(float v){return clamp(v,0.,1.);}','vec3');

for(const key of ['groundContact','buildingBounce']){
  compiled[key]=compiled[key]
    .replaceAll('tex_roofPages: texture_2d<f32>, samp_roofPages: sampler','tex_roofPages: texture_2d<f32>')
    .replaceAll('tex_roofPages,samp_roofPages','tex_roofPages')
    .replace(/textureSample\(tex_roofPages, samp_roofPages, ([^;]+)\);/g,
      'textureLoad(tex_roofPages, clamp(vec2i(($1)*256.),vec2i(0),vec2i(255)),0);');
}

const airportSource=read('buildings/northAirport');
compile('airportPane','vec3 outgoingLight, vec3 normal, vec3 cameraPosition, vec3 airportPos, vec3 airportOrigin, vec3 airportSky, vec3 airportLight, float airportNight, float airportWet, float mirrorAmount, vec4 mirrorColor','',
  block(airportSource,"replace('#include <envmap_fragment>',`",'`);')
    .replace('inverseTransformDirection(normal,viewMatrix)','normal')
    .replace('texture2D(airportMirror,airportClip.xy/airportClip.w*.5+.5)','mirrorColor')+'return outgoingLight;','','vec3');
compile('pearlLights','vec3 outgoingLight, vec3 diffuseColor, vec3 normal, vec4 pearlPos, float pearlNight, float pearlTime','',
  block(read('buildings/metroTowers'),"'#include <output_fragment>',`",'#include <output_fragment>`')
    .replace('inverseTransformDirection(normal,viewMatrix)','normal')+'return outgoingLight;','','vec3');
compile('fallingPetal','vec3 position, vec4 origin, vec4 seed, float time, vec2 breeze','',
  block(read('buildings/japan').split('varying vec3 shadePetal;')[1],"'#include <begin_vertex>',`",'shadePetal=petalTint;')+'return transformed;','','vec3');
const relic=block(read('buildings/heritage'),'`#include <color_fragment>','\n      `);')
  .replace(/\$\{masonry\?`/,'if(masonry>0.){')
  .replace(/vec2\(\$\{masonry===1\?.*?\}\)/,'(masonry==1.?vec2(1.18,.54):vec2(1.59,.82))')
  .replace(/\$\{masonry===1\?.*?\}/,'(masonry==1.?.026:.12)')
  .replace('`:`','}else{').replace('`}','}');
compile('relicStone','vec3 diffuseColor, vec3 vStone, float masonry','rockMap',relic+'return diffuseColor;','','vec3');

const japan=read('buildings/japanCastle');
compile('teaGlass','vec3 outgoingLight, vec3 diffuseColor, vec3 normal, vec3 vViewPosition, vec3 gardenSky, float gardenNight, float gardenLamp','gardenNoise',
  block(japan,"'#include <output_fragment>',`",'#include <output_fragment>`')
    .replace('inverseTransformDirection(reflect(-eye,normal),viewMatrix)','reflect(-eye,normal)')+'return outgoingLight;','','vec3');
const town=read('buildings/castleTown').split('dye.onBeforeCompile')[1];
compile('clothWave','vec3 transformed, vec4 fold, vec2 townWind, float townTime','',
  block(town,'clothUV=vec4(fold.xy,printStyle);','`);')+'return transformed;','','vec3');
const colorBlock=s=>block(s,'`#include <color_fragment>','`);')+'return diffuseColor.rgb;';
compile('clothPattern','vec3 diffuseColor, vec4 clothUV','',colorBlock(town),'','vec3');
compile('cliffRock','vec3 diffuseColor, vec3 cliff','strata',colorBlock(read('buildings/yardang')),'','vec3');
compile('jetSpray','vec3 diffuseColor, vec3 jetPos, float clock','ripples',colorBlock(read('buildings/dashuifa')),'','vec3');
const materialResult='return mat3(diffuseColor.rgb,normal,vec3(0.));';
const pondCode=s=>block(s,'`\n      #include <normal_fragment_maps>','`);')+materialResult;
compile('gardenPool','vec3 diffuseColor, vec3 normal, vec2 gardenXZ, float gardenDepth, float pondTime, mat4 viewMatrix','',
  pondCode(courtyard.split('function gardenWater(')[1]),'','mat3');
compile('oasisPool','vec3 diffuseColor, vec3 normal, vec2 springXZ, float oasisTime, mat4 viewMatrix','',
  pondCode(read('buildings/giza')),'','mat3');
const nubia=read('buildings/simbel').split('function nubianMaterial(')[1];
const grains=block(nubia,'uniform float grainScale;','`+shader.fragmentShader');
const erode=block(nubia,'`#include <normal_fragment_maps>','`);')
  .replace(/\$\{limestone \? "" : "(.*?)"\}/,'if(lime<.5){$1}')
  .replace(/\$\{limestone \? "(.*?)" : ""\}/,'if(lime>.5){$1}')
  .replace('-dFdy(relief)','dFdy(relief)');
compile('nubianStone','vec3 diffuseColor, vec3 normal, vec3 stonePoint, float grainScale, float lime','',
  erode+materialResult,grains,'mat3');
const lantern=courtyard.split('function courtLanternMaterial')[1];
compile('lampStone','vec3 diffuseColor, vec4 lampPos','courtGrain',
  block(lantern,'`#include <color_fragment>','`).replace')+'return vec4(diffuseColor.rgb,pores.g);');
compile('lampLight','vec3 outgoingLight, vec3 diffuseColor, vec4 lampPos, float courtNight, float pore','',
  'vec3 lp=lampPos.xyz;'+block(lantern,"'#include <output_fragment>',`",'#include <output_fragment>`').replace('pores.g','pore')+'return outgoingLight;','','vec3');

fs.writeFileSync(path.join(root,'js/core/islandShaders.js'),
  '// Generated by tools/build-shaders.cjs from game GLSL. Do not edit by hand.\nconst islandShaders={\n'+
  Object.entries(compiled).map(([key,body])=>'  '+key+': THREE.TSL.wgslFn(`'+body+'`)').join(',\n')+'\n};\n');
console.log('Compiled',Object.keys(compiled).join(', '));
