
export async function onRequest({ env, params }) {
  if (!env.PHOTOS) return new Response("R2 未绑定", { status: 500 });
  const key = (Array.isArray(params.key) ? params.key.join("/") : params.key);
  const obj = await env.PHOTOS.get(decodeURIComponent(key));
  if (!obj) return new Response("not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "content-type": obj.httpMetadata?.contentType || "image/webp",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
