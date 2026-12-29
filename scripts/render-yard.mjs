// Regenerate the three classroom window views after changing the campus.
// Run node scripts/render-yard.mjs with Playwright Chromium installed.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  cacheDir: "node_modules/.vite-yard",
  server: { host: "127.0.0.1", port: 0 },
  plugins: [
    {
      name: "yard-preview",
      load(id) {
        if (id.endsWith("/yard-preview.js"))
          return `
        export * as T from "three";
        export { buildSpace, createFinishes } from "/walkthrough/architecture.ts";
        export { buildYard } from "/walkthrough/school/yard.ts";
        export { skyDome } from "/walkthrough/school/grounds.ts";
        export { entrance } from "/walkthrough/school/entrance.ts";
        export { planting } from "/walkthrough/school/planting.ts";
        export { buildIrrigation } from "/walkthrough/school/irrigation.ts";
        export { campusLighting } from "/walkthrough/school/atmosphere.ts";
      `;
      },
      resolveId(id) {
        if (id === "/yard-preview.js") return id;
      },
    },
  ],
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  for (const [name, x, y, z] of [
    ["upper-yard", 7.7, 5.57, -9.65],
    ["upper-entrance", 7.7, 5.57, 9.65],
    ["classroom-yard", 0, 1.53, -9.6],
  ]) {
    const page = await browser.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") console.error(msg.text());
    });
    await page.route("**/yard-preview.html", (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await page.goto(server.resolvedUrls.local[0] + "yard-preview.html");
    const encoded = await page.evaluate(
      async ({ x, y, z }) => {
        const {
          T,
          buildSpace,
          buildYard,
          skyDome,
          entrance,
          planting,
          buildIrrigation,
          campusLighting,
          createFinishes,
        } = await import("/yard-preview.js");
        const renderer = new T.WebGLRenderer({ antialias: true });
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;
        const scene = new T.Scene();
        const finishes = createFinishes();
        const space = buildSpace(scene, finishes);
        if (z > 0) {
          entrance(space, finishes);
          skyDome(space, finishes, 15);
        } else {
          buildYard(space, finishes);
          planting(space, finishes);
          buildIrrigation(space, finishes);
        }
        space.finish(7);
        campusLighting(scene, z > 0);
        const cube = new T.WebGLCubeRenderTarget(1536);
        const camera = new T.CubeCamera(0.04, 100, cube);
        camera.position.set(x, y, z);
        if (z > 0) camera.rotation.y = Math.PI;
        camera.update(renderer, scene);

        // One 180 x 120 degree texture covers all three windows. Render at
        // pixel centres to avoid a seam where adjacent cube faces meet.
        renderer.setSize(2016, 1344);
        const projection = new T.Scene();
        projection.add(
          new T.Mesh(
            new T.PlaneGeometry(2, 2),
            new T.ShaderMaterial({
              uniforms: { view: { value: cube.texture } },
              vertexShader: `
        varying vec2 coord;
        void main(){
          coord = uv;
          gl_Position = vec4(position,1.0);
        }`,
              fragmentShader: `
        uniform samplerCube view;
        varying vec2 coord;
        void main(){
          float azimuth=(coord.x-.5)*3.14159265;
          float altitude=(coord.y-.5)*2.0943951;
          vec3 ray=vec3(sin(azimuth)*cos(altitude),sin(altitude),-cos(azimuth)*cos(altitude));
          gl_FragColor = textureCube(view,ray);
          #include <colorspace_fragment>
        }`,
            }),
          ),
        );
        renderer.render(projection, new T.Camera());
        return renderer.domElement.toDataURL("image/webp", 0.83);
      },
      { x, y, z },
    );
    await page.close();
    if (!encoded.startsWith("data:image/webp;base64,"))
      throw Error("WebP encoding failed");
    const bytes = Buffer.from(encoded.split(",")[1], "base64");
    const path = "public/assets/" + name + ".webp";
    await writeFile(path, bytes);
    console.log("Generated", path, bytes.length, "bytes");
  }
} finally {
  await browser?.close();
  await server.close();
}
