import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const repoRoot = process.cwd();
const algosRoot = path.join(repoRoot, "algos");

function usage() {
  console.error(
    "Usage: node algos/localize_fxhash_artwork.mjs <name> <url> [<name> <url> ...]",
  );
  process.exit(1);
}

if (process.argv.length < 4 || process.argv.length % 2 !== 0) {
  usage();
}

const pairs = [];
for (let i = 2; i < process.argv.length; i += 2) {
  pairs.push({ name: process.argv[i], url: process.argv[i + 1] });
}

function sha8(input) {
  return crypto.createHash("sha1").update(input).digest("hex").slice(0, 8);
}

function basenameFromUrl(urlString) {
  const url = new URL(urlString);
  const parts = url.pathname.split("/").filter(Boolean);
  return parts.at(-1) || "asset";
}

function uniqueLocalName(candidate, assetUrl, usedNames) {
  const parsed = new URL(assetUrl);
  const pathParts = parsed.pathname.split("/").filter(Boolean);
  let name = candidate;
  let index = pathParts.length - 2;

  while (usedNames.has(name) && usedNames.get(name) !== assetUrl && index >= 0) {
    name = `${pathParts[index]}-${candidate}`;
    index -= 1;
  }

  if (usedNames.has(name) && usedNames.get(name) !== assetUrl) {
    const ext = path.extname(candidate);
    const base = ext ? candidate.slice(0, -ext.length) : candidate;
    name = `${base}-${sha8(assetUrl)}${ext}`;
  }

  usedNames.set(name, assetUrl);
  return name;
}

function getAssetBaseUrl(pageUrl) {
  const parsed = new URL(pageUrl);
  if (parsed.hostname === "file-api.fxhash.xyz") {
    const nested = parsed.searchParams.get("url");
    if (nested) {
      return nested;
    }
  }
  return pageUrl;
}

