import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.join(__dirname, "website");
const port = Number(process.env.PORT) || 3000;
const host = "0.0.0.0";

const app = express();
app.disable("x-powered-by");

app.use(
  express.static(staticDir, {
    dotfiles: "deny",
    index: "index.html",
    extensions: ["html"],
  })
);

app.use((req, res) => {
  if (req.method === "GET" || req.method === "HEAD") {
    const requested = req.path === "/" ? "index.html" : `${req.path.replace(/^\/+|\/+$/g, "")}.html`;
    const candidate = path.resolve(staticDir, requested);
    if (
      candidate.startsWith(staticDir + path.sep) &&
      fs.existsSync(candidate) &&
      fs.statSync(candidate).isFile()
    ) {
      return res.sendFile(candidate);
    }
  }
  return res.status(404).type("text/plain").send("Not found");
});

app.listen(port, host, () => {
  console.log(`Verve&Co server listening on http://${host}:${port}`);
});
