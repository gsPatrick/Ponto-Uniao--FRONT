/** Junta imagens JPEG em um PDF A4, uma por página. images: [{ width, height, bytes }]. Devolve os bytes do arquivo. */
export function pdfOf(images) {
  const ascii = (t) => Uint8Array.from(t, (c) => c.charCodeAt(0)), parts = [], starts = [];
  let size = 0;
  const put = (...all) => all.forEach((p) => { const b = typeof p === "string" ? ascii(p) : p; parts.push(b); size += b.length; });
  const object = (n, ...body) => { starts[n] = size; put(`${n} 0 obj\n`, ...body, "\nendobj\n"); };
  const stream = (n, dict, body) => object(n, `<< ${dict} /Length ${body.length} >>\nstream\n`, body, "\nendstream");
  put("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) >>");
  object(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  images.forEach(({ width, height, bytes }, i) => {
    const n = 3 + i * 3;
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /I ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    stream(n + 1, `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, bytes);
    stream(n + 2, "", "q 595.28 0 0 841.89 0 0 cm /I Do Q");
  });
  const table = size, total = 3 + images.length * 3;
  put(`xref\n0 ${total}\n0000000000 65535 f \n${starts.slice(1).map((s) => `${String(s).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all;
}
