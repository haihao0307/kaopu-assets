!function(f){typeof module!='undefined'&&typeof exports=='object'?module.exports=f():typeof define!='undefined'&&define.amd?define(['fzstd',f]):(typeof self!='undefined'?self:this).fzstd=f()}(function(){var _e={};"use strict";var r=ArrayBuffer,t=Uint8Array,e=Uint16Array,n=Int16Array,a=Uint32Array,s=Int32Array,i=function(r,e,n){if(t.prototype.slice)return t.prototype.slice.call(r,e,n);(null==e||e<0)&&(e=0),(null==n||n>r.length)&&(n=r.length);var a=new t(n-e);return a.set(r.subarray(e,n)),a},o=function(r,e,n,a){if(t.prototype.fill)return t.prototype.fill.call(r,e,n,a);for((null==n||n<0)&&(n=0),(null==a||a>r.length)&&(a=r.length);n<a;++n)r[n]=e;return r},u=function(r,e,n,a){if(t.prototype.copyWithin)return t.prototype.copyWithin.call(r,e,n,a);for((null==n||n<0)&&(n=0),(null==a||a>r.length)&&(a=r.length);n<a;)r[e++]=r[n++]};_e.ZstdErrorCode={InvalidData:0,WindowSizeTooLarge:1,InvalidBlockType:2,FSEAccuracyTooHigh:3,DistanceTooFarBack:4,UnexpectedEOF:5};var h=["invalid zstd data","window size too large (>2046MB)","invalid block type","FSE accuracy too high","match distance too far back","unexpected EOF"],f=function(r,t,e){var n=Error(t||h[r]);if(n.code=r,Error.captureStackTrace&&Error.captureStackTrace(n,f),!e)throw n;return n},l=function(r,t,e){for(var n=0,a=0;n<e;++n)a|=r[t++]<<(n<<3);return a},v=function(r,t){return(r[t]|r[t+1]<<8|r[t+2]<<16|r[t+3]<<24)>>>0},c=function(r,e){var n=r[0]|r[1]<<8|r[2]<<16;if(3126568==n&&253==r[3]){var a=r[4],i=a>>5&1,o=a>>2&1,u=3&a,h=a>>6;8&a&&f(0);var c=6-i,b=3==u?4:u,y=l(r,c,b),p=h?1<<h:i,w=l(r,c+=b,p)+(1==h&&256),g=w;if(!i){var d=1<<10+(r[5]>>3);g=d+(d>>3)*(7&r[5])}g>2145386496&&f(1);var m=new t((1==e?w||g:e?0:g)+12);return m[0]=1,m[4]=4,m[8]=8,{b:c+p,y:0,l:0,d:y,w:e&&1!=e?e:m.subarray(12),e:g,o:new s(m.buffer,0,3),u:w,c:o,m:Math.min(131072,g)}}if(25481893==(n>>4|r[3]<<20))return v(r,4)+8;f(0)},b=function(r){for(var t=0;1<<t<=r;++t);return t-1},y=function(a,s,i){var o=4+(s<<3),u=5+(15&a[s]);u>i&&f(3);for(var h=1<<u,l=h,v=-1,c=-1,y=-1,p=h,w=new r(512+(h<<2)),g=new n(w,0,256),d=new e(w,0,256),m=new e(w,512,h),z=512+(h<<1),E=new t(w,z,h),k=new t(w,z+h);v<255&&l>0;){var A=b(l+1),T=o>>3,x=(1<<A+1)-1,F=(a[T]|a[T+1]<<8|a[T+2]<<16)>>(7&o)&x,S=(1<<A)-1,B=x-l-1,I=F&S;if(I<B?(o+=A,F=I):(o+=A+1,F>S&&(F-=B)),g[++v]=--F,-1==F?(l+=F,E[--p]=v):l-=F,!F)do{var U=o>>3;c=(a[U]|a[U+1]<<8)>>(7&o)&3,o+=2,v+=c}while(3==c)}(v>255||l)&&f(0);for(var D=0,M=(h>>1)+(h>>3)+3,W=h-1,O=0;O<=v;++O){var j=g[O];if(j<1)d[O]=-j;else for(y=0;y<j;++y){E[D]=O;do{D=D+M&W}while(D>=p)}}for(D&&f(0),y=0;y<h;++y){var C=d[E[y]]++,H=k[y]=u-b(C);m[y]=(C<<H)-h}return[o+7>>3,{b:u,s:E,n:k,t:m}]},p=function(r,n){var a=0,s=-1,i=new t(292),u=r[n],h=i.subarray(0,256),l=i.subarray(256,268),v=new e(i.buffer,268);if(u<128){var c=y(r,n+1,6),p=c[1],w=c[0]<<3,g=r[n+=u];g||f(0);for(var d=0,m=0,z=p.b,E=z,k=(++n<<3)-8+b(g);!((k-=z)<w);){var A=k>>3;if(h[++s]=p.s[d+=(r[A]|r[A+1]<<8)>>(7&k)&(1<<z)-1],(k-=E)<w)break;h[++s]=p.s[m+=(r[A=k>>3]|r[A+1]<<8)>>(7&k)&(1<<E)-1],z=p.n[d],d=p.t[d],E=p.n[m],m=p.t[m]}++s>255&&f(0)}else{for(s=u-127;a<s;a+=2){var T=r[++n];h[a]=T>>4,h[a+1]=15&T}++n}var x=0;for(a=0;a<s;++a)(I=h[a])>11&&f(0),x+=I&&1<<I-1;var F=b(x)+1,S=1<<F,B=S-x;for(B&B-1&&f(0),h[s++]=b(B)+1,a=0;a<s;++a){var I;++l[h[a]=(I=h[a])&&F+1-I]}var U=new t(S<<1),D=U.subarray(0,S),M=U.subarray(S);for(v[F]=0,a=F;a>0;--a){var W=v[a];o(M,a,W,v[a-1]=W+l[a]*(1<<F-a))}for(v[0]!=S&&f(0),a=0;a<s;++a){var O=h[a];if(O){var j=v[O];o(D,a,j,v[O]=j+(1<<F-O))}}return[n,{n:M,b:F,s:D}]},w=y(new t([81,16,99,140,49,198,24,99,12,33,196,24,99,102,102,134,70,146,4]),0,6)[1],g=y(new t([33,20,196,24,99,140,33,132,16,66,8,33,132,16,66,8,33,68,68,68,68,68,68,68,68,36,9]),0,6)[1],d=y(new t([32,132,16,66,102,70,68,68,68,68,36,73,2]),0,5)[1],m=function(r,t){for(var e=r.length,n=new s(e),a=0;a<e;++a)n[a]=t,t+=1<<r[a];return n},z=new t(new s([0,0,0,0,16843009,50528770,134678020,202050057,269422093]).buffer,0,36),E=m(z,0),k=new t(new s([0,0,0,0,0,0,0,0,16843009,50528770,117769220,185207048,252579084,16]).buffer,0,53),A=m(k,3),T=function(r,t,e){var n=r.length,a=t.length,s=r[n-1],i=(1<<e.b)-1,o=-e.b;s||f(0);for(var u=0,h=e.b,l=(n<<3)-8+b(s)-h,v=-1;l>o&&v<a;){var c=l>>3;t[++v]=e.s[u=(u<<h|(r[c]|r[c+1]<<8|r[c+2]<<16)>>(7&l))&i],l-=h=e.n[u]}l==o&&v+1==a||f(0)},x=function(r,t,e){var n=6,a=t.length+3>>2,s=a<<1,i=a+s;T(r.subarray(n,n+=r[0]|r[1]<<8),t.subarray(0,a),e),T(r.subarray(n,n+=r[2]|r[3]<<8),t.subarray(a,s),e),T(r.subarray(n,n+=r[4]|r[5]<<8),t.subarray(s,i),e),T(r.subarray(n),t.subarray(i),e)},F=function(r,n,a){var s,u=n.b,h=r[u],l=h>>1&3;n.l=1&h;var v=h>>3|r[u+1]<<5|r[u+2]<<13,c=(u+=3)+v;if(1==l){if(u>=r.length)return;return n.b=u+1,a?(o(a,r[u],n.y,n.y+=v),a):o(new t(v),r[u])}if(!(c>r.length)){if(0==l)return n.b=c,a?(a.set(r.subarray(u,c),n.y),n.y+=v,a):i(r,u,c);if(2==l){var m=r[u],F=3&m,S=m>>2&3,B=m>>4,I=0,U=0;F<2?1&S?B|=r[++u]<<4|(2&S&&r[++u]<<12):B=m>>3:(U=S,S<2?(B|=(63&r[++u])<<4,I=r[u]>>6|r[++u]<<2):2==S?(B|=r[++u]<<4|(3&r[++u])<<12,I=r[u]>>2|r[++u]<<6):(B|=r[++u]<<4|(63&r[++u])<<12,I=r[u]>>6|r[++u]<<2|r[++u]<<10)),++u;var D=a?a.subarray(n.y,n.y+n.m):new t(n.m),M=D.length-B;if(0==F)D.set(r.subarray(u,u+=B),M);else if(1==F)o(D,r[u++],M);else{var W=n.h;if(2==F){var O=p(r,u);I+=u-(u=O[0]),n.h=W=O[1]}else W||f(0);(U?x:T)(r.subarray(u,u+=I),D.subarray(M),W)}var j=r[u++];if(j){255==j?j=32512+(r[u++]|r[u++]<<8):j>127&&(j=j-128<<8|r[u++]);var C=r[u++];3&C&&f(0);for(var H=[g,d,w],L=2;L>-1;--L){var Z=C>>2+(L<<1)&3;if(1==Z){var q=new t([0,0,r[u++]]);H[L]={s:q.subarray(2,3),n:q.subarray(0,1),t:new e(q.buffer,0,1),b:0}}else 2==Z?(u=(s=y(r,u,9-(1&L)))[0],H[L]=s[1]):3==Z&&(n.t||f(0),H[L]=n.t[L])}var G=n.t=H,J=G[0],K=G[1],N=G[2],P=r[c-1];P||f(0);var Q=(c<<3)-8+b(P)-N.b,R=Q>>3,V=0,X=(r[R]|r[R+1]<<8)>>(7&Q)&(1<<N.b)-1,Y=(r[R=(Q-=K.b)>>3]|r[R+1]<<8)>>(7&Q)&(1<<K.b)-1,$=(r[R=(Q-=J.b)>>3]|r[R+1]<<8)>>(7&Q)&(1<<J.b)-1;for(++j;--j;){var _=N.s[X],rr=N.n[X],tr=J.s[$],er=J.n[$],nr=K.s[Y],ar=K.n[Y],sr=1<<nr,ir=sr+((r[R=(Q-=nr)>>3]|r[R+1]<<8|r[R+2]<<16|r[R+3]<<24)>>>(7&Q)&sr-1);R=(Q-=k[tr])>>3;var or=A[tr]+((r[R]|r[R+1]<<8|r[R+2]<<16)>>(7&Q)&(1<<k[tr])-1);R=(Q-=z[_])>>3;var ur=E[_]+((r[R]|r[R+1]<<8|r[R+2]<<16)>>(7&Q)&(1<<z[_])-1);if(R=(Q-=rr)>>3,X=N.t[X]+((r[R]|r[R+1]<<8)>>(7&Q)&(1<<rr)-1),R=(Q-=er)>>3,$=J.t[$]+((r[R]|r[R+1]<<8)>>(7&Q)&(1<<er)-1),R=(Q-=ar)>>3,Y=K.t[Y]+((r[R]|r[R+1]<<8)>>(7&Q)&(1<<ar)-1),ir>3)n.o[2]=n.o[1],n.o[1]=n.o[0],n.o[0]=ir-=3;else{var hr=ir-(0!=ur);hr?(ir=3==hr?n.o[0]-1:n.o[hr],hr>1&&(n.o[2]=n.o[1]),n.o[1]=n.o[0],n.o[0]=ir):ir=n.o[0]}for(L=0;L<ur;++L)D[V+L]=D[M+L];M+=ur;var fr=(V+=ur)-ir;if(fr<0){var lr=-fr,vr=n.e+fr;for(lr>or&&(lr=or),L=0;L<lr;++L)D[V+L]=n.w[vr+L];V+=lr,or-=lr,fr=0}for(L=0;L<or;++L)D[V+L]=D[fr+L];V+=or}if(V!=M)for(;M<D.length;)D[V++]=D[M++];else V=D.length;a?n.y+=V:D=i(D,0,V)}else if(a){if(n.y+=B,M)for(L=0;L<B;++L)D[L]=D[M+L]}else M&&(D=i(D,M));return n.b=c,D}f(2)}},S=function(r,e){if(1==r.length)return r[0];for(var n=new t(e),a=0,s=0;a<r.length;++a){var i=r[a];n.set(i,s),s+=i.length}return n};function B(r,t){for(var e=[],n=+!t,a=0,s=0;r.length;){var i=c(r,n||t);if("object"==typeof i){for(n?(t=null,i.w.length==i.u&&(e.push(t=i.w),s+=i.u)):(e.push(t),i.e=0);!i.l;){var o=F(r,i,t);o||f(5),t?i.e=i.y:(e.push(o),s+=o.length,u(i.w,0,o.length),i.w.set(o,i.w.length-o.length))}a=i.b+4*i.c}else a=i;r=r.subarray(a)}return S(e,s)}_e.decompress=B;var I=function(){function r(r){this.ondata=r,this.c=[],this.l=0,this.z=0}return r.prototype.push=function(r,e){if("number"==typeof this.s){var n=Math.min(r.length,this.s);r=r.subarray(n),this.s-=n}var a=r.length+this.l;if(!this.s){if(e){if(!a)return void this.ondata(new t(0),!0);a<5&&f(5)}else if(a<18)return this.c.push(r),void(this.l=a);if(this.l&&(this.c.push(r),r=S(this.c,a),this.c=[],this.l=0),"number"==typeof(this.s=c(r)))return this.push(r,e)}if("number"!=typeof this.s){if(a<(this.z||3))return e&&f(5),this.c.push(r),void(this.l=a);if(this.l&&(this.c.push(r),r=S(this.c,a),this.c=[],this.l=0),!this.z&&a<(this.z=2&r[this.s.b]?4:3+(r[this.s.b]>>3|r[this.s.b+1]<<5|r[this.s.b+2]<<13)))return e&&f(5),this.c.push(r),void(this.l=a);for(this.z=0;;){var s=F(r,this.s);if(!s){e&&f(5);var i=r.subarray(this.s.b);return this.s.b=0,this.c.push(i),void(this.l+=i.length)}if(this.ondata(s,!1),u(this.s.w,0,s.length),this.s.w.set(s,this.s.w.length-s.length),this.s.l){var o=r.subarray(this.s.b);return this.s=4*this.s.c,void this.push(o,e)}}}else e&&f(5)},r}();_e.Decompress=I;return _e});
/* Reconstruct the original D01 centreline clips, PCG64 hair roots and fibre banks. */
(() => {
  'use strict';
  const controls=[[-.5,-.39,-.08],[-.36,-.43,.13],[-.14,-.22,.29],[-.29,.2,.06],[-.28,.51,-.13],[0,.63,-.18],[.28,.51,-.13],[.29,.2,.06],[.14,-.22,.29],[.36,-.43,.13],[.5,-.39,-.08]];
  const f=Math.fround, pi=Math.PI;
  function curve(x) {
    const t=x*10,i=Math.min(9,Math.floor(t)),q=t-i;
    const a=controls[Math.max(i-1,0)],b=controls[i],c=controls[i+1],d=controls[Math.min(10,i+2)];
    return b.map((v,j)=>.5*(2*v+(-a[j]+c[j])*q+(2*a[j]-5*v+4*c[j]-d[j])*q*q+(-a[j]+3*v-3*c[j]+d[j])*q*q*q));
  }
  function hash(x) {
    let a=Math.imul(x^4291,73244475);
    a=Math.imul(a^(a>>>16),73244475);
    return ((a^(a>>>16))>>>0)/4294967296;
  }
  const chartKey='yarn-chart-faces.json';
  function chartData(deps) {return JSON.parse(new TextDecoder().decode(deps[chartKey])).faces;}
  // A fixed face ordering preserves the reference spatial index's tie order
  // when a needle step crosses two triangles. No per-segment address is stored.
  function enumerateNeedles(meta,bytes,shape,tris,panels) {
    const n=meta.count, nf=panels.length, sorted=new Float64Array(n);
    const order=new Uint16Array(nf);
    for(let rank=0;rank<nf;rank++)order[rank]=bytes[rank]+256*bytes[nf+rank];
    let at=0;
    for(let rank=0;rank<nf;rank++){
      const face=order[rank], i=face*7;
      const x0=tris[i],y0=tris[i+1],x1=tris[i+2],y1=tris[i+3],x2=tris[i+4],y2=tris[i+5],den=tris[i+6];
      const {pitch,stretch}=meta;
      const minX=Math.min(x0,x1,x2)/pitch,maxX=Math.max(x0,x1,x2)/pitch;
      const minY=Math.min(y0,y1,y2)/(pitch*stretch),maxY=Math.max(y0,y1,y2)/(pitch*stretch);
      for(let j=0;j<40;j++) {
        const p=shape[j],q=shape[j+1];
        const xMin=Math.ceil(minX-Math.max(p[0],q[0])-.5-1e-9),xMax=Math.floor(maxX-Math.min(p[0],q[0])-.5+1e-9);
        const yMin=Math.ceil((minY-Math.max(p[1],q[1]))*2-1e-9),yMax=Math.floor((maxY-Math.min(p[1],q[1]))*2+1e-9);
        for(let row=yMin;row<=yMax;row++){
          const ay=(p[1]+row*.5)*stretch*pitch,by=(q[1]+row*.5)*stretch*pitch;
          for(let col=xMin;col<=xMax;col++){
            const ax=(p[0]+(col+.5))*pitch,bx=(q[0]+(col+.5))*pitch;
            const u=((y1-y2)*(ax-x2)+(x2-x1)*(ay-y2))/den,v=((y2-y0)*(ax-x2)+(x0-x2)*(ay-y2))/den,w=1-u-v;
            const ub=((y1-y2)*(bx-x2)+(x2-x1)*(by-y2))/den,vb=((y2-y0)*(bx-x2)+(x0-x2)*(by-y2))/den,wb=1-ub-vb;
            if((u<0&&ub<0)||(v<0&&vb<0)||(w<0&&wb<0))continue;
            const du=ub-u,dv=vb-v,dw=wb-w;let lo=0,hi=1;
            if(du>1e-12)lo=Math.max(lo,-u/du);else if(du< -1e-12)hi=Math.min(hi,-u/du);
            if(dv>1e-12)lo=Math.max(lo,-v/dv);else if(dv< -1e-12)hi=Math.min(hi,-v/dv);
            if(dw>1e-12)lo=Math.max(lo,-w/dw);else if(dw< -1e-12)hi=Math.min(hi,-w/dw);
            if(hi-lo>1e-7)sorted[at++]=(((panels[face]*512+row+128)*256+col+128)*40+j)*8192+rank;
          }
        }
      }
    }
    if(at!==n)throw Error('Yarn clip count '+at+' expected '+n);
    return {sorted:sorted.sort(),order};
  }

  function yarn(meta,bytes,deps) {
    const {count:n,pitch,stretch,loft}=meta;
    const records=chartData(deps), tris=new Float64Array(records.length*7),panels=new Uint8Array(records.length);
    for(const {face,uv,panel} of records) {
      const [a,b,c]=uv, off=face*7;
      tris.set([a[0],a[1],b[0],b[1],c[0],c[1],(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])],off);
      panels[face]=panel;
    }
    const shape=Array.from({length:41},(_,j)=>curve(Math.min(j*.025,1-1e-12)));
    const data=new Float32Array(n*12);
    const addresses=meta.proceduralOrder?enumerateNeedles(meta,bytes,shape,tris,panels):null;
    let face=0,col=0,row=0,step=0;
    for(let s=0;s<n;s++){
      if(addresses) {
        let key=addresses.sorted[s];
        face=addresses.order[key%8192];key=Math.floor(key/8192);
        step=key%40;key=Math.floor(key/40);
        col=key%256-128;row=Math.floor(key/256)%512-128;
      } else {
        face=(face+bytes[s]+256*bytes[n+s])&65535;
        col=(col+bytes[2*n+s])<<24>>24;
        row=(row+bytes[3*n+s]+256*bytes[4*n+s])<<16>>16;
        step=(step+bytes[5*n+s]+1)&255;
      }
      const p=shape[step],q=shape[step+1],i=face*7;
      const x0=tris[i],y0=tris[i+1],x1=tris[i+2],y1=tris[i+3],x2=tris[i+4],y2=tris[i+5],den=tris[i+6];
      const ax=(p[0]+(col+.5))*pitch,ay=(p[1]+row*.5)*stretch*pitch,az=p[2]*loft*pitch;
      const bx=(q[0]+(col+.5))*pitch,by=(q[1]+row*.5)*stretch*pitch,bz=q[2]*loft*pitch;
      const u=((y1-y2)*(ax-x2)+(x2-x1)*(ay-y2))/den,v=((y2-y0)*(ax-x2)+(x0-x2)*(ay-y2))/den,w=1-u-v;
      const u1=((y1-y2)*(bx-x2)+(x2-x1)*(by-y2))/den,v1=((y2-y0)*(bx-x2)+(x0-x2)*(by-y2))/den;
      const du=u1-u,dv=v1-v,dw=(1-u1-v1)-w;
      let lo=0,hi=1;
      if(du>1e-12)lo=Math.max(lo,-u/du);else if(du< -1e-12)hi=Math.min(hi,-u/du);
      if(dv>1e-12)lo=Math.max(lo,-v/dv);else if(dv< -1e-12)hi=Math.min(hi,-v/dv);
      if(dw>1e-12)lo=Math.max(lo,-w/dw);else if(dw< -1e-12)hi=Math.min(hi,-w/dw);
      let o=s*12;
      data[o++]=face;data[o++]=v+dv*lo;data[o++]=w+dw*lo;data[o++]=az+(bz-az)*lo;
      data[o++]=v+dv*hi;data[o++]=w+dw*hi;data[o++]=az+(bz-az)*hi;
      data[o++]=col;data[o++]=row;data[o++]=step/40+lo/40;data[o++]=step/40+hi/40;data[o]=panels[face];
    }
    return data;
  }
  const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,v)=>a.map(x=>x*v);
  const norm=a=>mul(a,1/Math.max(1e-12,Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function r07Template(id,rc,data,o) {
    const h=k=>hash(id*k),theta=hash(id*7+1)*2*pi;
    const y=Math.cos(theta),z=Math.abs(Math.sin(theta)),q=.3+.5*h(23);
    const drift=norm([(h(41)-.5)*1.35,y*q,z*q]),bend=[0,(h(19)-.5)*1.25,(h(37)-.45)*.7];
    const curl=norm([.0001,(h(79)-.5)+.0001,(h(83)-.5)+.0001]);
    const len=rc.hairLength*(.3+.7*h(31)**1.2)*(h(29)>.985?1.7:1);
    for(let j=0;j<9;j++){
      const u=j/8,a=len*u*.95,b=len*u*u*rc.curl,c=len*.1*rc.curl*Math.sin(pi*(1.4+1.2*h(73))*u)*Math.sin(pi*u);
      for(let k=0;k<3;k++) data[o+j*4+k]=drift[k]*a+bend[k]*b+curl[k]*c;
    }
  }
  function p02Template(id,data,o) {
    const h=k=>hash(id*k),at=hash(id*13+4),theta=hash(id*7+1)*2*pi;
    const wrap=v=>v<0?v+1:v>=1?v-1:v;
    const p=curve(wrap(at+.0005)),q=curve(wrap(at-.0005));
    const t=norm(p.map((v,i)=>v-q[i])),b=norm(cross(t,[0,0,1]).map(x=>x+1e-12)),w=norm(cross(b,t));
    const n=norm(add(mul(b,Math.cos(theta)),mul(w,Math.sin(theta))));
    const zz=h(31),len=h(29)>.991?3.2+2.5*zz:h(29)>.93?1.6+1.5*zz:1.2+2.5*zz**1.2;
    const strand=mul(norm(add(mul(t,(h(41)-.5)*1.35),mul(n,.3+.5*h(23)))),len);
    const bend=add(mul(b,(h(19)-.5)*len*1.25),mul(w,(h(37)-.45)*len*.7));
    const axis=norm(add(mul(b,h(79)-.5),mul(w,h(83)-.5)));
    for(let j=0;j<9;j++){
      const u=j/8,g=.12*len*Math.sin(pi*(1.4+1.2*h(73))*u)*Math.sin(pi*u);
      for(let k=0;k<3;k++)data[o+j*4+k]=.95*(strand[k]*u+bend[k]*u*u+axis[k]*g);
      data[o+j*4+3]=1;
    }
  }
  function templates(meta,bytes){
    const bank=new Float32Array(512*32*9*4);
    for(let i=0;i<512*32;i++){
      if(meta.recipe)r07Template(i+meta.recipe.seed*391,meta.recipe,bank,i*36);
      else p02Template(Math.floor(i/32)*997+(bytes[i]+256*bytes[i+512*32]),bank,i*36);
    }
    return bank;
  }
  // NumPy's PCG64 XSL-RR advances before output. Its 32-bit bounded
  // draws consume the lower and upper words in alternating order.
  function rng(info) {
    const m=0x2360ed051fc65da44385df649fccf645n, mask=(1n<<64n)-1n;
    let state=BigInt(info.state),inc=BigInt(info.inc),spare=info.has_uint32?info.uinteger:null;
    function next(){
      state=BigInt.asUintN(128,state*m+inc);
      const x=((state>>64n)^state)&mask,r=state>>122n;
      return ((x>>r)|(x<<((64n-r)&63n)))&mask;
    }
    return {double:()=>Number(next()>>11n)*2**-53,uint:()=>{
      if(spare!==null){const value=spare;spare=null;return value;}
      const v=next();spare=Number(v>>32n);return Number(v&0xffffffffn);
    }};
  }
  function cdf(seg,rest,chart,total) {
    const faces=new Uint32Array(chart.length*3);
    for(const rec of chart)faces.set(rec.ids,rec.face*3);
    const cumul=new Float64Array(seg.length/12);let sum=0;
    for(let i=0;i<cumul.length;i++){
      const o=i*12,fi=seg[o]*3,ia=faces[fi]*3,ib=faces[fi+1]*3,ic=faces[fi+2]*3;
      const a=seg[o+1],b=seg[o+2],c=seg[o+4],d=seg[o+5],w=f(f(1-a)-b),z=f(f(1-c)-d);
      let ds=0;
      for(let k=0;k<3;k++){
        const p=f(f(f(rest[ia+k]*w)+f(rest[ib+k]*a))+f(rest[ic+k]*b));
        const q=f(f(f(rest[ia+k]*z)+f(rest[ib+k]*c))+f(rest[ic+k]*d));
        const dx=f(p-q);ds=f(ds+f(dx*dx));
      }
      const dz=f(f(seg[o+6]-seg[o+3])*f(.001)),len=Math.max(f(1e-9),f(Math.sqrt(f(ds+f(dz*dz)))));
      sum+=f(len/total);cumul[i]=sum;
    }
    for(let i=0;i<cumul.length;i++)cumul[i]/=sum;
    return cumul;
  }
  function noise3(x,y,z) {
    const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),smooth=v=>v*v*(3-2*v);
    const fx=smooth(x-a),fy=smooth(y-b),fz=smooth(z-c);let out=0;
    for(let i=0;i<=1;i++)for(let j=0;j<=1;j++)for(let k=0;k<=1;k++)
      out+=hash(Math.imul(a+i,1597334677)^Math.imul(b+j,3812015801)^Math.imul(c+k,2798796415))*(i?fx:1-fx)*(j?fy:1-fy)*(k?fz:1-fz);
    return out;
  }
  const clamp=v=>Math.min(1,Math.max(0,v)),fract=v=>v-Math.floor(v),mod=(v,d)=>v-Math.floor(v/d)*d;
  function roots(meta,deps) {
    const typed=b=>b.byteOffset%4===0 ? new Float32Array(b.buffer,b.byteOffset,b.byteLength/4) : new Float32Array(b.slice().buffer);
    const seg=typed(deps[meta.dependencies[0]]),rest=typed(deps['material-rest.f32']);
    const cumul=cdf(seg,rest,chartData(deps),meta.total), rc=meta.recipe;
    const [pick,tGen,needle,bank,angle]=meta.states.map(rng);
    const output=new Float32Array(meta.count*8);
    for(let i=0;i<meta.count;i++){
      const u=pick.double(),t=tGen.double();let l=0,r=cumul.length;
      while(l<r){const mid=(l+r)>>>1;if(u<cumul[mid])r=mid;else l=mid+1;}
      const j=l*12,k=i*8,lerp=(a,b)=>seg[j+a]*(1-t)+seg[j+b]*t;
      output[k]=seg[j];output[k+1]=lerp(1,4);output[k+2]=lerp(2,5);
      output[k+3]=rc?Math.max(0,lerp(3,6)+rc.pitch*.18*rc.loft+rc.radius*1.75):lerp(3,6)+3+1.25;
      output[k+4]=needle.uint()>>>23;output[k+5]=bank.uint()>>>27;output[k+6]=angle.double()*2*pi;
      const col=seg[j+7],row=seg[j+8];
      if(!rc){
        const x=Math.floor(f(f(f(col+.5)*f(11.6))/12)), y=Math.floor(f(f(f(row+.5)*f(5.8))/6));
        const sx=mod(x,16)-7.5,sy=mod(y,14)-6.5,band=Math.floor(mod(y,42)/14);
        const snow=((Math.abs(sx)<=.6||Math.abs(sy)<=.6)&&Math.max(Math.abs(sx),Math.abs(sy))<=5.6)||Math.abs(Math.abs(sx)+Math.abs(sy)-5)<1.15;
        output[k+7]=band===0?Number(snow):band===1?Number(mod(y,14)>=11):Math.abs(mod(x+y,4)-1.5)<.6?.6:0;
      }else{
        const uv=col+seg[j+9]*(1-t)+seg[j+10]*t,q=f(row/rc.patternScale);let v=0;
        if(rc.pattern===1) v=Number(fract(q*.5)>=.5);
        if(rc.pattern===3){const d=Math.abs(fract(uv/rc.patternScale*.5)-.5)+Math.abs(fract(q*.25)-.5);const h=clamp((d-.43)/.06);v=h*h*(3-2*h);}
        if(rc.pattern===4){const h=clamp((noise3(uv*.7,f(row*f(.7)),rc.seed*.01)-.25)/.5);v=h*h*(3-2*h);}
        output[k+7]=v;
      }
    }
    return output;
  }
  function decode(kind,meta,bytes,deps={}) {
    let out;
    if(kind==='needle-address-v1')out=yarn(meta,bytes,deps);
    else if(kind==='strand-bank-v1')out=templates(meta,bytes);
    else if(kind==='strand-roots-v1')out=roots(meta,deps);
    else throw Error('Unknown yarn transform '+kind);
    // Only original float words that diverge from the predictor are stored.
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),words=new Uint32Array(out.buffer);
    let offset=meta.payloadBytes,index=0;
    while(offset<bytes.length){
      let shift=0,v=0,b;
      do {b=bytes[offset++];v+=(b&127)*2**shift;shift+=7;}while(b&128);
      index+=v;words[index]=view.getUint32(offset,true);offset+=4;
    }
    return new Uint8Array(out.buffer);
  }
  globalThis.D01Yarn={decode};
})();
;
/* The P02 orthographic footprint uses the source build-snow-footprint algorithm
 * and p02-motif definitions. It is generated only when this surface is requested.
 */
