// Temporary: what each engine does with Shift+Space on a focused checkbox. Run by .github/workflows/engine-probe.yml.
const T = require("playwright")[process.env.BROWSER || "chromium"];
(async () => {
  const b = await T.launch(); const p = await b.newPage();
  await p.setContent(`<input type=checkbox id=a><input type=checkbox id=b><pre id=log></pre>`);
  await p.evaluate(() => {
    window.L = [];
    for (const t of ["keydown", "keyup", "keypress", "click", "input", "change"]) document.addEventListener(t, (e) => L.push(`${t} ${e.target.id} key=${e.key} code=${e.code} shift=${e.shiftKey} checked=${e.target.checked}`), true);
  });
  for (const combo of ["Space", "Shift+Space", "Shift+Space"]) {
    await p.evaluate(() => { window.L.length = 0; document.getElementById("a").focus(); });
    await p.keyboard.press(combo);
    console.log(`--- ${combo}\n` + (await p.evaluate(() => L.join("\n"))));
  }
  await b.close();
})();
