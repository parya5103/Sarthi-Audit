import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import * as cheerio from "cheerio";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Web Crawler
  // Extracts HTML, metadata, and linked JS files for auditing
  app.post("/api/crawl", async (req, res) => {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    try {
      console.log(`[Crawler] Fetching: ${url}`);
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SarthiAuditor/1.0'
        },
        timeout: 10000
      });

      const html = response.data;
      const $ = cheerio.load(html);
      
      // Extract visible DOM text
      const visibleText = $('body').text().substring(0, 5000); // Sample
      
      // Extract scripts
      const scripts: string[] = [];
      $('script[src]').each((_, el) => {
        const src = $(el).attr('src');
        if (src) {
          if (src.startsWith('http')) scripts.push(src);
          else {
            try {
              const baseUrl = new URL(url);
              scripts.push(new URL(src, baseUrl.origin).href);
            } catch (e) {}
          }
        }
      });

      // Extract raw code from small inline scripts
      const inlineScripts: string[] = [];
      $('script:not([src])').each((_, el) => {
        inlineScripts.push($(el).html() || "");
      });

      // Map endpoints (basic links for now)
      const endpoints: string[] = [];
      $('a[href]').each((_, el) => {
        const href = $(el).attr('href');
        if (href) endpoints.push(href);
      });

      res.json({
        success: true,
        source: {
          url,
          title: $('title').text(),
          html: html.substring(0, 10000), // Limit size for initial response
          visibleText,
          scripts: scripts.slice(0, 5), // Limit to top 5
          inlineScripts: inlineScripts.slice(0, 5),
          endpoints: [...new Set(endpoints)].slice(0, 20)
        }
      });

    } catch (error: any) {
      console.error(`[Crawler] Error: ${error.message}`);
      res.status(500).json({ error: `Failed to crawl URL: ${error.message}` });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Sarthi Auditor Backend running on http://localhost:${PORT}`);
  });
}

startServer();
