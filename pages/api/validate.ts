import type { NextApiRequest, NextApiResponse } from "next";
import { validateSkill, type ResourceKind, type SkillFiles } from "../../lib/skill";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!req.body?.files) return res.status(400).json({ error: "files is required" });
  return res.status(200).json(validateSkill(req.body.files as SkillFiles, req.body.profile, (req.body.resources ?? ["references", "scripts"]) as ResourceKind[]));
}
