import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const bytes = readFileSync(new URL('../assets/tour.wasm',import.meta.url))
const {instance:{exports: api}} = await WebAssembly.instantiate(bytes)
api.__wasm_call_ctors?.()
const ptr=api.blood_alloc(181*8,16)
assert.ok(ptr)
const samples=new Float64Array(api.memory.buffer,ptr,181)
let previous=0
for(let i=-10;i<=110;i++){
  const p=i/100
  api.ps_tour(ptr,6,p,0)
  assert.ok(samples[0]>=previous && samples[0]<=60)
  previous=samples[0]
  for(let j=0;j<3;j++){
    assert.ok(api.ps_separate(j,p)>=0 && api.ps_separate(j,p)<=1)
  }
  api.ps_tour(ptr,6,p,1)
  assert.equal(samples[0],p<.5?0:60)
  api.ps_wave(ptr,181,p,.1,Math.max(0,Math.min(1,p)))
  assert.ok(samples.every(y=>Number.isFinite(y)&&y>=0&&y<=1))
}
assert.equal(previous,60)
assert.equal(api.ps_follow(0,1,120),1)
assert.ok(api.ps_follow(0,1,16)>0 && api.ps_follow(0,1,16)<1)
api.blood_free(ptr,181*8)
console.log('Blood tour, reduced motion, assembly and waveform checks passed.')
