// From verified G07 / V26 WoodExposure. See materials/wood-v26/THIRD_PARTY_LICENSES.txt
var woodProfileGLSL = `
WoodProfile woodProfile(int id,int style){WoodProfile p;
if(id==0)p=WoodProfile(1.,1.,1.,30.,1.,0.,1.,0.,0.,0.6,vec3(0.39,0.29,0.18),vec3(0.62,0.53,0.39),vec3(0.16,0.11,0.063));
else if(id==1)p=WoodProfile(0.62,0.72,1.18,19.,1.4,0.009,1.5,-0.03,0.,0.6,vec3(0.28,0.16,0.072),vec3(0.52,0.35,0.16),vec3(0.085,0.042,0.018));
else if(id==2)p=WoodProfile(1.9,0.55,0.45,43.,0.48,0.004,1.3,-0.12,0.07,0.38,vec3(0.46,0.32,0.19),vec3(0.66,0.51,0.33),vec3(0.23,0.14,0.075));
else if(id==3)p=WoodProfile(0.95,0.8,0.8,25.,1.1,0.012,1.7,-0.1,0.12,0.34,vec3(0.24,0.12,0.051),vec3(0.46,0.28,0.12),vec3(0.068,0.03,0.013));
else if(id==4)p=WoodProfile(1.25,0.65,0.78,28.,0.7,0.036,5.,-0.16,0.24,0.28,vec3(0.105,0.071,0.039),vec3(0.22,0.16,0.093),vec3(0.038,0.025,0.014));
else if(id==5)p=WoodProfile(1.05,0.65,0.8,27.,0.85,0.055,3.,-0.12,0.18,0.32,vec3(0.39,0.29,0.18),vec3(0.62,0.53,0.39),vec3(0.16,0.11,0.063));
else if(id==6)p=WoodProfile(1.55,0.65,0.48,35.,0.75,0.017,2.4,-0.24,0.42,0.19,vec3(0.23,0.069,0.029),vec3(0.38,0.16,0.069),vec3(0.065,0.018,0.009));
else if(id==7)p=WoodProfile(1.85,0.55,0.5,37.,0.6,0.028,3.8,-0.21,0.34,0.22,vec3(0.3,0.22,0.075),vec3(0.6,0.49,0.21),vec3(0.11,0.072,0.024));
else p=WoodProfile(0.,0.,0.,0.,0.,0.,0.,0.,0.,0.,vec3(0),vec3(0),vec3(0));
if(id==0&&style==1){p.base=vec3(0.105,0.071,0.039);p.ridge=vec3(0.22,0.16,0.093);p.recess=vec3(0.038,0.025,0.014);}
if(id==0&&style==2){p.base=vec3(0.23,0.069,0.029);p.ridge=vec3(0.38,0.16,0.069);p.recess=vec3(0.065,0.018,0.009);}
return p;}
`;

