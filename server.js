// ============================================
// QA Flow Generator - Backend Server
// ============================================
require("dotenv").config();
const express = require("express");
const cors    = require("cors");

const app  = express();
const PORT = 3001;

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-2.5-flash";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

app.use(cors());
app.use(express.json());
app.use(express.static("."));
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});
app.post("/generate", async (req, res) => {
  try {
    const { prompt } = req.body;

    console.log("Calling Gemini API...");

    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 4000
        }
      })
    });

    const data = await response.json();

    console.log("Gemini response status:", response.status);

    if (!response.ok) {
      throw new Error(data.error?.message || "Gemini API error");
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error("No text returned from Gemini");
    }

    console.log("Success!");
    res.json({ result: text });

  } catch (err) {
    console.error("Server error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});