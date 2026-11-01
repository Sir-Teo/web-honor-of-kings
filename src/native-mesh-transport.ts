const sourceRoot = '/assets/native/';
const packedRoot = '/assets/native/packed-meshes/';
// Opaque .bin files keep static servers from treating the gzip carrier as an
// HTTP Content-Encoding and transparently decoding it before this loader.
const families = ['map-full/', 'entities/tower-blue/', 'entities/tower-red/', 'entities/station-blue/', 'entities/station-red/'];

/** Server-independent gzip transport for unchanged recovered mesh text. Paths
 * outside the prepared families keep their ordinary inspection/test loaders. */
export async function loadNativeMeshText(url: string, signal?: AbortSignal): Promise<string> {
  signal?.throwIfAborted();
  const source = url.startsWith(sourceRoot) ? url.slice(sourceRoot.length) : '';
  if (typeof DecompressionStream !== 'undefined' && source.endsWith('.obj') && families.some(family => source.startsWith(family))) {
    const response = await fetch(packedRoot + source + '.bin', {signal});
    signal?.throwIfAborted();
    if (response.ok) {
      if (!response.body) throw new Error('Empty native mesh response: ' + url);
      // Gzip CRC/size validation also rejects truncated or damaged generated files.
      const text = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).text();
      signal?.throwIfAborted(); return text;
    }
    if (response.status !== 404) throw new Error(`Native packed OBJ ${response.status}: ${url}`);
  }
  signal?.throwIfAborted();
  const response = await fetch(url, {signal});
  signal?.throwIfAborted();
  if (!response.ok) throw new Error(`Native OBJ ${response.status}: ${url}`);
  const text = await response.text(); signal?.throwIfAborted(); return text;
}
