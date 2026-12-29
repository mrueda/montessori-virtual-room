# Local development

The application uses React, TypeScript, Vite, and Three.js. Installation, validation, and hosting details live here rather than in the visitor-facing README.

Use Node 22 as specified in `.nvmrc`.

```sh
npm ci
npm run dev -- --port 8001 --strictPort
```

The development server binds to `0.0.0.0`. Open the local URL printed by Vite. Network access depends on your host's firewall and port forwarding.

```sh
npm test
npm run format:check
npm run build
npx playwright install chromium
npm run test:e2e
```

Build output is generated in `dist/`. It and local dependencies are ignored. `SESSION_NOTES.md` is local working context and must not be staged or referenced by CI.

`npm run test:e2e` runs the maintained Playwright release suite against the production build. The configuration reads its deployment base from `dist/index.html`, starts Vite Preview, and checks desktop, tablet, and phone layouts. Build first. GitHub Actions installs Chromium and runs the same checks before publishing the artifact. Failed runs retain screenshots and traces for diagnosis.

The suite covers the twenty materials, direct links, narration, keyboard focus, independent demonstrations, saved work, reset, pointer and touch movement, completion, correction, and the 2D fallback. Montessori content still needs educator review. Browser setup follows the [Playwright CI documentation](https://playwright.dev/docs/ci-intro).

Set `CHROMIUM_PATH` to use an existing Chromium executable. Set `APP_URL` to check an already served build without starting Vite Preview. For example:

```sh
CHROMIUM_PATH=/snap/bin/chromium npm run test:e2e
```

## Focused browser checks

Run a specific Playwright file while working on an interaction. The following set covers a round trip between views, working without WebGL, guide audio, and hand movement.

```sh
npm run test:e2e -- classroom.spec.ts guide-links.spec.ts presentation.spec.ts --project=desktop
```

See [architecture](architecture.md), the [activity roadmap](activity-roadmap.md), [geography assets](elementary-activities.md), and [deployment](deployment.md).

## Assets

`scripts/generate-lessons.py` reads the English captions, generates missing lesson clips with local Kokoro 1.0 voices, and keeps existing files unless named with `--replace`. Use the Python environment described in the script and pass the directory containing the model and voices. For a two-speaker clip, use the reported changeover time in `src/content/en/tours.ts`. After changing audio, run `scripts/build-speech-cues.py` to update the volume and mouth movements. The separate material introductions use `scripts/generate-narration.py`.

The standalone Pink Tower icon in `public/brand/mark.svg` is shared by the app, browser tabs and README. Run `sh scripts/build-icons.sh` with gdk-pixbuf installed to export launcher icons after changing the SVG. The manifest uses relative URLs for subpath deployments.
