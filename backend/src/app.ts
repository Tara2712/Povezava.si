import express, { type Express } from "express";
import { potiZdravja } from "./poti/zdravje.js";

export function ustvariAplikacijo(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "600kb" }));

  app.use("/api/zdravje", potiZdravja);

  return app;
}