(() => {
const motifPeriod=mode=>mode===4?[64,64]:mode===5?[116,128]:mode===6?[192,252]:[26,13];
function motifAt(mode,x,y){
 if(mode===4)return[(y%32+32)%32/32>=.48&&(y%32+32)%32/32<.98?1:0,0,.5];
 if(mode===5){const qx=x/58,qy=y/64,fx=(qx%1+1)%1-.5,fy=(qy%1+1)%1-.5,inside=Math.abs(fx)+Math.abs(fy)<.43,check=((Math.floor(qx)+Math.floor(qy))%2+2)%2;return[inside&&!check?1:0,inside&&check?1:0,.5];}
 if(mode===6){const cx=Math.floor(x/12),cy=Math.floor(y/6),band=Math.floor(cy/14)%3,sx=(cx%16+16)%16-7.5,sy=(cy%14+14)%14-6.5,cross=(Math.abs(sx)<=.6?1:0)+(Math.abs(sy)<=.6?1:0),diamond=Math.abs(Math.abs(sx)+Math.abs(sy)-5)<1.15?1:0,snow=Math.min(1,cross*(Math.max(Math.abs(sx),Math.abs(sy))<=5.6?1:0)+diamond),dots=Math.abs(((cx+cy)%4+4)%4-1.5)<.6?1:0;return[band===0?snow:band===1?(cy%14>=11?1:0):dots*.6,0,.5];}
 const a=Math.cos(x/26*Math.PI*2),b=Math.cos(y/13*Math.PI*2),height=mode===1?a:mode===2?a*b:(a+b)*.5;return[0,0,.5+.5*height];
}

function snowFootprint(meta,deps){
const chart=JSON.parse(new TextDecoder().decode(deps['yarn-chart-faces.json']));
const yarn=deps['p02-yarn-segments.f32.gz'];
const buffer=yarn.byteOffset%4===0?yarn:new Uint8Array(yarn);
const s=new Float32Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/4);
const pixelsPerMM=2.3, pad=4, pitch=meta.pitchMM, radius=meta.yarnRadiusMM;
const all=chart.faces.flatMap(f=>f.uv), axes=[0,1];
const low=axes.map(k=>Math.floor(Math.min(...all.map(p=>p[k]))-pad));
const size=axes.map(k=>Math.ceil((Math.max(...all.map(p=>p[k]))+pad-low[k])*pixelsPerMM));
const [w,h]=size,raw=new Uint8Array(w*h*4),depth=new Float32Array(w*h);
const [mw,mh]=motifPeriod(6),mod=(v,n)=>((v%n)+n)%n;
const dyeCache=new Map();
function dye(cx,cy) {
  const key=cx+cy*65536;
  if(!dyeCache.has(key)){
    const x=mod((cx+.5)*pitch,mw),y=mod((cy+.5)*pitch*.5,mh);
    dyeCache.set(key,Math.round(255*motifAt(6,x,y)[0]));
  }
  return dyeCache.get(key);
}
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;
  raw[i]=dye(Math.floor((low[0]+(x+.5)/pixelsPerMM)/pitch),Math.floor((low[1]+(y+.5)/pixelsPerMM)/(pitch*.5)));
  raw[i+1]=128;raw[i+2]=128;raw[i+3]=255;
}
for(let off=0;off<s.length;off+=12) {
  const [a,b,c]=chart.faces[s[off]].uv;
  const axis=(k,p,q)=>a[k]+(b[k]-a[k])*p+(c[k]-a[k])*q;
  const x0=axis(0,s[off+1],s[off+2]),y0=axis(1,s[off+1],s[off+2]),z0=s[off+3]+3;
  const x1=axis(0,s[off+4],s[off+5]),y1=axis(1,s[off+4],s[off+5]),z1=s[off+6]+3;
  const dx=x1-x0,dy=y1-y0,dz=z1-z0,xy=dx*dx+dy*dy;
  if(xy<1.e-10)continue;
  const color=dye(s[off+7],s[off+8]),len=xy+dz*dz;
  const left=Math.max(0,Math.floor((Math.min(x0,x1)-radius-low[0])*pixelsPerMM));
  const right=Math.min(w-1,Math.ceil((Math.max(x0,x1)+radius-low[0])*pixelsPerMM));
  const bottom=Math.max(0,Math.floor((Math.min(y0,y1)-radius-low[1])*pixelsPerMM));
  const top=Math.min(h-1,Math.ceil((Math.max(y0,y1)+radius-low[1])*pixelsPerMM));
  for(let y=bottom;y<=top;y++)for(let x=left;x<=right;x++){
    const px=low[0]+(x+.5)/pixelsPerMM-x0,py=low[1]+(y+.5)/pixelsPerMM-y0;
    const t=(px*dx+py*dy)/xy,perp=(px*dy-py*dx)**2/xy;
    if(perp>radius*radius)continue;
    const rise=Math.sqrt((radius*radius-perp)*len/xy), z=t*dz+rise;
    const along=(px*dx+py*dy+z*dz)/len;
    if(along<0||along>1)continue;
    const ix=y*w+x;
    if(z0+z<=depth[ix])continue;
    depth[ix]=z0+z;const k=ix*4;
    raw[k]=color;
    raw[k+1]=Math.round(127.5+127.5*(px-along*dx)/radius);
    raw[k+2]=Math.round(127.5+127.5*(py-along*dy)/radius);
    raw[k+3]=Math.round(255*Math.max(0,(z-along*dz)/radius));
  }
}

return raw;
}
// Unit widths of the original NumPy PCG64 standard-normal Ziggurat bins.
const zigWeights=[8.683627060801306e-16, 4.779330175727737e-17, 6.354352417405262e-17, 7.454870481247696e-17, 8.3293668157931e-17, 9.068060405059482e-17, 9.714860076567762e-17, 1.0294750314241019e-16, 1.0823430288447684e-16, 1.131147019610903e-16, 1.176635945702292e-16, 1.2193617278714363e-16, 1.2597439914637093e-16, 1.2981099886264032e-16, 1.3347203736824123e-16, 1.3697864842571203e-16, 1.4034823001242382e-16, 1.4359529452056943e-16, 1.4673208742364422e-16, 1.4976904668391037e-16, 1.5271515003596198e-16, 1.5557818169460764e-16, 1.5836494009290885e-16, 1.6108140175274928e-16, 1.6373285203969853e-16, 1.6632399058420835e-16, 1.6885901708676596e-16, 1.713417017655966e-16, 1.737754436586486e-16, 1.7616331923000996e-16, 1.7850812316976727e-16, 1.8081240285799152e-16, 1.830784876482675e-16, 1.853085138861802e-16, 1.8750444639373882e-16, 1.896680970077476e-16, 1.918011406483862e-16, 1.9390512930625104e-16, 1.9598150426628824e-16, 1.9803160683128174e-16, 2.000566877627333e-16, 2.0205791562071654e-16, 2.0403638415480212e-16, 2.0599311887403706e-16, 2.079290829041402e-16, 2.0984518222370352e-16, 2.1174227035760342e-16, 2.1362115259449868e-16, 2.1548258978581458e-16, 2.1732730177564367e-16, 2.191559705042727e-16, 2.2096924282235318e-16, 2.2276773304789553e-16, 2.2455202529414355e-16, 2.263226755928568e-16, 2.280802138345017e-16, 2.2982514554424684e-16, 2.3155795351040804e-16, 2.3327909928004356e-16, 2.3498902453470955e-16, 2.3668815235791604e-16, 2.3837688840454243e-16, 2.4005562198135063e-16, 2.4172472704675025e-16, 2.433845631371103e-16, 2.4503547622614954e-16, 2.466777995232705e-16, 2.4831185421610877e-16, 2.4993795016204524e-16, 2.515563865329658e-16, 2.5316745241713583e-16, 2.547714273816944e-16, 2.563685819989397e-16, 2.579591783392867e-16, 2.5954347043351707e-16, 2.6112170470670194e-16, 2.6269412038597256e-16, 2.6426094988411895e-16, 2.658224191608307e-16, 2.6737874806323633e-16, 2.689301506472616e-16, 2.704768354811995e-16, 2.720190059327732e-16, 2.735568604408679e-16, 2.7509059277301666e-16, 2.7662039226963903e-16, 2.781464440759544e-16, 2.79668929362423e-16, 2.8118802553450207e-16, 2.827039064324479e-16, 2.842167425218406e-16, 2.8572670107546015e-16, 2.87233946347098e-16, 2.887386397378482e-16, 2.9024093995538423e-16, 2.9174100316669455e-16, 2.9323898314471816e-16, 2.947350314092935e-16, 2.9622929736280665e-16, 2.977219284209029e-16, 2.992130701386013e-16, 3.007028663321331e-16, 3.0219145919680615e-16, 3.036789894211802e-16, 3.051655962978219e-16, 3.0665141783089545e-16, 3.081365908408297e-16, 3.0962125106629225e-16, 3.111055332636893e-16, 3.125895713043999e-16, 3.140734982699446e-16, 3.1555744654528006e-16, 3.1704154791040285e-16, 3.1852593363044065e-16, 3.2001073454440114e-16, 3.214960811527447e-16, 3.2298210370394156e-16, 3.244689322801698e-16, 3.2595669688230784e-16, 3.2744552751437067e-16, 3.2893555426753697e-16, 3.3042690740391284e-16, 3.3191971744017523e-16, 3.3341411523123725e-16, 3.3491023205407785e-16, 3.364081996918765e-16, 3.37908150518595e-16, 3.394102175841489e-16, 3.409145347003126e-16, 3.424212365275018e-16, 3.4393045866258313e-16, 3.454423377278584e-16, 3.4695701146137835e-16, 3.4847461880874137e-16, 3.499953000165381e-16, 3.5151919672760744e-16, 3.53046452078274e-16, 3.5457721079774357e-16, 3.5611161930983884e-16, 3.5764982583726505e-16, 3.59191980508603e-16, 3.6073823546823514e-16, 3.6228874498941915e-16, 3.6384366559073444e-16, 3.65403156156137e-16, 3.669673780588701e-16, 3.685364952894914e-16, 3.7011067458828983e-16, 3.716900855823823e-16, 3.7327490092779435e-16, 3.7486529645684887e-16, 3.7646145133120287e-16, 3.7806354820089604e-16, 3.7967177336979443e-16, 3.8128631696783774e-16, 3.829073731305243e-16, 3.8453514018609596e-16, 3.8616982085091493e-16, 3.878116224335587e-16, 3.894607570481926e-16, 3.9111744183782054e-16, 3.9278189920805415e-16, 3.944543570720877e-16, 3.9613504910761354e-16, 3.9782421502646826e-16, 3.995221008578565e-16, 4.012289592460629e-16, 4.029450497636328e-16, 4.04670639241075e-16, 4.0640600211422504e-16, 4.0815142079049387e-16, 4.0990718603532664e-16, 4.1167359738030257e-16, 4.134509635544236e-16, 4.1523960294026883e-16, 4.170398440568316e-16, 4.1885202607101123e-16, 4.206764993399015e-16, 4.2251362598620494e-16, 4.243637805093078e-16, 4.262273504347798e-16, 4.2810473700531167e-16, 4.2999635591638323e-16, 4.3190263810026294e-16, 4.338240305622791e-16, 4.357609972736849e-16, 4.3771402012585875e-16, 4.3968359995105214e-16, 4.4167025761542035e-16, 4.4367453519065673e-16, 4.456969972112043e-16, 4.477382320247534e-16, 4.49798853244555e-16, 4.518795013130059e-16, 4.539808451870034e-16, 4.561035841567422e-16, 4.582484498109567e-16, 4.604162081631153e-16, 4.626076619547846e-16, 4.648236531543207e-16, 4.670650656712631e-16, 4.693328283093329e-16, 4.716279179838351e-16, 4.739513632325867e-16, 4.763042480533137e-16, 4.786877161048723e-16, 4.811029753147417e-16, 4.835513029411525e-16, 4.860340511450812e-16, 4.885526531353603e-16, 4.91108629959527e-16, 4.937035980240335e-16, 4.963392774403987e-16, 4.990175013091822e-16, 5.017402260718089e-16, 5.045095430818727e-16, 5.073276915733542e-16, 5.101970732341562e-16, 5.131202686306784e-16, 5.161000557743228e-16, 5.191394311757699e-16, 5.222416338000234e-16, 5.254101724177597e-16, 5.286488569504945e-16, 5.3196183453384e-16, 5.353536311816497e-16, 5.388292001334053e-16, 5.423939782201712e-16, 5.46053951907478e-16, 5.498157350892814e-16, 5.536866612467876e-16, 5.576748932926576e-16, 5.617895553555417e-16, 5.660408920082422e-16, 5.704404621291389e-16, 5.750013768919895e-16, 5.797385945724594e-16, 5.846692893455479e-16, 5.898133176477899e-16, 5.951938149641444e-16, 6.008379696271908e-16, 6.067780409333449e-16, 6.130527208725282e-16, 6.197089894581626e-16, 6.268046963301284e-16, 6.344122407127506e-16, 6.426239659548055e-16, 6.515603317344994e-16, 6.613827885097664e-16, 6.723150462505587e-16, 6.846803417564259e-16, 6.98971833638762e-16, 7.159994934830664e-16, 7.372424301798799e-16, 7.658936370805573e-16, 8.113849337656484e-16];
  function whiteNoise(state,n,table) {
    const mult=0x2360ed051fc65da44385df649fccf645n;
    let current=BigInt(state.state),inc=BigInt(state.inc);
    function next() {
      current=BigInt.asUintN(128,current*mult+inc);
      const x=BigInt.asUintN(64,(current>>64n)^current),rot=current>>122n;
      return BigInt.asUintN(64,(x>>rot)|(x<<((64n-rot)&63n)));
    }
    const unit=()=>Number(next()>>11n)*2**-53, mask=(1n<<52n)-1n,scale=2**52;
    const density=table.map((w,i)=>i===0?1:Math.exp(-.5*(scale*w)**2)),tail=table[255]*scale;
    const cutoff=table.map((w,i)=>i===1?0:Math.floor(table[i===0?255:i-1]/w*scale));
    function normal(){
      for(;;){
        const r=next(), i=Number(r&255n), negative=Boolean(r&256n), mag=Number((r>>9n)&mask);
        const value=(negative?-mag:mag)*table[i];
        if(mag<cutoff[i])return value;
        if(i===0){
          let x,y;
          do{x=-Math.log1p(-unit())/tail;y=-Math.log1p(-unit());}while(y+y<=x*x);
          return ((mag>>>8)&1)?-tail-x:tail+x;
        }
        if((density[i-1]-density[i])*unit()+density[i]<Math.exp(-.5*value*value))return value;
      }
    }
    const out=new Float64Array(n);
    for(let i=0;i<n;i++)out[i]=normal();
    return out;
  }
  function fft128(real,imag,base,step,inverse) {
    for(let i=1,j=0;i<128;i++){
      let bit=64;
      for(;j&bit;bit>>=1)j^=bit;
      j^=bit;
      if(i<j){
        const a=base+i*step,b=base+j*step;
        [real[a],real[b]]=[real[b],real[a]];[imag[a],imag[b]]=[imag[b],imag[a]];
      }
    }
    for(let size=2;size<=128;size*=2){
      const half=size/2,theta=(inverse?2:-2)*Math.PI/size,wr=Math.cos(theta),wi=Math.sin(theta);
      for(let chunk=0;chunk<128;chunk+=size){
        let ur=1,ui=0;
        for(let j=0;j<half;j++){
          const a=base+(chunk+j)*step,b=a+half*step;
          const r=real[b]*ur-imag[b]*ui,i=real[b]*ui+imag[b]*ur;
          real[b]=real[a]-r;imag[b]=imag[a]-i;real[a]+=r;imag[a]+=i;
          const nextR=ur*wr-ui*wi;ui=ur*wi+ui*wr;ur=nextR;
        }
      }
    }
  }
  function fft2(r,i,offset,inv) {
    for(let j=0;j<128;j++)fft128(r,i,offset+j*128,1,inv);
    for(let j=0;j<128;j++)fft128(r,i,offset+j,128,inv);
  }
  function volume(meta,bytes) {
    const size=128*128,channels=3,depth=16,n=size*channels*depth;
    const side=meta.kernelSide, mid=side>>1,coeffBytes=(meta.coefficients??9*side**2)*2;
    const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const kernelRe=new Float64Array(size*9),kernelIm=new Float64Array(size*9);
    let read=0;
    function store(x,y,k,value) {kernelRe[k*size+((x-mid+128)%128)*128+(y-mid+128)%128]=value*meta.scales[k];}
    for(let x=0;x<side;x++)for(let y=0;y<side;y++)for(let k=0;k<9;k++){
      const rx=(2*mid-x+side)%side,ry=(2*mid-y+side)%side,rk=(k%3)*3+Math.floor(k/3);
      if(meta.reciprocal && (x*side+y)*9+k>(rx*side+ry)*9+rk)continue;
      const v=data.getInt16(read,true);read+=2;store(x,y,k,v);
      if(meta.reciprocal)store(rx,ry,rk,v);
    }
    for(let k=0;k<9;k++)fft2(kernelRe,kernelIm,k*size,false);
    const w=whiteNoise(meta.state,n,zigWeights);
    const re=new Float64Array(size*3),im=new Float64Array(size*3),out=new Uint8Array(n),g=meta.gaussian;
    for(let z=0;z<depth;z++){
      im.fill(0);
      for(let p=0;p<size;p++)for(let c=0;c<3;c++){
        let v=0;
        for(let j=0;j<g.length;j++)v+=g[j]*w[(((z+j-(g.length>>1)+16)%16)*size+p)*3+c];
        re[c*size+p]=v;
      }
      for(let c=0;c<3;c++)fft2(re,im,c*size,false);
      for(let p=0;p<size;p++){
        const a=re[p],b=im[p],d=re[size+p],e=im[size+p],h=re[2*size+p],j=im[2*size+p];
        for(let c=0;c<3;c++){
          const k=c*size+p,u=k+3*size,v=k+6*size;
          re[c*size+p]=a*kernelRe[k]-b*kernelIm[k]+d*kernelRe[u]-e*kernelIm[u]+h*kernelRe[v]-j*kernelIm[v];
          im[c*size+p]=a*kernelIm[k]+b*kernelRe[k]+d*kernelIm[u]+e*kernelRe[u]+h*kernelIm[v]+j*kernelRe[v];
        }
      }
      for(let c=0;c<3;c++)fft2(re,im,c*size,true);
      for(let p=0;p<size;p++)for(let c=0;c<3;c++){
        const i=(z*size+p)*3+c,v=Math.floor(re[c*size+p]/size+meta.offset[c]+.5);
        out[i]=(Math.max(0,Math.min(255,v))+bytes[coeffBytes+i])&255;
      }
    }
    return out;
  }

