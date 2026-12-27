// Local affine placement, same convention as R12.
export function point(m,p){return [0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);}
export function matrix(position=[0,0,0],yaw=0,scale=1){let c=Math.cos(yaw)*scale,s=Math.sin(yaw)*scale;return[c,0,-s,0,0,scale,0,0,s,0,c,0,...position,1];}

export function radial(r,a,y){return[r*Math.cos(a),y,r*Math.sin(a)];}
