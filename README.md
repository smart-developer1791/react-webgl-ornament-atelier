<div align="center">

# ✨ Ornament Atelier

**A WebGL glass ornament workshop with SVG engraving and shareable New Year gifts**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](#netlify)
[![MIT License](https://img.shields.io/badge/License-MIT-E3B341?style=for-the-badge)](LICENSE)

*Choose the glass, put an engraving on it, and send someone a little winter keepsake.*

</div>

---

## ✨ Highlights

- Three glass forms with distinct silhouettes and surfaces. Choose a round bauble, a drop, or a fluted ornament.
- Pine, Cranberry, Ice Blue, Amber, and Pearl glass, plus a custom colour picker. Choose brass, silver, or copper for the fittings.
- Evergreen, Winter Sky, and Solstice presets.
- Built-in SVG patterns and an editor for pasting, uploading, previewing, and downloading engraving source.
- A perspective view controlled by mouse, touch, or arrow keys. The garland lights affect the surrounding bokeh, metal, and glass.
- Optional gift dedications, local drafts, and links that open the finished ornament in a recipient view.

## 🎄 Use the workshop

| Control | Action |
| --- | --- |
| **Presets** | Load a coordinated shape, glass colour, fitting, and engraving. |
| **Shape**, **Glass colour**, and **Metal fitting** | Change individual properties of the ornament. |
| **Engraving** / **Edit SVG** | Select a pattern or open the editor. Load a template, paste or upload SVG, then select **Apply engraving**. |
| **Download SVG** | Save the vector source currently shown in the editor. |
| Drag the ornament or focus it and press the arrow keys | Turn and tilt the hanging ornament. |
| **Garland on** / **Garland off** | Change the room lighting and bulb reflections. |
| **Reset view** / **Reset design** | Restore the camera pose or the original appearance. The gift message and saved custom engraving are retained. |

The SVG editor accepts self-contained vector drawings up to 32 KB. Use paths and basic shapes, and outline text before importing. The renderer uses the artwork’s alpha channel to etch the selected pattern with a frosted finish.

## 💌 Send a gift

1. Open the hosted workshop and design your ornament.
2. Expand **Gift message** to add a recipient and optional greeting.
3. Select **Copy gift link** and send the full address, including its `#gift=` fragment.

The gift link carries the shape, materials, lighting, engraving, and dedication. It uses a compressed fragment when supported by the browser. The recipient can rotate the ornament and experiment with the lighting. The editor saves the author's draft in local storage.

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Interface | React 19, TypeScript 5.9, Lucide React, CSS |
| Rendering | Three.js, WebGL2, GLSL, procedural mesh geometry, and Canvas 2D textures |
| State | Browser localStorage and URL fragments |
| Build | Vite 8, npm, Node.js 24.14.0 |
| Hosting | Netlify or Cloudflare Pages |

## 🧱 Architecture

The three profiles generate a glass shell and a matching curved engraving mesh. A physically based material samples the lit backdrop through the glass and reflects a procedural HDR environment. The same garland switch changes the environment, positioned lights, and backdrop bokeh. The cap and loop are independent textured metal meshes. [Three.js physical materials](https://threejs.org/docs/pages/MeshPhysicalMaterial.html)

The scene loads separately from the editor. It renders on demand, caps its frame buffer near 1.28 megapixels, and uses a smaller buffer for transmission. Reduced motion removes interpolation. A still preview adapts to the selected shape, colours, and engraving when the WebGL context is unavailable.

## 🗂️ Project Structure

```text
react-webgl-ornament-atelier/
├── public/
│   ├── fonts/              # Local fonts and licenses
│   ├── atelier.svg
│   └── velvet-boughs.webp
├── src/
│   ├── design/             # Design, SVG import, draft, and share links
│   ├── marks/              # Editable engraving templates
│   ├── scene/              # Glass geometry, fittings, lighting, and rendering
│   ├── ui/                 # Workshop controls, preview, and SVG editor
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .node-version
├── netlify.toml
├── wrangler.jsonc
└── vite.config.ts
```

## 🚀 Local Development

Use the version pinned in [`.node-version`](.node-version).

```bash
npm ci
npm run dev
```

| Script | Action |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run typecheck` | Check TypeScript. |
| `npm run build` | Check types and build the static site to `dist/`. |
| `npm run preview` | Serve the production build locally. |

## 🌐 Deployment

### Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

Push this project to GitHub. In Netlify, choose **Add new project** → **Import an existing project**, connect GitHub, and select the repository and production branch.

| Netlify setting | Value |
| --- | --- |
| Base directory | Leave blank for a standalone repo. Set `react-webgl-ornament-atelier` when the project is inside a larger repo. |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `24.14.0` from `.node-version` |

The build and publish settings are declared in [`netlify.toml`](netlify.toml). [Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

### Cloudflare Pages

[![Open Cloudflare Pages](https://img.shields.io/badge/Deploy_to-Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://dash.cloudflare.com/?to=/:account/workers-and-pages)

Choose **Create application** → **Continue to Pages** → **Import an existing Git repository**. Select the repository and production branch.

| Pages setting | Value |
| --- | --- |
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Leave blank for a standalone repo. Set `react-webgl-ornament-atelier` when the project is inside a larger repo. |

Choose **Save and Deploy**. The output directory is also declared in [`wrangler.jsonc`](wrangler.jsonc). [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)

## 🎨 Credits

The glass meshes, fittings, and engraving templates are drawn by the project. Prata supplies the display lettering and Inter the interface. [Prata license](public/fonts/Prata-OFL.txt) · [Inter license](public/fonts/Inter-LICENSE)

The built-in ImageGen tool produced the photograph used as the [velvet and fir backdrop](public/velvet-boughs.webp).

<details>
<summary>Backdrop prompt</summary>

Photorealistic landscape-format photographic backdrop for a 3D glass ornament workshop. Macro product studio background, deep spruce-green velvet with subtle fine texture and softly uneven diffuse light, darker edges fading into deep green-black. A few out-of-focus natural fir boughs with fine realistic needles appear only along the upper left and upper right perimeter; small hints of dark needles along the outer edges. Keep the central 65% quietly lit, empty, dark emerald-green negative space where an ornament will be rendered later. Premium winter catalogue photography, low-key lighting, realistic shallow depth of field. No ornament, lights, string, snow, text, markings, frame, or watermark.

</details>

## 📄 License

The application code is [MIT](LICENSE). The typefaces follow their respective licenses.