async function fetchBuffer(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Fetch failed ${response.status} ${response.statusText} for ${url}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Fetch failed ${response.status} ${response.statusText} for ${url}`);
  }
  return await response.text();
}

function extractTags(html, tagName) {
  const regex = new RegExp(`<${tagName}\\b([^>]*)>([\\s\\S]*?)<\\/${tagName}>`, "gi");
  const matches = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    matches.push({
      full: match[0],
      attrs: match[1] || "",
      content: match[2] || "",
      index: match.index,
    });
  }
  return matches;
}

function extractAttr(attrs, name) {
  const match = attrs.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, "i"));
  return match ? match[1] : null;
}

function isBootstrapScript(content) {
  const hasUrlParams =
    content.includes("URLSearchParams") || content.includes("window.location.search");
  const hasFxTokens =
    /(cid|fxhash|fxminter|fxiteration|fxcontext|fxchain|legacy)/.test(content);
  return hasUrlParams && hasFxTokens;
}

function needsCompatBootstrap(mainScriptContent) {
  return /\b(fxrand|fxhash|fxpreview|isFxpreview|\$fxhashFeatures|hashes|sfc32)\b/.test(
    mainScriptContent,
  );
}

function buildLegacyBootstrapSource(urlString) {
  const url = new URL(urlString);
  const fallbackFxhash = url.searchParams.get("fxhash") || "";
  const fallbackFxminter = url.searchParams.get("fxminter") || "";

  return `const FXHASH_FALLBACK = ${JSON.stringify(fallbackFxhash)};
const FXMINTER_FALLBACK = ${JSON.stringify(fallbackFxminter)};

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
`;
}

async function localizeArtwork({ name, url }) {
  const folder = path.join(algosRoot, name);
  await fs.mkdir(folder, { recursive: true });

  const html = await fetchText(url);
  const assetBaseUrl = getAssetBaseUrl(url);
  const scripts = extractTags(html, "script");
  const links = [];
  const linkRegex = /<link\b([^>]*\brel\s*=\s*["'][^"']*stylesheet[^"']*["'][^>]*)>/gi;
  let linkMatch;
  while ((linkMatch = linkRegex.exec(html)) !== null) {
    links.push({ full: linkMatch[0], attrs: linkMatch[1] || "" });
  }

  const externalScripts = scripts
    .map((script) => ({ ...script, src: extractAttr(script.attrs, "src") }))
    .filter((script) => script.src);

  if (externalScripts.length === 0) {
    throw new Error(`No external scripts found for ${name}`);
  }

  const mainScript = externalScripts.at(-1);
  const usedNames = new Map();
  const assetMap = new Map();
  const allAssets = [];

  for (const script of externalScripts) {
    const resolved = new URL(script.src, assetBaseUrl).href;
    const localName =
      script === mainScript
        ? `${name}.js`
        : uniqueLocalName(basenameFromUrl(resolved), resolved, usedNames);
    allAssets.push({ type: "script", original: script.src, resolved, localName });
  }

  for (const link of links) {
    const href = extractAttr(link.attrs, "href");
    if (!href) continue;
    const resolved = new URL(href, assetBaseUrl).href;
    const localName = uniqueLocalName(basenameFromUrl(resolved), resolved, usedNames);
    allAssets.push({ type: "style", original: href, resolved, localName });
  }

  for (const asset of allAssets) {
    if (assetMap.has(asset.resolved)) {
      continue;
    }
    assetMap.set(asset.resolved, asset.localName);
    let buffer;
    try {
      buffer = await fetchBuffer(asset.resolved);
    } catch (error) {
      if (asset.original.startsWith("/")) {
        const fallbackResolved = new URL(asset.original.slice(1), assetBaseUrl).href;
        buffer = await fetchBuffer(fallbackResolved);
      } else {
        throw error;
      }
    }
    await fs.writeFile(path.join(folder, asset.localName), buffer);
  }

  const mainScriptPath = path.join(folder, `${name}.js`);
  const mainScriptContent = await fs.readFile(mainScriptPath, "utf8");

  let bootstrapInserted = false;
  let bootstrapRequired = false;
  let transformedHtml = html;

  for (const asset of allAssets) {
    const escaped = asset.original.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    transformedHtml = transformedHtml.replace(
      new RegExp(`(["'])${escaped}\\1`, "g"),
      `"./${asset.localName}"`,
    );
  }

  for (const script of scripts) {
    if (!script.src && isBootstrapScript(script.content)) {
      const shouldCreateBootstrap = needsCompatBootstrap(mainScriptContent);
      bootstrapRequired = bootstrapRequired || shouldCreateBootstrap;
      const replacement =
        `<!--\n${script.full}\n-->` +
        (shouldCreateBootstrap && !bootstrapInserted
          ? `\n    <script src="./bootstrap.js"></script>`
          : "");
      transformedHtml = transformedHtml.replace(script.full, replacement);
      bootstrapInserted = bootstrapInserted || shouldCreateBootstrap;
    }
  }

  if (bootstrapRequired) {
    await fs.writeFile(path.join(folder, "bootstrap.js"), buildLegacyBootstrapSource(url));
  }

  await fs.writeFile(path.join(folder, `${name}.html`), transformedHtml);

  const remoteScriptRefs = [
    ...transformedHtml.matchAll(/<script[^>]+src=["']([^"']+)["']/gi),
  ].map((match) => match[1]).filter((src) => /^(https?:)?\/\//.test(src));

  const hasCommentedBootstrap =
    transformedHtml.includes("<!--") &&
    transformedHtml.includes("fxhash-snippet") || transformedHtml.includes("URLSearchParams");

  return {
    name,
    folder,
    bootstrapRequired,
    hasCommentedBootstrap,
    remoteScriptRefs,
    files: (await fs.readdir(folder)).sort(),
  };
}

const results = [];
for (const pair of pairs) {
  const result = await localizeArtwork(pair);
  results.push(result);
  console.log(
    JSON.stringify({
      name: result.name,
      files: result.files,
      bootstrapRequired: result.bootstrapRequired,
      remoteScriptRefs: result.remoteScriptRefs,
    }),
  );
}
