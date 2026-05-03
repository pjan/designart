(function () {
  if (window.fxrand && window.$fx) return;

  const search = new URLSearchParams(window.location.search);
  const alphabet = "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const fallbackFxhash =
    "oo" +
    Array(49)
      .fill(0)
      .map(() => alphabet[(Math.random() * alphabet.length) | 0])
      .join("");

  const fxhash = search.get("fxhash") || fallbackFxhash;
  const fxparams = (search.get("fxparams") || "").replace(/^0x/, "");

  const b58dec = (str) =>
    [...str].reduce((acc, char) => acc * alphabet.length + alphabet.indexOf(char), 0);

  const fxhashTrunc = fxhash.slice(2);
  const chunkSize = (fxhashTrunc.length / 4) | 0;
  const regex = new RegExp(".{" + chunkSize + "}", "g");
  const hashes = fxhashTrunc.match(regex).map((part) => b58dec(part));

  const sfc32 = (a, b, c, d) => {
    return () => {
      a |= 0;
      b |= 0;
      c |= 0;
      d |= 0;
      const t = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  };

  const processors = {
    number: {
      bytesLength: () => 8,
      deserialize: (input) => {
        const view = new DataView(new ArrayBuffer(8));
        for (let i = 0; i < 8; i++) {
          view.setUint8(i, parseInt(input.substring(i * 2, i * 2 + 2), 16));
        }
        return view.getFloat64(0);
      },
      random: (definition) => {
        const min = Number(definition.options?.min ?? Number.MIN_SAFE_INTEGER);
        const max = Number(definition.options?.max ?? Number.MAX_SAFE_INTEGER);
        const value = Math.random() * (max - min) + min;
        const step = definition.options?.step;
        return step ? Math.round(value / step) * step : value;
      },
      constrain: (value, definition) => {
        const min = Number(definition.options?.min ?? Number.MIN_SAFE_INTEGER);
        const max = Number(definition.options?.max ?? Number.MAX_SAFE_INTEGER);
        return Math.min(Math.max(value, min), max);
      },
    },
    select: {
      bytesLength: () => 1,
      deserialize: (input, definition) =>
        definition.options.options[parseInt(input, 16)] || definition.default,
      random: (definition) => {
        const options = definition.options.options;
        return options[(Math.random() * options.length) | 0];
      },
      constrain: (value, definition) =>
        definition.options.options.includes(value) ? value : definition.options.options[0],
    },
  };

  const deserializeParams = (bytes, definition) => {
    const params = {};
    let remaining = bytes;

    for (const def of definition) {
      const processor = processors[def.type];
      if (!processor) {
        params[def.id] = def.default;
        continue;
      }

      if (!remaining) {
        const value =
          typeof def.default === "undefined" ? processor.random(def) : def.default;
        params[def.id] = processor.constrain ? processor.constrain(value, def) : value;
        continue;
      }

      const chars = processor.bytesLength() * 2;
      const valueBytes = remaining.substring(0, chars);
      remaining = remaining.substring(chars);
      const value = processor.deserialize(valueBytes, def);
      params[def.id] = processor.constrain ? processor.constrain(value, def) : value;
    }

    return params;
  };

  window.fxhash = fxhash;
  window.fxrand = sfc32(...hashes);
  window.isFxpreview = search.get("preview") === "1";
  window.fxpreview = function fxpreview() {
    window.dispatchEvent(new Event("fxhash-preview"));
    setTimeout(window.fxpreview, 500);
  };

  window.$fx = {
    _params: undefined,
    _rawValues: {},
    _paramValues: {},
    _features: undefined,
    hash: fxhash,
    rand: window.fxrand,
    preview: window.fxpreview,
    isPreview: window.isFxpreview,
    params(definition) {
      this._params = definition;
      this._rawValues = deserializeParams(fxparams, definition);
      this._paramValues = this._rawValues;
    },
    features(features) {
      this._features = features;
      window.$fxhashFeatures = features;
    },
    getFeature(id) {
      return this.getFeatures()?.[id];
    },
    getFeatures() {
      return this._features || window.$fxhashFeatures || {};
    },
    getParam(id) {
      return this._paramValues[id];
    },
    getParams() {
      return this._paramValues;
    },
    getRawParam(id) {
      return this._rawValues[id];
    },
    getRawParams() {
      return this._rawValues;
    },
    getDefinitions() {
      return this._params;
    },
  };

  window.addEventListener("message", (event) => {
    if (event.data === "fxhash_getHash") {
      parent.postMessage({ id: "fxhash_getHash", data: window.$fx.hash }, "*");
    }

    if (event.data === "fxhash_getFeatures") {
      parent.postMessage(
        { id: "fxhash_getFeatures", data: window.$fx.getFeatures() },
        "*"
      );
    }

    if (event.data === "fxhash_getParams") {
      parent.postMessage(
        {
          id: "fxhash_getParams",
          data: {
            definitions: window.$fx.getDefinitions(),
            values: window.$fx.getRawParams(),
          },
        },
        "*"
      );
    }
  });
})();
