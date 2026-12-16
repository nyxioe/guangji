
export async function onRequestPost({ request, env }) {
  if (!env.UPLOAD_PASSWORD) return Response.json({ error: "服务端未设置 UPLOAD_PASSWORD" }, { status: 500 });
  if (request.headers.get("x-upload-password") !== env.UPLOAD_PASSWORD)
    return Response.json({ error: "密码不对" }, { status: 401 });
  if (!env.PHOTOS) return Response.json({ error: "R2 未绑定" }, { status: 500 });
  const fd = await request.formData();
  const big = fd.get("big"), small = fd.get("small");
  if (!big || !small) return Response.json({ error: "缺图片" }, { status: 400 });
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const meta = {
    id,
    title: String(fd.get("title") || "无题").slice(0, 60),
    place: String(fd.get("place") || "").slice(0, 60),
    year: String(fd.get("year") || "").slice(0, 10),
    ratio: String(fd.get("ratio") || "3:2"),
    uploaded: new Date().toISOString(),
  };
  await env.PHOTOS.put(`works/${id}/big.webp`, big.stream(), { httpMetadata: { contentType: "image/webp" } });
  await env.PHOTOS.put(`works/${id}/small.webp`, small.stream(), { httpMetadata: { contentType: "image/webp" } });
  await env.PHOTOS.put(`works/${id}/meta.json`, JSON.stringify(meta), { httpMetadata: { contentType: "application/json" } });
  return Response.json({ ok: true, ...meta });
}
