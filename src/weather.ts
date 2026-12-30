import * as T from "three";

// Bake a periodic 3D field once. The live renderer only samples the texture,
// avoiding a WebGPU -> CPU -> WebGL synchronization on every frame.
const program = /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> volume: array<u32>;
fn hash(p:vec3u) -> f32 {
  var k=(p.x*1597334677u) ^ (p.y*3812015801u) ^ (p.z*2798796415u);
  k=(k^(k>>16u))*2246822519u;
  k=(k^(k>>13u))*3266489917u;
  return f32(k^(k>>16u))*2.3283064365386963e-10;
}
fn noise(p:vec3f,n:u32)->f32{
  let pos=p*f32(n); let a=vec3u(floor(pos)); let f=fract(pos);
  let w=f*f*(3.-2.*f);
  let m=vec3u(n-1u);
  let d=vec3u(1u,0u,0u);
  let z=a+d.yyx;
  return mix(
    mix(mix(hash(a&m),hash((a+d)&m),w.x),mix(hash((a+d.yxy)&m),hash((a+d.xxy)&m),w.x),w.y),
    mix(mix(hash(z&m),hash((z+d)&m),w.x),mix(hash((z+d.yxy)&m),hash((z+d.xxy)&m),w.x),w.y),w.z);
}
fn clouds(p:vec3f)->f32{
 return noise(p,4u)*.52+noise(p,8u)*.26+noise(p,16u)*.14+noise(p,32u)*.08;
}
@compute @workgroup_size(4,4,4)
fn main(@builtin(global_invocation_id) id:vec3u){
 let p=vec3f(id)/64.;
 let warp=vec3f(noise(p,4u),noise(p.zxy+.23,4u),noise(p.yzx+.79,4u));
 let q=p+.105*warp;
 let d=clouds(q);
 var tau=0.;
 for(var i=1;i<=8;i++){
   let r=fract(q+vec3f(-.011,.015,-.013)*f32(i));
   tau+=max(0.,clouds(r)-.39);
 }
 let curl=vec2f(clouds(q.zxy+.51),clouds(q.yzx+.17));
 volume[id.x+64u*(id.y+64u*id.z)]=pack4x8unorm(vec4f(d,exp(-tau*.46),curl));
}`;

export async function weatherGPU() {
  if (!navigator.gpu) throw Error("WebGPU unavailable");
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw Error("No adapter");
  const device = await adapter.requestDevice();
  try {
    const size = 64 ** 3 * 4;
    const output = device.createBuffer({
      size,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
    });
    const read = device.createBuffer({
      size,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const pipeline = await device.createComputePipelineAsync({
      layout: "auto",
      compute: {
        module: device.createShaderModule({ code: program }),
        entryPoint: "main",
      },
    });
    const bindings = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: output } }],
    });
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindings);
    pass.dispatchWorkgroups(16, 16, 16);
    pass.end();
    encoder.copyBufferToBuffer(output, 0, read, 0, size);
    device.queue.submit([encoder.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    const field = new Uint8Array(read.getMappedRange().slice(0));
    read.unmap();
    if (field[1] === 0) throw Error("No density field");
    return field;
  } finally {
    device.destroy();
  }
}

export function fallbackWeather() {
  const data = new Uint8Array(32 ** 3 * 4);
  for (let i = 0; i < data.length / 4; i++) {
    const x = ((i % 32) * Math.PI) / 16,
      y = (((i >> 5) % 32) * Math.PI) / 16,
      z = ((i >> 10) * Math.PI) / 16;
    const a = Math.sin(x * 3 + Math.cos(y * 3) + Math.sin(z * 2)),
      b = Math.cos(4 * y + Math.sin(x * 6) - z * 3);
    const c = Math.sin(z * 5 + Math.sin(x * 2) + Math.cos(y * 6));
    data[4 * i] =
      126 + 33 * a + 33 * b + 34 * c + 13 * Math.cos(13 * x + 7 * z - 5 * y);
    data[4 * i + 1] = 185 - 31 * a - 28 * b;
    data[4 * i + 2] = 128 + 52 * b;
    data[4 * i + 3] = 128 + 58 * c;
  }
  return data;
}
export function volumeTexture(data: Uint8Array<ArrayBuffer>) {
  const n = data.length === 64 ** 3 * 4 ? 64 : 32;
  const field = new T.Data3DTexture(data, n, n, n);
  field.format = T.RGBAFormat;
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping;
  field.minFilter = field.magFilter = T.LinearFilter;
  field.needsUpdate = true;
  return field;
}
