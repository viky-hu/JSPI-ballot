import { PALETTE } from "@/config/site";

function escapeHtml(value: string): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function downloadCodesCsv(codes: string[]): boolean {
  if (!codes.length) return false;
  const lines = ["序号,投票码"];
  codes.forEach((code, index) => lines.push(`${index + 1},${code}`));
  const blob = new Blob([`\ufeff${lines.join("\r\n")}\r\n`], {
    type: "text/csv;charset=utf-8",
  });
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0",
  )}${String(now.getDate()).padStart(2, "0")}`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `投票码-${stamp}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  return true;
}

export function printCodesSheet(params: {
  codes: string[];
  title: string;
  subtitle: string;
  onBlocked: () => void;
}): boolean {
  if (!params.codes.length) return false;
  const title = escapeHtml(params.title || "学生代表大会");
  const subtitle = escapeHtml(params.subtitle || "投票");
  const fontFamily = escapeHtml(getComputedStyle(document.body).fontFamily);
  const stylesheets = Array.from(document.querySelectorAll<HTMLLinkElement>(
    'link[rel="stylesheet"][href]',
  ))
    .filter((link) => new URL(link.href).origin === window.location.origin)
    .map((link) => `<link rel="stylesheet" href="${escapeHtml(link.href)}">`)
    .join("");
  const cards = params.codes
    .map(
      (code, index) =>
        `<div class="code"><span>${String(index + 1).padStart(
          3,
          "0",
        )}</span><strong>${escapeHtml(code)}</strong></div>`,
    )
    .join("");

  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="font-license" content="本软件使用思源宋体（Noto Serif SC），字体遵循 SIL Open Font License 1.1。"><title>一次性投票码 · 苏警众选</title>
    ${stylesheets}
    <style>
      @page{size:A4;margin:12mm}
      *{box-sizing:border-box}
      body{margin:0;min-height:auto;color:${PALETTE.ink};background:${PALETTE.paper}}
      header{padding-bottom:4mm;border-bottom:2px solid ${PALETTE.primary};margin-bottom:4.5mm}
      h1{margin:0 0 1.6mm;color:${PALETTE.primary};font-size:16pt;line-height:1.3;font-weight:700}
      header p{margin:0;color:${PALETTE.muted};font-size:8.8pt;line-height:1.6}
      .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3mm}
      .code{display:flex;align-items:center;gap:3mm;min-height:16mm;padding:3mm 3.5mm;border:1.2px dashed ${PALETTE.muted};break-inside:avoid;page-break-inside:avoid}
      .code span{color:${PALETTE.muted};font-family:Consolas,monospace;font-size:7.5pt}
      .code strong{color:${PALETTE.ink};font-family:Consolas,monospace;font-size:12.5pt;letter-spacing:.05em}
      footer{margin-top:4.5mm;color:${PALETTE.muted};font-size:8pt;line-height:1.65}
      @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body style="font-family:${fontFamily}">
    <header><h1>${title} · ${subtitle}</h1><p>苏警众选一次性投票码｜每位代表一张，请沿虚线裁切并随机发放。代表扫描大屏二维码进入平台后，输入本票码即可完成双选票投票。</p></header>
    <div class="grid">${cards}</div>
    <footer>共 ${params.codes.length} 个票码。每个票码只能提交一张选票。发放时无需登记姓名与票码的对应关系，以保持投票匿名；活动结束后请销毁剩余票码。</footer>
    <script>window.addEventListener('load',()=>document.fonts.ready.then(()=>window.print()));</script>
    </body></html>`;

  const printWindow = window.open("", "_blank", "width=1040,height=820");
  if (!printWindow) {
    params.onBlocked();
    return false;
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  return true;
}
