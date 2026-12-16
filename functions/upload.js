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
<p id="msg"></p>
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
};
</script></div></body></html>`;


export async function onRequest() {
  return new Response(UPLOAD_PAGE, { headers: { "content-type": "text/html; charset=utf-8" } });
}