globalThis.D01Textile={decode(kind,meta,bytes,deps) {
 if(kind==='textile-spectrum-v1')return volume(meta,bytes);
 if(kind==='snow-footprint-v1')return snowFootprint(meta,deps);
 throw Error('Unknown textile transform '+kind);
}};
})();
;
/* R8 outgoing angular table from the original R4 controls. Matches build-angular-cache-r8.py. */
(() => {
  function basis(sample, count, controls, periodic) {
    const q=(periodic ? sample/count : sample*(1/(count-1)))*controls-.5;
    const base=Math.floor(q), t=q-base, s=1-t, t2=t*t, t3=t2*t;
    const weights=[s*s*s/6,(3*t3-6*t2+4)/6,(-3*t3+3*t2+3*t+1)/6,t3/6];
    const indices=weights.map((_,j)=> periodic ? (base+j-1+controls)%controls : Math.min(controls-1,Math.max(0,base+j-1)));
    return {indices,weights};
  }
  function interpolate(control, corrections) {
    if(control.length!==192*8*24*4 || corrections.byteLength%8)throw Error('Invalid R8 source or correction table');
    const xs=Array.from({length:192},(_,i)=>basis(i,192,24,true));
    const ys=Array.from({length:64},(_,i)=>basis(i,64,8,false));
    const horizontal=new Float64Array(8*192*4), output=new Float32Array(192*64*192*4);
    for(let incident=0;incident<192;incident++){
      for(let row=0;row<8;row++){
        const base=(incident*8+row)*24*4;
        for(let x=0;x<192;x++){
          const {indices,weights}=xs[x], off=(row*192+x)*4;
          for(let channel=0;channel<4;channel++){
            let sum=0;
            for(let j=0;j<4;j++)sum+=control[base+indices[j]*4+channel]*weights[j];
            horizontal[off+channel]=sum;
          }
        }
      }
      for(let y=0;y<64;y++){
        const {indices,weights}=ys[y], off=(incident*64+y)*192*4;
        for(let lane=0;lane<192*4;lane++){
          let sum=0;
          for(let j=0;j<4;j++)sum+=horizontal[indices[j]*192*4+lane]*weights[j];
          output[off+lane]=sum;
        }
      }
    }
    const words=new Uint32Array(output.buffer);
    const patches=new DataView(corrections.buffer,corrections.byteOffset,corrections.byteLength);
    for(let i=0;i<patches.byteLength;i+=8){
      const index=patches.getUint32(i,true);
      if(index>=words.length)throw Error('Invalid R8 correction offset');
      words[index]=patches.getUint32(i+4,true);
    }
    return new Uint8Array(output.buffer);
  }
  async function unpackPlanes(meta,data,deps) {
    const lanes=meta.layout==='alpha-one'?3:4;
    const n=meta.layout==='reciprocal'?192*193/2:meta.count;
    if(data.byteLength!==n*lanes*4) throw Error('Invalid optical table size');
    const words=new Uint32Array(n*4), outputBytes=new Uint8Array(words.buffer);
    for(let b=0;b<lanes*4;b++){
      const base=b*n;
      for(let i=0;i<n;i++)outputBytes[i*16+b]=data[base+i];
    }
    for(let i=0;i<n*4;i+=4){
      if(meta.channels){words[i+1]+=words[i];words[i+2]+=words[i+1];}
      if(lanes===3)words[i+3]=0x3f800000;
    }
    if(meta.ref){
      const resource=deps[meta.ref];
      const reference=new Uint32Array(resource.buffer,resource.byteOffset,resource.byteLength/4);
      if(reference.length!==words.length)throw Error('Optical dye grid dimensions');
      for(let i=0;i<words.length;i++)words[i]+=reference[i];
    }
    if(meta.layout==='reciprocal'){
      const full=new Uint32Array(meta.count*4);
      let k=0;
      for(let i=0;i<192;i++)for(let j=i;j<192;j++)for(let c=0;c<4;c++){
        full[(i*192+j)*4+c]=full[(j*192+i)*4+c]=words[k++];
      }
      return new Uint8Array(full.buffer);
    }
    if(meta.layout==='mirror'){
      for(let base=0;base<words.length;base+=48*4){
        for(let i=0;i<24;i++)for(let c=0;c<4;c++)words[base+(47-i)*4+c]+=words[base+i*4+c];
      }
    }
    return outputBytes;
  }
  globalThis.D01Optics = {
    async decode(transform, meta, data, deps) {
      if(transform==='optical-planes')return unpackPlanes(meta,data,deps);
      if(transform!=='r8-cubic')throw Error('Unknown optical record '+transform);
      const source=deps[meta.source];
      return interpolate(new Float32Array(source.buffer,source.byteOffset,source.byteLength/4),data);
    }
  };
})();