// materials/wood-field-glsl.mjs
var woodFieldGLSL = `
struct WoodParams{uint seed;int profile;int style;int knotStyle;float exposure;float damage;float grain;float lean;float curve;float knotOffset;float knotScale;float scalarFootprint;int chip;};
struct WoodProfile{float density;float longitudinal;float relief;float ring;float contrast;float wave;float rate;float rough;float coat;float coatRough;vec3 base;vec3 ridge;vec3 recess;};
struct WoodNoise{float v;vec3 g;};
struct WoodOrganization{float height;vec3 gradient;float ridge;float gully;float exposure;float damage;float roughVariance;float macroValue;};
struct WoodResult{vec3 base;vec3 normal;float rough;float coat;float coatRough;};
float woodClamp(float x){return clamp(x,0.,1.);}
float woodHash(ivec3 p,uint seed){uvec3 k=uvec3(p);uint h=k.x*374761393u^k.y*668265263u^k.z*2147483647u^seed;h=(h^(h>>13u))*1274126177u;return float(h^(h>>16u))/4294967296.;}
WoodNoise woodNoise(vec3 p,uint seed){ivec3 ip=ivec3(floor(p));vec3 t=p-floor(p),u=t*t*(3.-2.*t),du=6.*t*(1.-t),g=vec3(0);float v=0.;for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int c=0;c<2;c++){ivec3 k=ivec3(a,b,c);float h=woodHash(ip+k,seed);vec3 w=mix(1.-u,u,vec3(k)),s=2.*vec3(k)-1.;v+=h*w.x*w.y*w.z;g+=h*s*du*vec3(w.y*w.z,w.x*w.z,w.x*w.y);}return WoodNoise(v,g);}
float woodPhi(float r){r=clamp(r,-1.,1.);float a=1.-sqrt(r*r+.008);return a*a;}
float woodDerivative(float r){return r<=-1.||r>=1.?0.:2.*r*(1.-1./sqrt(r*r+.008));}
float woodPrimitiveInside(float r){float h=sqrt(r*r+.008);return 1.008*r+r*r*r/3.-r*h-.008*asinh(r/sqrt(.008));}
float woodPrimitive(float r){float e=woodPrimitiveInside(1.),tail=woodPhi(1.);return r>1.?e+(r-1.)*tail:r< -1.?-e+(r+1.)*tail:woodPrimitiveInside(r);}
vec2 woodAverage(float r,float delta){if(!(delta>0.))return vec2(woodPhi(r),woodDerivative(r));float tail=woodPhi(1.);if(delta<.0001){if(abs(r)-delta>=1.)return vec2(tail,0.);if(abs(r)+delta<1.){float q=r*r+.008,second=2.-.016/pow(q,1.5),third=.048*r/pow(q,2.5);return vec2(woodPhi(r)+second*delta*delta/6.,woodDerivative(r)+third*delta*delta/6.);}float b=r>=0.?1.:-1.,w=max(0.,min(2.*delta,delta+1.-abs(r))),first=2.*b*(1.-1./sqrt(1.008)),second=2.-.016/pow(1.008,1.5);return vec2(tail-b*first*w*w/(4.*delta)+second*w*w*w/(12.*delta),first*w/(2.*delta)-b*second*w*w/(4.*delta));}return vec2((woodPrimitive(r+delta)-woodPrimitive(r-delta))/(2.*delta),(woodPhi(r+delta)-woodPhi(r-delta))/(2.*delta));}
${woodProfileGLSL}
vec3 woodKnot(uint seed,int style,int i,float offset,float scale){if(style==0)return vec3(-.12+.24*woodHash(ivec3(13,7,11),seed),-.65+1.3*woodHash(ivec3(3,7,11),seed)+offset,(.145+.085*woodHash(ivec3(23,7,11),seed))*scale);float count=style==1?3.:5.;return vec3(-.16+.32*woodHash(ivec3(13+47*i,7,11),seed),-.72+1.44*float(i)/(count-1.)+.08*(woodHash(ivec3(3+47*i,7,11),seed)-.5)+offset,(.13+.05*woodHash(ivec3(23+47*i,7,11),seed))*scale);}
WoodOrganization woodOrganization(vec3 p,WoodParams par,WoodProfile profile,vec3 dx,vec3 dy){
 float ex=woodClamp(par.exposure),damage=woodClamp(par.damage),x=p.x-par.lean*p.y-par.curve*p.y*p.y,y=p.y,z=p.z,warpDerivative=par.lean+2.*par.curve*y;
 WoodNoise macro=woodNoise(vec3(x*3.1,y*.55,z*3.1),par.seed+67u);float exposure=ex*(.65+.35*macro.v),height=0.,gully=0.,ridge=0.,unresolved=0.;vec3 grad=vec3(0);
 for(int k=0;k<3;k++){float f0=k==0?39.:k==1?87.:179.,fy=k==0?1.2:k==1?9.2:23.,amp=k==0?.016:k==1?.0054:.0018,denom=k==0?1.6:k==1?3.:6.,freq=f0*clamp(par.grain,.4,2.5),longFreq=fy*(par.profile==0?1.:profile.longitudinal);
  WoodNoise n=woodNoise(vec3(x*freq,y*longFreq,z*freq),par.seed+101u*uint(k));float r=2.*n.v-1.;vec3 rg=2.*vec3(n.g.x*freq,n.g.y*longFreq-n.g.x*freq*warpDerivative,n.g.z*freq);float delta,band;
  if(par.scalarFootprint<0.){delta=.5*(abs(dot(dx,rg))+abs(dot(dy,rg)));band=max(length(vec3((dx.x-warpDerivative*dx.y)*freq,dx.y*longFreq,dx.z*freq)),length(vec3((dy.x-warpDerivative*dy.y)*freq,dy.y*longFreq,dy.z*freq)));}
  else{delta=.5*par.scalarFootprint*dot(abs(rg),vec3(1));band=par.scalarFootprint*freq;}
  vec2 filtered=woodAverage(r,delta);float crossGate=woodClamp((band-.55)/.95),lost=crossGate*crossGate*(3.-2.*crossGate),h=mix(filtered.x,.49988568031047664,lost),der=filtered.y*(1.-lost),power=amp*(par.profile==0?1.:profile.relief)*(.35+.65*damage)*exposure;
  height+=power*h;grad+=power*der*rg;ridge+=h/denom;gully+=(1.-h)/denom;float attenuation=woodClamp(delta/.6),slopeLoss=1.-(1.-lost)*(1.-attenuation);unresolved+=slopeLoss*power*freq*sqrt(.6019052308015957)*.16;
 }
 if(exposure>0.){float f=height/exposure*ex*.35;grad+=f*vec3(macro.g.x*3.1,macro.g.y*.55-macro.g.x*3.1*warpDerivative,macro.g.z*3.1);}
 return WoodOrganization(height,grad,ridge,gully,exposure,damage,unresolved,macro.v);
}
WoodResult woodCore(vec3 p,vec3 ng,WoodParams par,WoodProfile profile,vec3 dx,vec3 dy,out vec3 gradient){
 int count=par.knotStyle==0?1:par.knotStyle==1?3:5;float zT=woodClamp((p.z+.08)/.36),zw=zT*zT*(3.-2.*zT),zDerivative=6.*zT*(1.-zT)/.36,warp=0.;vec3 jac=vec3(1,0,0);
 for(int i=0;i<5;i++){if(i>=count)break;vec3 k=woodKnot(par.seed,par.knotStyle,i,par.knotOffset,par.knotScale);float span=k.z*1.82,crossScale=k.z*.5263,wy=p.y-k.y,wx=(p.x-k.x)/crossScale,e=exp(-wy*wy/(span*span)),th=tanh(wx),amp=.075*k.z/.19;warp+=amp*e*th*zw;jac+=vec3(amp*e*(1.-th*th)/crossScale*zw,amp*e*th*(-2.*wy/(span*span))*zw,amp*e*th*zDerivative);}
 vec3 q=p+vec3(warp,0,0),fdx=vec3(dot(jac,dx),dx.yz),fdy=vec3(dot(jac,dy),dy.yz);WoodOrganization f=woodOrganization(q,par,profile,fdx,fdy);float gx=f.gradient.x;f.gradient=vec3(gx*jac.x,gx*jac.y+f.gradient.y,gx*jac.z+f.gradient.z);
 float y=p.y,x=p.x-par.lean*y-par.curve*y*y,z=p.z,rho=length(vec2(x+.07,z-.04)),theta=atan(z-.04,x+.07);vec3 radial=vec3((x+.07)/max(rho,1e-9),-(par.lean+2.*par.curve*y)*(x+.07)/max(rho,1e-9),(z-.04)/max(rho,1e-9));
 float growthRho=rho,knotWeight=0.,knotCore=0.;vec3 growthGradient=radial;
 for(int i=0;i<5;i++){if(i>=count)break;vec3 k=woodKnot(par.seed,par.knotStyle,i,par.knotOffset,par.knotScale);float branch=length(vec2((x-k.x)*1.12,(y-k.y)*.55)),envelope=exp(-pow(branch/k.z,4.)),kw=envelope*zw,bx=1.12*1.12*(x-k.x)/max(branch,1e-9);vec3 bg=vec3(bx,.55*.55*(y-k.y)/max(branch,1e-9)-(par.lean+2.*par.curve*y)*bx,0),kg=bg*kw*(-4.*branch*branch*branch/pow(k.z,4.));kg.z+=envelope*zDerivative;growthGradient=growthGradient*(1.-.88*kw)+bg*.88*kw+(branch+.09-growthRho)*.88*kg;growthRho=mix(growthRho,branch+.09,kw*.88);knotWeight=1.-(1.-knotWeight)*(1.-kw);float core=branch/(k.z*(par.knotStyle!=0?.42:.2526));knotCore=1.-(1.-knotCore)*(1.-exp(-core*core)*zw);}
 float radialFootprint=par.scalarFootprint<0.?length(vec2(dot(dx,growthGradient),dot(dy,growthGradient))):par.scalarFootprint;
 float age=growthRho*(1.+.055*sin(theta*3.+y*.3)+.018*sin(theta*7.)),density=clamp(par.grain,.4,2.5),phase=age*profile.ring*density+.8*woodNoise(vec3(age*6.,0,0),par.seed).v+.10*sin(theta*5.+age*11.),a=fract(phase),width=radialFootprint*(profile.ring+2.)*density*.5,sigma=sqrt(.105*.105+width*width),rawRing=0.;
 for(int k=-1;k<=1;k++){float t=(a-.78+float(k))/sigma;rawRing+=exp(-t*t)*.105/sigma;}float ring=mix(rawRing,.105*sqrt(3.141592653589793),woodClamp((sigma-.35)/.3)),end=abs(ng.y),ringContrast=profile.contrast*(.36+.10*end)*ring*(1.-.45*knotWeight),tint=woodClamp(.08+1.35*f.ridge-.55*f.gully),variation=.56+.70*f.macroValue;
 vec3 base=mix(profile.base,profile.ridge,tint)*variation*(1.-ringContrast);base=mix(base,profile.recess,woodClamp(f.gully*.28));vec3 endBase=mix(profile.base,profile.ridge,.22+.22*f.macroValue)*(1.-.52*profile.contrast*ring);base=mix(base,endBase,end*end);base=mix(base,profile.recess,knotCore*(1.-end)*(par.knotStyle!=0?.85:.50))*(par.knotStyle!=0?1.-.55*knotCore*(1.-end):1.);
 if(par.chip!=0)base=mix(base,profile.recess,.18*f.damage);float rough=clamp(profile.rough+(par.chip!=0?.73:.68)+.12*f.exposure+.09*f.gully+f.roughVariance,.45,.96);gradient=f.gradient;return WoodResult(base,normalize(ng-(f.gradient-ng*dot(f.gradient,ng))*(1.-end)),rough,profile.coat,profile.coatRough);
}
WoodResult woodEvaluate(vec3 p,vec3 ng,WoodParams par,vec3 dx,vec3 dy){WoodProfile profile=woodProfile(par.profile,par.style);vec3 gradient;float der=0.;if(par.profile!=0){float phase=profile.rate*p.y+float(par.seed%97u)*.061,shift=profile.wave*sin(phase);der=profile.wave*profile.rate*cos(phase);p.x+=shift;dx.x+=der*dx.y;dy.x+=der*dy.y;if(par.scalarFootprint>=0.)par.scalarFootprint*=1.+abs(der);par.grain*=profile.density;}
 WoodResult result=woodCore(p,ng,par,profile,dx,dy,gradient);if(par.profile!=0){gradient.y+=der*gradient.x;result.normal=normalize(ng-(gradient-ng*dot(gradient,ng))*(1.-abs(ng.y)));}return result;}
`;

