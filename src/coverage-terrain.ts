import {destination,validateCoverageInputs,type CoverageInputs,type CoverageTerrain} from './coverage';
const Z=12;
export function terrainPixel(lat:number,lon:number){const size=256*2**Z,s=Math.sin(lat*Math.PI/180);return {x:(lon+180)/360*size,y:(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*size};}
export const terrariumHeight=(r:number,g:number,b:number)=>r*256+g+b/256-32768;
export async function fetchCoverageTerrain(i:CoverageInputs,signal:AbortSignal,progress:(text:string)=>void):Promise<CoverageTerrain>{
 validateCoverageInputs(i);const bearings=72,steps=Math.min(200,Math.max(40,Math.ceil(i.radiusKm*1000/250))),stepM=i.radiusKm*1000/steps;
 const points=Array.from({length:bearings},(_,a)=>Array.from({length:steps+1},(_,r)=>(()=>{const p=destination(i.latitude,i.longitude,a*360/bearings,r*stepM);return terrainPixel(p.latitude,p.longitude);})()));
 const keys=[...new Set(points.flat().map(p=>`${Math.floor(p.x/256)},${Math.floor(p.y/256)}`))];if(keys.length>900)throw Error('Terrain request is too large. Reduce the radius.');
 const cache=await caches.open('ics-coverage-terrain-v1'),tiles=new Map<string,Uint8ClampedArray>();let cursor=0,done=0;
 await Promise.all(Array.from({length:4},async()=>{while(cursor<keys.length){signal.throwIfAborted();const key=keys[cursor++],[x,y]=key.split(',').map(Number);const url=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${((x%2**Z)+2**Z)%2**Z}/${y}.png`;let response=await cache.match(url);if(!response){response=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(20000)])});if(!response.ok)throw Error('Terrain unavailable; no coverage was calculated. Retry online or use a previously saved study.');await cache.put(url,response.clone());}const bitmap=await createImageBitmap(await response.blob());const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(bitmap,0,0);bitmap.close();tiles.set(key,ctx.getImageData(0,0,256,256).data);progress(`Terrain tiles ${++done}/${keys.length} · saved for offline reuse`);}}));
 const elevations=points.map(radial=>radial.map(p=>{const pixels=tiles.get(`${Math.floor(p.x/256)},${Math.floor(p.y/256)}`)!;const index=((Math.floor(p.y)%256)*256+(Math.floor(p.x)%256))*4;if(pixels[index+3]!==255)throw Error('Missing elevation data; coverage was not calculated.');return terrariumHeight(pixels[index],pixels[index+1],pixels[index+2]);}));
 return {elevations,stepM,bearings,source:'Mapzen Terrain Tiles / AWS (bare earth)',zoom:Z,retrievedAt:new Date().toISOString()};
}
