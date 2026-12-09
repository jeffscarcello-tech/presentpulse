const fs=require('fs'); const jsQR=require(process.env.JSQR || 'jsqr');
eval(fs.readFileSync('/home/claude/presentpulse/claude/app-source/src/qr.js','utf8')+';globalThis.QR=QR');
let bad=0;
for (const t of ['https://presentpulsetest.jeffscarcello.workers.dev/j/ABC234?p=pmiq2x3k4lz9','https://presentpulsetest.jeffscarcello.workers.dev/j/XYZ789','hi', 'x'.repeat(150)]) {
  const M=QR.make(t), n=M.length, sc=6, q=4, W=(n+2*q)*sc; const d=new Uint8ClampedArray(W*W*4).fill(255);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) if(M[y][x]) for(let dy=0;dy<sc;dy++)for(let dx=0;dx<sc;dx++){const i=(((y+q)*sc+dy)*W+(x+q)*sc+dx)*4;d[i]=d[i+1]=d[i+2]=0;}
  const r=jsQR(d,W,W); const okk=r&&r.data===t; if(!okk) bad++; console.log(n, okk?'OK':'FAIL', t.length);
}
process.exit(bad);
