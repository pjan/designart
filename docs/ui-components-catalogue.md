# UI Control Components Catalogue

Research conducted April 2026. Covers all major headless/component libraries plus design-forward SaaS applications and specialized packages. Intended as a reference for deciding what to add to the plotter primitives library.

## Current plotter primitive set

`Button` · `RangeSlider` · `DropdownSelect` · `ToggleButton` · `CollapsibleSection` · `ControlGroup` · `SidebarCard` · `CardDivider` · `ColorSelector` · `ColorInput` · `GradientSlider` · `picker-coordinator`

---

## Classification key

| Tag | Meaning |
|---|---|
| `standard` | In every major library; expected baseline |
| `specialty` | In 2–4 libraries; deliberate choice needed |
| `domain` | Specific to a use case or business domain |
| `wild` | Emerging, experimental, or unusually creative |

---

## 1 — Selection controls

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Segmented Control | `specialty` | Pill-group of mutually exclusive options. Semantically distinct from tabs — for mode/state switching, not navigation | [Ark](https://ark-ui.com/react/docs/components/segment-group) · [Primer](https://primer.style/components/segmented-control) · [Ant](https://ant.design/components/segmentation) |
| Toggle Button Group | `specialty` | Multiple toggles in a group; single or multi-select mode | [React Aria](https://react-spectrum.adobe.com/react-aria/ToggleButtonGroup.html) · [Radix](https://www.radix-ui.com/primitives/docs/components/toggle-group) |
| Listbox | `standard` | ARIA-native option list; keyboard navigable; single or multi-select | [React Aria](https://react-spectrum.adobe.com/react-aria/ListBox.html) · [Ark](https://ark-ui.com/react/docs/components/listbox) |
| Command Palette | `specialty` | Cmd+K overlay with fuzzy search across all app actions. VS Code / Spotlight model | [cmdk](https://cmdk.paco.me/) · [shadcn/ui](https://ui.shadcn.com/docs/components/command) · [Bits UI](https://bits-ui.com/docs/components/command) |
| Transfer (Dual Listbox) | `specialty` | Two panels; move items between them | [Ant Design](https://ant.design/components/transfer) |
| TreeSelect | `specialty` | Hierarchical dropdown where options are a collapsible tree | [Ant Design](https://ant.design/components/tree-select) |
| Cascader | `specialty` | Multi-level drill-down select — selecting an option reveals the next level | [Ant Design](https://ant.design/components/cascader) |
| SelectPanel | `specialty` | Full overlay panel acting as a select replacement for long lists; includes search + apply/cancel | [GitHub Primer](https://primer.style/components/select-panel) |
| Tag Group / Filter Chips | `specialty` | Row of selectable/dismissible chips; selection-only (no creation) | [React Aria](https://react-spectrum.adobe.com/react-aria/TagGroup.html) · [Ark](https://ark-ui.com/react/docs/components/tags-input) |
| Wheel Picker | `wild` | iOS-style spinning drum — scroll a cylindrical list to select. Uncommon on web | [craft.mxkaske.dev](https://craft.mxkaske.dev/) |
| ChoiceList | `specialty` | Renders as radio group or checkbox group based on a single `allowMultiple` prop | [Shopify Polaris](https://polaris.shopify.com/components/selection-and-input/choice-list) |

---

## 2 — Text and value inputs

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Number Input with Stepper | `specialty` | Increment/decrement buttons + scroll-wheel + keyboard arrows | [Ark](https://ark-ui.com/react/docs/components/number-input) · [React Aria](https://react-spectrum.adobe.com/react-aria/NumberField.html) · [Ant](https://ant.design/components/input-number) |
| PIN / OTP Input | `specialty` | Row of individual character boxes. Auto-advance on type; paste splits across boxes | [Ark](https://ark-ui.com/react/docs/components/pin-input) · [Bits UI](https://bits-ui.com/docs/components/pin-input) · [shadcn/ui](https://ui.shadcn.com/docs/components/input-otp) |
| Tags Input | `specialty` | Type-and-confirm chip creation inline. Separate from Tag Group (which is display/selection only) | [Ark](https://ark-ui.com/react/docs/components/tags-input) · [Melt UI](https://www.melt-ui.com/docs/builders/tags-input) |
| Token Input / Fancy Box | `specialty` | GitHub label style — dropdown + create-new inline, chips with optional rename | [craft.mxkaske.dev](https://craft.mxkaske.dev/post/fancy-box) |
| Search Field | `standard` | Input with built-in clear button and search submission semantics | [React Aria](https://react-spectrum.adobe.com/react-aria/SearchField.html) |
| Password Field | `standard` | Toggle reveal/hide; optional strength meter | [Radix](https://www.radix-ui.com/primitives/docs/components/form) |
| Editable / Inline Edit | `specialty` | Renders as text; click to reveal input in-place; Enter/Escape to confirm/cancel | [Atlassian](https://atlassian.design/components/inline-edit) · [Ark](https://ark-ui.com/react/docs/components/editable) |
| Mentions / @mention Field | `specialty` | Textarea that detects `@` and triggers a floating person-picker at caret position | [Ant Design](https://ant.design/components/mentions) · [Tiptap Mention extension](https://tiptap.dev/docs/editor/extensions/nodes/mention) |
| Autocomplete | `standard` | Text input with async-capable filtered suggestion list | [Ant Design](https://ant.design/components/auto-complete) · [Shopify Polaris](https://polaris.shopify.com/components/selection-and-input/autocomplete) |
| Currency Input | `specialty` | Numeric with thousands separator, decimal scale, prefix/suffix symbol. Raw value separate from display | [react-currency-input-field](https://cchanxzy.github.io/react-currency-input-field/) · [react-number-format](https://s-yadav.github.io/react-number-format/) |
| Phone Number Input | `specialty` | Flag + dial-code dropdown left of input; per-country number mask; E.164 output | [intl-tel-input](https://intl-tel-input.com/) (8k stars) · [react-phone-input-2](https://github.com/bl00mber/react-phone-input-2) |
| IBAN / Bank Account Input | `domain` | 4-char grouping mask; country code drives expected length and mod-97 checksum | [ibantools](https://github.com/Simplify/ibantools) · [validator.js isIBAN](https://github.com/validatorjs/validator.js) |
| Credit Card Input | `domain` | Auto-advances card number → expiry → CVC; card network detection from first digits | [Stripe Elements](https://stripe.com/docs/stripe-js/elements/quickstart) · [react-credit-cards-2](https://github.com/felquis/react-credit-cards-2) |
| Meter | `specialty` | Semantic `<meter>` for a quantity within a known range (battery, storage). Distinct from progress — represents current state, not task completion | [React Aria](https://react-spectrum.adobe.com/react-aria/Meter.html) · [Bits UI](https://bits-ui.com/docs/components/meter) |

---

## 3 — Date, time, and calendar

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Date Picker | `standard` | Calendar popover triggered by an input | [shadcn/ui](https://ui.shadcn.com/docs/components/date-picker) · [Bits UI](https://bits-ui.com/docs/components/date-picker) · [Ark](https://ark-ui.com/react/docs/components/date-picker) |
| Date Range Picker | `specialty` | Two date fields + range calendar; highlights the selected span | [React Aria](https://react-spectrum.adobe.com/react-aria/DateRangePicker.html) · [Melt UI](https://www.melt-ui.com/docs/builders/date-range-picker) · [Bits UI](https://bits-ui.com/docs/components/date-range-picker) |
| Time Field | `specialty` | Segmented: each unit (h/m/s) independently editable via arrow keys. Locale-aware 12/24h | [React Aria](https://react-spectrum.adobe.com/react-aria/TimeField.html) · [Bits UI](https://bits-ui.com/docs/components/time-field) |
| Date + Time Picker | `specialty` | Combined date and time in one control | [Atlassian](https://atlassian.design/components/datetime-picker) · [Ant Design](https://ant.design/components/date-picker) |
| Range Calendar | `specialty` | Grid for selecting contiguous date ranges; React Aria supports 13 calendar systems | [React Aria](https://react-spectrum.adobe.com/react-aria/RangeCalendar.html) · [Melt UI](https://www.melt-ui.com/docs/builders/range-calendar) |
| Date Field | `specialty` | Text-based date entry with segment navigation (no popover) | [React Aria](https://react-spectrum.adobe.com/react-aria/DateField.html) · [Bits UI](https://bits-ui.com/docs/components/date-field) |
| Activity Calendar / Heatmap | `specialty` | GitHub contribution graph — configurable date range, color scale, cell size | [craft.mxkaske.dev](https://craft.mxkaske.dev/post/activity-calendar) |

---

## 4 — Color controls

The plotter already has `ColorSelector`, `ColorInput`, and `GradientSlider`. Listed for completeness.

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Color Swatch Grid | `standard` | Predefined palette of clickable chips | — |
| Color Picker (full) | `specialty` | 2D canvas + hue slider + hex/RGB/HSL input | [react-colorful](https://omgovich.github.io/react-colorful/) (2.8 KB, 12 color models) · [Ark](https://ark-ui.com/react/docs/components/color-picker) |
| Color Area | `specialty` | 2D canvas adjusting two channels simultaneously. Drag a thumb in 2D space | [React Aria](https://react-spectrum.adobe.com/react-aria/ColorArea.html) · [Kobalte](https://kobalte.dev/docs/core/components/color-area) |
| Color Wheel | `specialty` | Circular hue ring. Drag around the ring | [React Aria](https://react-spectrum.adobe.com/react-aria/ColorWheel.html) · [Kobalte](https://kobalte.dev/docs/core/components/color-wheel) |
| Color Slider | `specialty` | Linear gradient slider for one channel (hue, alpha, etc.) | [React Aria](https://react-spectrum.adobe.com/react-aria/ColorSlider.html) |
| Gradient Picker | `specialty` | Gradient bar + draggable stop handles + per-stop color picker + angle input. No dominant library — usually custom-built composing react-colorful + drag handles | — |
| Angle Slider | `wild` | Circular dial for 0–360° angle selection. Useful for rotation, gradient angle, compass. Very uncommon on web | [Ark](https://ark-ui.com/react/docs/components/angle-slider) |

---

## 5 — Sliders and range controls

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Slider (range / dual-thumb) | `specialty` | Two thumbs defining a min–max range | [Radix](https://www.radix-ui.com/primitives/docs/components/slider) · [Ark](https://ark-ui.com/react/docs/components/slider) |
| Vertical Slider | `specialty` | Standard slider rotated 90° | All slider libraries |
| iOS Precision Slider | `wild` | Long-press activates fine-grain mode for pixel-level precision | [uilabs.dev](https://www.uilabs.dev/) · Radix + Framer Motion |
| XY Pad | `wild` | 2D drag surface outputting two normalized values. Found in audio/music tools | Custom build; common in DAW UIs |
| Joystick | `domain` | Virtual thumbstick for touch. Kiosk and game interfaces | [nipplejs](https://yoannmoi.net/nipplejs/) |
| Rating / Star Input | `specialty` | Click or keyboard to select 1–N stars | [Ark](https://ark-ui.com/react/docs/components/rating-group) · [Bits UI](https://bits-ui.com/docs/components/rating-group) · [Ant Design](https://ant.design/components/rate) |

---

## 6 — File and media

| Component | Classification | Notes | Reference |
|---|---|---|---|
| File Upload / Drop Zone | `specialty` | Drag-and-drop target + click-to-browse; type/size filtering; upload progress | [Ark](https://ark-ui.com/react/docs/components/file-upload) · [Shopify Polaris DropZone](https://polaris.shopify.com/components/selection-and-input/drop-zone) |
| Image Cropper | `specialty` | Drag-to-crop + zoom on an uploaded image; outputs cropped data URL | [Ark](https://ark-ui.com/react/docs/components/image-cropper) (preview) |
| Signature Pad | `specialty` | Freehand canvas signature capture; variable-width Bézier strokes; exports PNG/SVG/JSON | [signature_pad](https://github.com/szimek/signature_pad) (11.9k stars) · [Ark](https://ark-ui.com/react/docs/components/signature-pad) |
| Drawing Canvas / Whiteboard | `wild` | Full whiteboard with shape tools, freehand, text, images; embeddable as a component | [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) · [tldraw](https://github.com/tldraw/tldraw) |
| Audio Waveform Scrubber | `domain` | Waveform display with draggable playhead | [wavesurfer.js](https://wavesurfer.xyz/) |
| Timeline Scrubber | `wild` | Horizontal track + playhead + optional range markers. No dominant standalone library; custom build | Custom on dnd-kit or Framer Motion drag |

---

## 7 — Rich content editors

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Markdown Editor | `specialty` | Split write/preview pane; GFM; syntax-highlighted edit surface | [@uiw/react-md-editor](https://github.com/uiwjs/react-md-editor) |
| Rich Text / WYSIWYG Editor | `specialty` | Headless ProseMirror-based. Extensions: tables, code blocks, images, task lists, mentions, slash commands, drag handles, collaborative cursors | [Tiptap](https://tiptap.dev/) · [ProseMirror](https://prosemirror.net/) |
| Code Editor | `specialty` | Syntax highlighting, autocompletion, language selection. **CodeMirror 6** for lightweight embedded use (20+ parsers, MIT); **Monaco** for VS Code–grade DX (IntelliSense, diff view, minimap) | [CodeMirror 6](https://codemirror.net/) · [Monaco](https://microsoft.github.io/monaco-editor/) · [@monaco-editor/react](https://github.com/suren-atoyan/monaco-react) |
| Fancy Textarea | `wild` | Textarea with real-time markdown preview + `@mention` detection triggering a caret-positioned floating picker | [craft.mxkaske.dev](https://craft.mxkaske.dev/post/fancy-area) |
| Virtual Keyboard | `domain` | On-screen keyboard layout; dispatches input events to a bound field. Kiosk / accessibility | [react-simple-keyboard](https://hodgef.com/simple-keyboard/) |

---

## 8 — Geographic and location

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Map Coordinate Picker | `specialty` | Embedded map; click to place/move marker; lat/lng output; optional reverse geocoding | [react-leaflet](https://react-leaflet.js.org/) (OpenStreetMap, no API key) · [Mapbox GL JS](https://docs.mapbox.com/mapbox-gl-js/) |
| Address Autocomplete | `specialty` | Debounced geocoding lookup as-you-type; structured address output (street, city, postal, lat/lng) | [react-google-autocomplete](https://github.com/ErrorPro/react-google-autocomplete) · [mapbox-gl-geocoder](https://github.com/mapbox/mapbox-gl-geocoder) |

---

## 9 — Asset / token pickers

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Emoji Picker | `specialty` | Search + category tabs + skin tone selector; inserts unicode char | [emoji-mart](https://github.com/missive/emoji-mart) (de facto standard: 20+ UI languages, custom emoji, web component) |
| Icon Picker | `specialty` | Search + virtualized grid across 250k+ icons; returns icon ID or SVG string. Built on Iconify | [Iconify](https://iconify.design/) · [@iconify/search-core](https://iconify.design/docs/libraries/search/) |
| Font Picker | `specialty` | Searchable dropdown where each option renders in that font. Lazy-loads previews | [Fontsource](https://fontsource.org/) (self-hosted) · [Google Fonts API](https://developers.google.com/fonts) |
| QR Code | `specialty` | Generates inline QR SVG from a string value | [Ark](https://ark-ui.com/react/docs/components/qr-code) · [Ant Design](https://ant.design/components/qr-code) |

---

## 10 — Structure, layout, and navigation controls

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Resizable Panels / Splitter | `specialty` | Draggable dividers between panels; collapsible sides; keyboard resize; size persistence | [react-resizable-panels](https://github.com/bvaughn/react-resizable-panels) · [Ark](https://ark-ui.com/react/docs/components/splitter) |
| Kanban / Sortable Board | `specialty` | Multi-container drag-and-drop with keyboard accessibility | [dnd-kit](https://dndkit.com/) · [Atlassian pragmatic-dnd](https://atlassian.design/components/pragmatic-drag-and-drop/) |
| TreeView | `specialty` | Hierarchical expand/collapse tree; keyboard navigation; loading states | [GitHub Primer](https://primer.style/components/tree-view) · [Ark](https://ark-ui.com/react/docs/components/tree-view) · [React Aria](https://react-spectrum.adobe.com/react-aria/Tree.html) |
| Table with Row Reorder | `specialty` | Data table where rows can be dragged to new positions | [Atlassian DynamicTable](https://atlassian.design/components/dynamic-table) |
| Table of Contents | `specialty` | Scroll-spy TOC that highlights the current heading | [Melt UI](https://www.melt-ui.com/docs/builders/table-of-contents) |
| Steps / Wizard Stepper | `specialty` | Linear progress indicator for multi-step flows; past steps clickable | [Ark](https://ark-ui.com/react/docs/components/steps) · [Ant Design](https://ant.design/components/steps) |
| Tour / Onboarding Walkthrough | `specialty` | Step-by-step overlay highlighting elements with spotlight + tooltip + prev/next | [Ark](https://ark-ui.com/react/docs/components/tour) · [Driver.js](https://driverjs.com/) · [Shepherd.js](https://shepherdjs.dev/) |
| Floating Panel | `wild` | Non-modal draggable inspector/palette window | [Ark](https://ark-ui.com/react/docs/components/floating-panel) |
| Blanket | `wild` | The scrim/dimming overlay exposed as a standalone composable primitive — almost no other system surfaces this | [Atlassian](https://atlassian.design/components/blanket) |
| Scroll Area | `specialty` | Custom-styled scrollbar without breaking native scroll | [Radix](https://www.radix-ui.com/primitives/docs/components/scroll-area) |
| IndexFilters | `domain` | Compound control: search input + filter chips + sort dropdown + saved-view tabs in one bar. Shopify merchant resource list pattern | [Shopify Polaris](https://polaris.shopify.com/components/selection-and-input/index-filters) |

---

## 11 — Specialty interactive display

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Timer | `specialty` | Countdown/elapsed display with start/stop/reset; HH:MM:SS. Cooking, auctions, workouts | [Ark](https://ark-ui.com/react/docs/components/timer) |
| Marquee | `specialty` | Infinite auto-scroll of content (logos, cards). Horizontal or vertical | [Ark](https://ark-ui.com/react/docs/components/marquee) · [Magic UI](https://magicui.design/docs/components/marquee) |
| Spotlight / Onboarding Overlay | `specialty` | Dims the page and focuses attention on one element for guided onboarding | [Atlassian](https://atlassian.design/components/spotlight) |
| Inline Edit | `specialty` | Text that becomes an editable input on click; saves on blur/Enter; cancels on Escape. Common in issue trackers | [Atlassian](https://atlassian.design/components/inline-edit) · [Ark Editable](https://ark-ui.com/react/docs/components/editable) |
| Toggle Switch with Loading State | `specialty` | Toggle stays pending/spinner until async operation resolves. Honest UX pattern most libraries skip | [GitHub Primer](https://primer.style/components/toggle-switch) |
| Clipboard Button | `specialty` | Copy-to-clipboard with animated state feedback (copy icon → checkmark) | [Ark](https://ark-ui.com/react/docs/components/clipboard) |
| Before/After Image Slider | `specialty` | Drag a handle between two overlaid images to compare them | [Magic UI](https://magicui.design/docs/components/image-comparison) · [Aceternity](https://ui.aceternity.com/) |
| Lens / Magnifier | `specialty` | Circular magnifying glass that follows cursor over an image | [Magic UI](https://magicui.design/docs/components/lens) |

---

## 12 — Wild, experimental, and motion-heavy

| Component | Classification | Notes | Reference |
|---|---|---|---|
| Placeholders Vanish Input | `wild` | On submit, typed text dissolves with a particle animation | [Aceternity UI](https://ui.aceternity.com/components/placeholders-and-vanish-input) |
| Gooey Input | `wild` | Input field with fluid/gooey morphing animation on focus/submit | [uilabs.dev](https://www.uilabs.dev/) |
| Elastic Spring Card | `wild` | Card expands with spring physics on hover/tap to reveal hidden content | [uilabs.dev](https://www.uilabs.dev/) · Framer Motion |
| Two-State Animated Popover | `wild` | Popover morphs smoothly between two content states with shared-layout animation | [uilabs.dev](https://www.uilabs.dev/) |
| Dynamic Settings Panel | `wild` | Toggle options cause adjacent controls to animate in/out with blur + spring reflow | [uilabs.dev](https://www.uilabs.dev/) |
| iOS Precision Slider | `wild` | Hold the slider to enter fine-grain mode — track zooms in for pixel-level precision | [uilabs.dev](https://www.uilabs.dev/) |
| Floating Dock | `wild` | macOS-style icon row with magnification on hover | [Magic UI](https://magicui.design/docs/components/dock) |
| Tracing Beam | `wild` | SVG beam that traces scroll position down the left edge of a content column | [Aceternity](https://ui.aceternity.com/components/tracing-beam) |
| Canvas Reveal Effect | `wild` | Dot-grid mask that expands from cursor on hover, revealing content underneath | [Aceternity](https://ui.aceternity.com/components/canvas-reveal-effect) |
| Voice Input | `wild` | Press-and-hold microphone; live transcript streams to input via `window.SpeechRecognition`. No dominant React package | [react-speech-recognition](https://github.com/JamesBrill/react-speech-recognition) · [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) |
| Gesture Swipe Drawer | `wild` | Bottom sheet with configurable snap points and swipe-to-dismiss | [vaul](https://vaul.emilkowal.ski/) (Emil Kowalski) |
| Payment Element | `domain` | Stripe's shape-shifting widget: a single embed that renders entirely different input UIs (card form, SEPA IBAN, iDEAL bank picker, wallet buttons) based on selected payment method | [Stripe Elements](https://stripe.com/docs/stripe-js/elements/quickstart) |
| XY Pad | `wild` | 2D drag surface outputting two normalized values. Standard in audio DAWs | Custom build on pointer events |
| Webcam Pixel Grid | `wild` | Uses live webcam feed to drive a real-time pixel/ASCII grid | Experimental |
| Drawing Canvas / Whiteboard | `wild` | Embeddable full whiteboard with multi-user collaborative editing via CRDTs | [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) · [tldraw](https://github.com/tldraw/tldraw) |

---

## Priority ranking

Ranked by decreasing importance. Weights: **universality** (how many app types need it), **absence pain** (how wrong it is to improvise), **build complexity** (how much value a pre-built component saves). The plotter's parameter-editing context gives a small boost to numeric inputs, sliders, and color controls.

The original ranking was missing 22 catalogue items; all are included here. Two items appear in this ranking but not in the catalogue sections above: **Inline / Contextual Toolbar** (marked `†`) and the catalogue contains four duplicated entries that are resolved to single ranking entries (Inline Edit, iOS Precision Slider, XY Pad, Drawing Canvas).

---

### Tier 1 — Fill these gaps first

These are missing from the existing plotter primitive set and represent the highest-frequency patterns across web applications. Absence is immediately felt.

| # | Component |
|---|---|
| 1 | Number Input with Stepper | DONE
| 2 | Segmented Control | DONE
| 3 | Tags Input |
| 4 | Editable / Inline Edit |
| 5 | Command Palette | 
| 6 | Search Field |
| 7 | Password Field | DONE
| 8 | File Upload / Drop Zone |
| 9 | Toggle Switch with Loading State | DONE
| 10 | PIN / OTP Input | DONE
| 11 | Resizable Panels / Splitter |
| 12 | Meter |
| 13 | Clipboard Button |

---

### Tier 2 — High value, specific gap

Needed in most apps but only once a specific feature area is reached. Non-trivial to build correctly — especially the date/time suite and accessible drag interactions.

| # | Component |
|---|---|
| 14 | Date Picker |
| 15 | Time Field |
| 16 | Date Range Picker |
| 17 | Date + Time Picker |
| 18 | Autocomplete |
| 19 | Toggle Button Group |
| 20 | Slider (range / dual-thumb) | DONE
| 21 | Rating / Star Input |
| 22 | Listbox |
| 23 | Tag Group / Filter Chips | DONE
| 24 | Scroll Area |
| 25 | Steps / Wizard Stepper |
| 26 | Tour / Onboarding Walkthrough |
| 27 | Image Cropper |
| 28 | Signature Pad |
| 29 | Kanban / Sortable Board |
| 30 | TreeView |
| 31 | Range Calendar |
| 32 | Date Field |
| 33 | Color Picker (full) | DONE
| 34 | Color Slider | N/A

---

### Tier 3 — Worthwhile specialty

Deliberate additions for specific product capabilities. Each is the correct solution for its domain — improvising produces noticeably worse UX.

| # | Component |
|---|---|
| 35 | Angle Slider |
| 36 | Before/After Image Slider |
| 37 | Gradient Picker |
| 38 | Color Area (2D canvas) | N/A
| 39 | Color Wheel | N/A
| 40 | Color Swatch Grid |
| 41 | Emoji Picker |
| 42 | Icon Picker |
| 43 | Markdown Editor |
| 44 | Inline / Contextual Toolbar `†` |
| 45 | Mentions / @mention Field |
| 46 | Floating Panel |
| 47 | Blanket |
| 48 | Activity Calendar / Heatmap |
| 49 | Wheel Picker |
| 50 | Spotlight / Onboarding Overlay |
| 51 | Vertical Slider |
| 52 | Table with Row Reorder |
| 53 | Table of Contents |
| 54 | Rich Text / WYSIWYG Editor |
| 55 | Code Editor |

`†` Present in the original priority ranking but not listed as a standalone entry in the catalogue sections above.

---

### Tier 4 — Domain-specific; add when the domain is in scope

Correct and necessary within their domain; low value outside it. Most have a strong existing library to wrap rather than building from scratch.

| # | Component |
|---|---|
| 56 | Currency Input |
| 57 | Phone Number Input |
| 58 | Address Autocomplete |
| 59 | Map Coordinate Picker |
| 60 | Marquee |
| 61 | Timer |
| 62 | Lens / Magnifier |
| 63 | Virtual Keyboard |
| 64 | IBAN / Bank Account Input |
| 65 | Credit Card Input |
| 66 | Font Picker |
| 67 | QR Code |
| 68 | Gesture Swipe Drawer |
| 69 | SelectPanel |
| 70 | Transfer (Dual Listbox) |
| 71 | TreeSelect |
| 72 | Cascader |
| 73 | ChoiceList |
| 74 | IndexFilters |
| 75 | Fancy Textarea |

---

### Tier 5 — Wild / experimental; add for delight or specific brand moments

Highest implementation cost relative to typical need. Correct choices for specific creative, experimental, or domain-specialist products.

| # | Component |
|---|---|
| 76 | iOS Precision Slider |
| 77 | XY Pad |
| 78 | Token Input / Fancy Box |
| 79 | Dynamic Settings Panel |
| 80 | Joystick |
| 81 | Drawing Canvas / Whiteboard |
| 82 | Audio Waveform Scrubber |
| 83 | Timeline Scrubber |
| 84 | Voice Input |
| 85 | Payment Element |
| 86 | Webcam Pixel Grid |
| 87 | Floating Dock |
| 88 | Gooey Input |
| 89 | Elastic Spring Card |
| 90 | Two-State Animated Popover |
| 91 | Tracing Beam |
| 92 | Canvas Reveal Effect |
| 93 | Placeholders Vanish Input |

---

## Source libraries and design systems

| Source | Type | URL |
|---|---|---|
| Radix UI Primitives | Headless / React | https://www.radix-ui.com/primitives |
| shadcn/ui | Recipes on Radix / React | https://ui.shadcn.com |
| Ant Design | Full-featured / React | https://ant.design |
| Melt UI | Headless / Svelte | https://www.melt-ui.com |
| Bits UI | Headless / Svelte | https://bits-ui.com |
| Ark UI | Headless / multi-framework | https://ark-ui.com |
| React Aria (Adobe) | Headless / React | https://react-spectrum.adobe.com/react-aria |
| Kobalte | Headless / Solid.js | https://kobalte.dev |
| Base UI (MUI) | Headless / React | https://base-ui.com |
| Headless UI (Tailwind Labs) | Headless / React+Vue | https://headlessui.com |
| Shopify Polaris | Full-featured / React | https://polaris.shopify.com/components |
| GitHub Primer | Full-featured / React | https://primer.style/components |
| Atlassian Design System | Full-featured / React | https://atlassian.design/components |
| Stripe Elements | Payment / framework-agnostic | https://stripe.com/docs/stripe-js/elements/quickstart |
| Stripe Element demo | Live demo | https://checkout.stripe.dev/elements |
| Aceternity UI | Animated / React | https://ui.aceternity.com |
| Magic UI | Animated / React | https://magicui.design |
| uilabs.dev | Experimental / React | https://www.uilabs.dev |
| craft.mxkaske.dev | Experimental / React | https://craft.mxkaske.dev |
| dnd-kit | Drag and drop / React | https://dndkit.com |
| pragmatic-drag-and-drop | Drag and drop / framework-agnostic | https://atlassian.design/components/pragmatic-drag-and-drop |
| signature_pad | Canvas signature | https://github.com/szimek/signature_pad |
| Tiptap | Rich text editor | https://tiptap.dev |
| CodeMirror 6 | Code editor | https://codemirror.net |
| Monaco Editor | Code editor (VS Code) | https://microsoft.github.io/monaco-editor |
| cmdk | Command palette | https://cmdk.paco.me |
| emoji-mart | Emoji picker | https://github.com/missive/emoji-mart |
| intl-tel-input | Phone input | https://intl-tel-input.com |
| react-colorful | Color picker | https://omgovich.github.io/react-colorful |
| react-leaflet | Map / OpenStreetMap | https://react-leaflet.js.org |
| Mapbox GL JS | Map / Mapbox | https://docs.mapbox.com/mapbox-gl-js |
| ibantools | IBAN validation | https://github.com/Simplify/ibantools |
| wavesurfer.js | Audio waveform | https://wavesurfer.xyz |
| vaul | Swipe drawer | https://vaul.emilkowal.ski |
| nipplejs | Virtual joystick | https://yoannmoi.net/nipplejs |
| Fontsource | Self-hosted fonts | https://fontsource.org |
| Iconify | Icon search + delivery | https://iconify.design |
