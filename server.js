import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

const PUBLIC_FILES = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/style.css", "style.css"],
  ["/app.js", "app.js"],
  ["/data.js", "data.js"],
  ["/tools.js", "tools.js"],
]);

app.get("/healthz", (_req, res) => {
  res.status(200).json({ ok: true });
});

app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return next();
  }
  const fileName = PUBLIC_FILES.get(req.path);
  if (fileName) {
    return res.sendFile(path.join(__dirname, fileName));
  }
  if (!path.extname(req.path)) {
    return res.sendFile(path.join(__dirname, "index.html"));
  }
  return res.status(404).end();
});

app.listen(PORT, HOST, () => {
  console.log(`CYBER//GRID listening on http://${HOST}:${PORT}`);
});
