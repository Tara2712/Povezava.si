import express, { type Express } from "express";

export function ustvariAplikacijo(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "600kb" }));

  app.get("/", (_req, res) => {
    res.json({ sporocilo: "Backend deluje!" });
  });

  return app;
}