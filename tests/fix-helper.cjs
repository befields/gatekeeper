// The fix step, solved the way a player who knows the answer would: tap the line that breaks the
// policy, then the safe value. Added to the page with evaluateOnNewDocument; call solveFix() in the page.
module.exports = () => {
  window.solveFix = () => {
    if (typeof S === 'undefined' || !S || S.mode !== 'fix' || !S.fx) return false;
    const fx = S.fx;
    if (fx.stage === 'line') { const want = fixLeft(fx.c); document.querySelectorAll('#card .spec button')[specLines(fx.c).findIndex((x) => want.includes(x[1]))].click(); }
    else document.querySelectorAll('#card .quiz button')[fx.opts.findIndex((o) => o.ok)].click();
    return true;
  };
  // every line a crate needs fixed, then back to the belt
  window.solveAll = () => { let n = 0; while (n < 8 && window.solveFix()) n++; return n; };
};
