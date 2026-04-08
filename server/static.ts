import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath, { index: false }));

  const indexPath = path.resolve(distPath, "index.html");
  const indexTemplate = fs.readFileSync(indexPath, "utf-8");

  app.use("/{*path}", (_req, res) => {
    const nonce = res.locals.cspNonce;
    if (nonce) {
      const nonced = indexTemplate.replace(/<script/g, `<script nonce="${nonce}"`);
      res.status(200).set({ "Content-Type": "text/html" }).end(nonced);
    } else {
      res.sendFile(indexPath);
    }
  });
}
