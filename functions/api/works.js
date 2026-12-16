
export async function onRequest({ env }) {
  if (!env.PHOTOS) return Response.json({ works: [], error: "R2 未绑定" });
  const listed = await env.PHOTOS.list({ prefix: "works/", limit: 200 });
  const full = [];
  for (const o of listed.objects.filter(o => o.key.endsWith("/meta.json"))) {
    const obj = await env.PHOTOS.get(o.key);
    if (obj) full.push(await obj.json());
  }
  full.sort((a, b) => (b.uploaded || "").localeCompare(a.uploaded || ""));
  return Response.json({ works: full }, { headers: { "cache-control": "no-store" } });
}
