/** Uma foto de verdade, com lado maior que o mínimo do documento (400), para os testes que enviam arquivo. */
export async function imagem(page) {
  const dados = await page.evaluate(() => {
    const c = Object.assign(document.createElement("canvas"), { width: 600, height: 800 }), x = c.getContext("2d");
    x.fillStyle = "#e8e4da"; x.fillRect(0, 0, 600, 800); x.fillStyle = "#333"; for (let y = 80; y < 760; y += 60) x.fillRect(60, y, 480, 20);
    return c.toDataURL("image/png").split(",")[1];
  });
  return Buffer.from(dados, "base64");
}
