import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.join(__dirname, "website");
const notFoundPage = path.join(staticDir, "404.html");
const port = Number(process.env.PORT) || 3000;
const host = "0.0.0.0";

const app = express();
app.disable("x-powered-by");

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  next();
});

app.use((req, res, next) => {
  if (/\.md$/i.test(req.path)) {
    return res.status(404).type("text/plain").send("Not found");
  }
  return next();
});

const firebaseConfigPath = path.join(__dirname, "firebase-applet-config.json");
app.get("/firebase-applet-config.json", (_req, res) => {
  if (!fs.existsSync(firebaseConfigPath)) {
    return res.status(404).type("application/json").send({ error: "Not configured" });
  }
  return res.type("application/json").sendFile(firebaseConfigPath);
});

app.use(
  express.static(staticDir, {
    dotfiles: "deny",
    index: "index.html",
    extensions: ["html"],
    setHeaders(res, filePath) {
      if (filePath.endsWith(".webmanifest")) {
        res.type("application/manifest+json");
      }
    },
  })
);

app.use((req, res) => {
  if (req.method === "GET" || req.method === "HEAD") {
    const clean = req.path.replace(/^\/+|\/+$/g, "");
    const candidate = path.resolve(staticDir, `${clean || "index"}.html`);
    if (
      candidate.startsWith(staticDir + path.sep) &&
      fs.existsSync(candidate) &&
      fs.statSync(candidate).isFile()
    ) {
      return res.sendFile(candidate);
    }

    const acceptsHtml = req.accepts(["html", "json", "text"]) === "html";
    if (acceptsHtml && !path.extname(req.path) && fs.existsSync(notFoundPage)) {
      return res.status(404).sendFile(notFoundPage);
    }
  }
  return res.status(404).type("text/plain").send("Not found");
});

app.listen(port, host, () => {
  console.log(`Verve&Co server listening on http://${host}:${port}`);
});
