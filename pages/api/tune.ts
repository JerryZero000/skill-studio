import type { NextApiRequest, NextApiResponse } from "next";
import { tuneIdea } from "../../lib/skill";
import { tuneWithOpenAI } from "../../lib/openai";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  const idea = String(req.body?.idea ?? "").trim();
  if (!idea) return res.status(400).json({ error: "idea is required" });

  if (process.env.OPENAI_API_KEY) {
    try {
      return res.status(200).json({ mode: "openai", ...(await tuneWithOpenAI(idea)) });
    } catch (error) {
      return res.status(200).json({
        mode: "rules-fallback",
        warning: error instanceof Error ? error.message : "OpenAI tune failed",
        ...tuneIdea(idea)
      });
    }
  }

  return res.status(200).json({ mode: "rules", ...tuneIdea(idea) });
}
