export function multiply(a,b){const out=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out}
export function checkQ(q,n){if(!Array.isArray(q)||q.length!==n||Array.from(q).some(v=>!Number.isFinite(v)||v<0||v>1))throw RangeError('coordinate outside unit domain')}
