import express from "express";

const app = express();
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ sporocilo: "Backend deluje!" });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`Strežnik teče na portu ${PORT}`));