// materials/wood-view.mjs
var woodFragment = `#version 300 es
precision highp float;precision highp int;
in vec3 vWorld,vWoodP;flat in mat3 vWoodToWorld;flat in uint vWoodSeed;
uniform vec3 uEye,uLeftLight,uRightLight,uLightRight,uLightUp;
uniform ivec4 uWoodRecipe;uniform vec4 uWoodSettings;uniform float uLightRadius;
out vec4 color;
${woodFieldGLSL}
float woodGGX(vec3 n,vec3 v,vec3 l,float rough){float nv=max(dot(n,v),.001),nl=max(dot(n,l),0.);vec3 h=normalize(v+l);float nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),alpha=max(.035,rough*rough),a2=alpha*alpha,d=nh*nh*(a2-1.)+1.,D=a2/(3.14159265*d*d),k=(rough+1.)*(rough+1.)/8.,G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k),F=.04+.96*pow(1.-vh,5.);return D*G*F/(4.*nv);}
vec3 woodLight(vec3 base,vec3 n,vec3 filmN,vec3 v,vec3 light,float rough,float coat,float coatRough){vec3 outColor=vec3(0);for(int i=0;i<4;i++){vec3 offset=uLightRadius*((i%2==0?-1.:1.)*uLightRight+(i<2?-1.:1.)*uLightUp),l=normalize(light+offset-vWorld);float nl=max(dot(n,l),0.);outColor+=base*nl*(1.-.04*coat)+vec3(woodGGX(n,v,l,rough)*(1.-.04*coat)+coat*woodGGX(filmN,v,l,coatRough));}return outColor*.25;}
vec3 woodToneMap(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){vec3 ng=normalize(cross(dFdx(vWorld),dFdy(vWorld)));if(dot(ng,uEye-vWorld)<0.)ng=-ng;
 if(uWoodRecipe.w!=0){float L=max(dot(ng,normalize(uLeftLight-vWorld)),0.),R=max(dot(ng,normalize(uRightLight-vWorld)),0.);vec3 c=vec3(.55,.56,.55)*(.25+.70*L+.48*R);c=c/(c+vec3(.32));color=vec4(pow(c,vec3(1./2.2)),1);return;}
 vec3 localN=normalize(transpose(vWoodToWorld)*ng);WoodParams parameters=WoodParams(vWoodSeed,uWoodRecipe.x,0,uWoodRecipe.y,uWoodSettings.x,uWoodSettings.y,uWoodSettings.z,.025,.012,0.,1.,-1.,0);
 WoodResult m=woodEvaluate(vWoodP,localN,parameters,dFdx(vWoodP),dFdy(vWoodP));vec3 n=normalize(transpose(inverse(vWoodToWorld))*m.normal),base=m.base;float coat=uWoodRecipe.z==0?0.:1.,coatRough=uWoodSettings.w;
 if(uWoodRecipe.z==2){float opacity=.94;base=mix(base,vec3(.22,.016,.008),opacity);n=normalize(mix(n,ng,opacity*.9));}
 vec3 v=normalize(uEye-vWorld),c=base*.16;
 c+=.88*woodLight(base,n,ng,v,uLeftLight,m.rough,coat,coatRough)+.72*woodLight(base,n,ng,v,uRightLight,m.rough,coat,coatRough);
 color=vec4(pow(woodToneMap(c),vec3(1./2.2)),1);
}`;

export {woodFragment};
