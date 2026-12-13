import { Router } from "express";

const verzija = process.env.npm_package_version ?? "neznana";

export const potiZdravja = Router();

potiZdravja.get("/", (_req, res) => {
  res.json({
    stanje: "ok",
    verzija,
    cas: new Date().toISOString(),
  });
});