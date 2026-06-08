import type { NextApiRequest, NextApiResponse } from "next";
import { generateSkill, type ResourceKind } from "../../lib/skill";
import { generateWithOpenAI } from "../../lib/openai";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  const resources = (req.body?.resources ?? ["references", "scripts"]) as ResourceKind[];

  if (process.env.OPENAI_API_KEY) {
    try {
      return res.status(200).json({
        mode: "openai",
        ...(await generateWithOpenAI(req.body?.profile ?? "frontend-review", resources, req.body?.idea))
      });
    } catch (error) {
      return res.status(200).json({
        mode: "rules-fallback",
        warning: error instanceof Error ? error.message : "OpenAI generate failed",
        ...generateSkill(req.body?.profile, resources)
      });
    }
  }

  return res.status(200).json({ mode: "rules", ...generateSkill(req.body?.profile, resources) });
}
