/**
 * Runs before `next build` (npm "prebuild").
 *
 * Next.js 15 can leave a `/_next/image` size hanging until the server restarts:
 * when the first visitor asking for it disconnects, the internal read of the
 * file never ends, and every later visitor waits on that same read. This applies
 * the upstream fix (vercel/next.js pull request 98168), which was never released
 * for 15.x: the internal response must not hold the visitor's socket.
 *
 * Delete this file and the "prebuild" script once Next.js includes the fix.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const BROKEN = `const mocked = (0, _mockrequest.createRequestResponseMocks)({
            url: href,
            method: _req.method || 'GET',
            socket: _req.socket,
            maximumResponseBody
        });`;
const FIXED = `const mocked = {
            req: new _mockrequest.MockedRequest({
                url: href,
                method: _req.method || 'GET',
                headers: {},
                socket: _req.socket
            }),
            res: new _mockrequest.MockedResponse({
                maximumResponseBody
            })
        };`;

const file = createRequire(import.meta.url).resolve("next/dist/server/image-optimizer.js");
const code = readFileSync(file, "utf8");

if (code.includes(BROKEN)) {
  writeFileSync(file, code.replace(BROKEN, FIXED));
  console.log("patch-next-image: applied");
} else if (code.includes("new _mockrequest.MockedResponse(")) {
  console.log("patch-next-image: already fixed");
} else {
  console.error(
    "patch-next-image: Next.js changed this code. Check whether pull request 98168 is included, then update or remove scripts/patch-next-image.mjs.",
  );
  process.exit(1);
}
