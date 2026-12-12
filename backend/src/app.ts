import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { Konfiguracija } from "./konfiguracija.js";
import { potiZdravja } from "./poti/zdravje.js";

export function ustvariAplikacijo(konfiguracija: Konfiguracija): Express {
  const app = express();

  app.disable("x-powered-by");

  app.use(helmet());
  app.use(
    cors({
      origin: konfiguracija.CORS_IZVORI,
      methods: ["GET", "POST", "PUT", "DELETE"],
      allowedHeaders: ["Authorization", "Content-Type"],
      maxAge: 600,
    }),
  );

  app.use(express.json({ limit: "600kb" }));

  app.use("/api/zdravje", potiZdravja);

  return app;
}