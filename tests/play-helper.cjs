// Plays the way a player who reads the wall table would. Added to the page with evaluateOnNewDocument.
//   playStep(how)  one move: 'right' sends the parcel at the gate down the chute its row names;
//                  'wrong' picks another chute (worked examples are always done right, they wait for the right chute);
//                  a function gets the parcel and returns a chute.
//   wrongChute(c)  any chute this level offers except the right one.
module.exports = () => {
  window.wrongChute = (c) => chutesNow().find((x) => x !== c.need);
  window.playStep = (how = 'right') => {
    if (typeof S === 'undefined' || !S) return null;
    if (S.mode === 'why') { cardSince = 0; whyDone(); return 'why'; }
    const c = current();
    if (S.mode !== 'play' || !c || !atScanner(c)) return null;
    const ch = c.coach || how === 'right' ? c.need : how === 'wrong' ? wrongChute(c) : how(c);
    decide(ch); return ch;
  };
};
