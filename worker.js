// 光迹上传服务：R2 存储，上传即上墙
// 需要绑定：R2 桶 PHOTOS、静态资源 ASSETS、密钥 UPLOAD_PASSWORD
const UPLOAD_PAGE = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>上传作品 | 光迹</title>
<style>
  body{margin:0;font:15px/1.6 -apple-system,"PingFang SC",sans-serif;background:#fafafa;color:#1a1d21}
  .wrap{max-width:520px;margin:0 auto;padding:36px 16px}
  h1{font-size:24px}label{display:block;margin:14px 0 4px;font-weight:600}
  input{width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;box-sizing:border-box;font-size:15px}
  button{width:100%;margin-top:20px;padding:13px;border:0;border-radius:10px;background:#111;color:#fff;font-size:16px;font-weight:600;cursor:pointer}
  button:disabled{opacity:.5}#msg{margin-top:14px;color:#374151}img#prev{max-width:100%;margin-top:14px;border-radius:10px;display:none}
</style></head><body><div class="wrap">
<h1>上传作品</h1>
<label>上传密码</label><input id="pw" type="password" autocomplete="current-password">
<label>照片</label><input id="file" type="file" accept="image/*">
<img id="prev">
<label>标题</label><input id="title" placeholder="如：云海之上">
<label>地点</label><input id="place" placeholder="如：四川 · 贡嘎山">
<label>年份</label><input id="year" placeholder="2026" inputmode="numeric">
<button id="go">上传并上墙</button>
<p id="msg"></p><h2 style="margin-top:36px;font-size:18px">已上传作品</h2><div id="works"></div>
<script>
const $ = id => document.getElementById(id);
$("pw").value = localStorage.getItem("guangji_pw") || "";
let bitmap = null;
$("file").onchange = async () => {
  const f = $("file").files[0];
  if (!f) return;
  bitmap = await createImageBitmap(f);
  $("prev").src = URL.createObjectURL(f);
  $("prev").style.display = "block";
  if (!$("title").value) $("title").value = f.name.replace(/\\.[^.]+$/, "");
};
async function toWebp(maxW, quality) {
  const scale = Math.min(1, maxW / bitmap.width);
  const c = document.createElement("canvas");
  c.width = Math.round(bitmap.width * scale);
  c.height = Math.round(bitmap.height * scale);
  c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, "image/webp", quality));
}
$("go").onclick = async () => {
  if (!bitmap) { $("msg").textContent = "先选照片"; return; }
  $("go").disabled = true; $("msg").textContent = "压缩并上传中…";
  try {
    const [big, small] = [await toWebp(1920, 0.85), await toWebp(800, 0.8)];
    const fd = new FormData();
    fd.append("big", big, "big.webp");
    fd.append("small", small, "small.webp");
    fd.append("title", $("title").value.trim());
    fd.append("place", $("place").value.trim());
    fd.append("year", $("year").value.trim());
    fd.append("ratio", bitmap.width + ":" + bitmap.height);
    const r = await fetch("/api/upload", { method: "POST", headers: { "x-upload-password": $("pw").value }, body: fd });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || r.status);
    localStorage.setItem("guangji_pw", $("pw").value);
    $("msg").innerHTML = "已上墙：<b>" + j.title + "</b>，回首页刷新即可看到。";
  } catch (e) {
    $("msg").textContent = "失败：" + e.message;
  }
  $("go").disabled = false;
  loadWorks();
};
async function loadWorks() {
  const { works } = await (await fetch("/api/works")).json();
  $("works").innerHTML = works.length ? works.map(w =>
    '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid #e5e7eb">'
    + '<img src="/img/works/' + w.id + '/small.webp" style="width:72px;height:54px;object-fit:cover;border-radius:6px">'
    + '<div style="flex:1"><b>' + w.title + '</b><br><span style="color:#6b7280;font-size:13px">'
    + (w.place || "") + " " + (w.year || "") + " · " + new Date(w.uploaded).toLocaleString("zh-CN") + '</span></div>'
    + '<button data-del="' + w.id + '" style="width:auto;margin:0;padding:8px 14px;background:#dc2626">删除</button></div>'
  ).join("") : '<p style="color:#6b7280">暂无</p>';
  document.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
    if (!confirm("删除这张作品？")) return;
    const r = await fetch("/api/delete", { method: "POST",
      headers: { "content-type": "application/json", "x-upload-password": $("pw").value },
      body: JSON.stringify({ id: b.dataset.del }) });
    const j = await r.json();
    $("msg").textContent = r.ok ? "已删除" : "删除失败：" + (j.error || r.status);
    loadWorks();
  });
}
loadWorks();
</script></div></body></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/upload") {
      return new Response(UPLOAD_PAGE, { headers: { "content-type": "text/html; charset=utf-8" } });
    }

    if (url.pathname === "/api/works") {
      if (!env.PHOTOS) return Response.json({ works: [] });
      const listed = await env.PHOTOS.list({ prefix: "works/", limit: 200 });
      const works = listed.objects
        .filter(o => o.key.endsWith("/meta.json"))
        .map(o => o.customMetadata || {});
      // customMetadata 存在 meta 对象上；逐个读取内容更可靠
      const full = [];
      for (const o of listed.objects.filter(o => o.key.endsWith("/meta.json"))) {
        const obj = await env.PHOTOS.get(o.key);
        if (obj) full.push(await obj.json());
      }
      full.sort((a, b) => (b.uploaded || "").localeCompare(a.uploaded || ""));
      return Response.json({ works: full }, { headers: { "cache-control": "no-store" } });
    }

    if (url.pathname === "/api/upload" && request.method === "POST") {
      if (!env.UPLOAD_PASSWORD) return Response.json({ error: "服务端未设置 UPLOAD_PASSWORD" }, { status: 500 });
      if (request.headers.get("x-upload-password") !== env.UPLOAD_PASSWORD) {
        return Response.json({ error: "密码不对" }, { status: 401 });
      }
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

    if (url.pathname === "/api/delete" && request.method === "POST") {
      if (!env.UPLOAD_PASSWORD) return Response.json({ error: "服务端未设置 UPLOAD_PASSWORD" }, { status: 500 });
      if (request.headers.get("x-upload-password") !== env.UPLOAD_PASSWORD)
        return Response.json({ error: "密码不对" }, { status: 401 });
      if (!env.PHOTOS) return Response.json({ error: "R2 未绑定" }, { status: 500 });
      const { id } = await request.json().catch(() => ({}));
      if (!id || !/^[a-z0-9]+$/i.test(id)) return Response.json({ error: "id 不对" }, { status: 400 });
      await env.PHOTOS.delete([`works/${id}/big.webp`, `works/${id}/small.webp`, `works/${id}/meta.json`]);
      return Response.json({ ok: true, id });
    }

    if (url.pathname.startsWith("/img/")) {
      if (!env.PHOTOS) return new Response("R2 未绑定", { status: 500 });
      const key = decodeURIComponent(url.pathname.slice(5));
      const obj = await env.PHOTOS.get(key);
      if (!obj) return new Response("not found", { status: 404 });
      return new Response(obj.body, {
        headers: {
          "content-type": obj.httpMetadata?.contentType || "image/webp",
          "cache-control": "public, max-age=31536000, immutable",
        },
      });
    }

    return env.STATIC.fetch(request);
  },
};
