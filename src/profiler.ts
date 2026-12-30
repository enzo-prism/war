// Opt-in GPU telemetry. Reading QUERY_RESULT too soon serializes the CPU
// and GPU, so poll availability on later frames and bound the pending queue.
export function gpuProfiler(
  gl: WebGL2RenderingContext,
  canvas: HTMLCanvasElement,
) {
  if (new URLSearchParams(location.search).get("profile") !== "1") return;
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!ext) {
    canvas.dataset.timing = "unavailable";
    return;
  }
  const queue: { name: string; query: WebGLQuery }[] = [];
  const samples = new Map<string, number[]>();
  let active = false;
  return {
    begin(name: string) {
      if (active || queue.length >= 32 || gl.isContextLost()) return;
      const query = gl.createQuery();
      if (!query) return;
      queue.push({ name, query });
      gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
      active = true;
    },
    end() {
      if (!active) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      active = false;
    },
    poll() {
      if (!queue.length) return;
      const invalid = gl.getParameter(ext.GPU_DISJOINT_EXT);
      while (queue.length) {
        const { query, name } = queue[0];
        if (!invalid && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE))
          break;
        if (!invalid) {
          const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
          const row = samples.get(name) ?? [];
          row.push(ms);
          if (row.length > 32) row.shift();
          samples.set(name, row);
        }
        gl.deleteQuery(query);
        queue.shift();
      }
      const medians: Record<string, number> = {};
      for (const [key, values] of samples) {
        const sorted = values.slice().sort((a, b) => a - b);
        medians[key] = Number(sorted[sorted.length >> 1].toFixed(3));
      }
      canvas.dataset.timing = JSON.stringify(medians);
    },
    clear() {
      for (const { query } of queue) gl.deleteQuery(query);
      queue.length = 0;
      samples.clear();
      delete canvas.dataset.timing;
    },
  };
}
