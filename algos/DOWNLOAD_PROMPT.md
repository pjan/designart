---
name: Localize fxhash/onchfs Artwork
description: >
  Use this to download an fxhash/onchfs artwork into a local `algos/<name>/` folder, rename the main script, localize all script dependencies, and comment out the default URL-parameter bootstrap block.
---

# Localize fxhash/onchfs Artwork

Use this to download an fxhash/onchfs artwork into a local `algos/<name>/` folder, rename the main script, localize all script dependencies, and comment out the default URL-parameter bootstrap block.

## Initialisation prompt
Start by asking for the URL and the NAME.

## Execution
Download the fxhash/onchfs project from this URL:

<URL>

Create a new folder at:

algos/<NAME>

Inside that folder:
1. Save the main artwork script as `<NAME>.js`.
2. Save the page as `<NAME>.html`.
3. Download every script dependency loaded by the original page into the same folder.
4. Update the HTML so all script dependencies are loaded locally with relative `./...` paths.
5. If the HTML contains an inline bootstrap/default-query script that constructs `URLSearchParams`, reads or writes `window.location.search`, or sets default URL params like `cid`, `fxhash`, `fxminter`, `fxiteration`, `fxcontext`, `fxchain`, or `legacy`, keep that whole inline script in the HTML but comment out the entire `<script>...</script>` block. Do not comment out external dependency script tags.
6. Do not leave remote script URLs in the generated HTML.
7. Verify the folder contains all local scripts and scan the generated files for remaining remote script references.
8. Confirm the generated HTML still loads the local dependency scripts and local `<NAME>.js`, while the bootstrap/default-query script is present only inside an HTML comment, without any error being produced. If any errors are being produced due to 5, create a separate bootstrap.js with the minimal content required to fix the rendering.

Use `<NAME>.js` instead of the original main script filename if needed, and make the HTML load `./<NAME>.js`.
