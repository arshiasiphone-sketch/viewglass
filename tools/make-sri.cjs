const crypto=require('crypto');
const files=[
 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js',
 'https://cdn.jsdelivr.net/npm/lenis@1.1.14/dist/lenis.min.js',
 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js',
 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/environments/RoomEnvironment.js'
];
(async()=>{ for(const u of files){ const r=await fetch(u); const b=Buffer.from(await r.arrayBuffer()); console.log(u, b.length, 'sha384-'+crypto.createHash('sha384').update(b).digest('base64')); } })();
