const FXHASH_FALLBACK = "oofX6kE8MzuBwisUTQ628P3Lk9BYXKR2M1Amhjpkr41PXhPvS1a";
const FXMINTER_FALLBACK = "tz1zitt76R7A1U2cdfBzhwKDbLWsNLDNPj16";

const alphabet = "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
const params = new URLSearchParams(window.location.search);
var fxhash = params.get("fxhash") || FXHASH_FALLBACK;
var fxminter = params.get("fxminter") || FXMINTER_FALLBACK;

const b58dec = (str) =>
  [...str].reduce((acc, char) => acc * alphabet.length + alphabet.indexOf(char), 0);

const fxhashTrunc = fxhash.slice(2);
const regex = new RegExp(".{" + ((fxhashTrunc.length / 4) | 0) + "}", "g");
const hashes = fxhashTrunc.match(regex).map((hash) => b58dec(hash));

const sfc32 = (a, b, c, d) => {
  return () => {
    a |= 0;
    b |= 0;
    c |= 0;
    d |= 0;
    var t = ((a + b) | 0) + d | 0;
    d = d + 1 | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
};

var fxrand = sfc32(...hashes);

window.addEventListener("message", (event) => {
  if (event.data === "fxhash_getFeatures") {
    parent.postMessage(
      {
        id: "fxhash_getFeatures",
        data: window.$fxhashFeatures,
      },
      "*",
    );
  }
});

var isFxpreview = params.get("preview") === "1";

function fxpreview() {
  window.dispatchEvent(new Event("fxhash-preview"));
  setTimeout(() => fxpreview(), 500);
}
