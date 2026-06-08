import https from "https";
import { profiles, type GeneratedSkill, type ResourceKind, type SkillFiles, type SkillProfile } from "./skill";

type TuneResult = {
  profile: SkillProfile;
  resources: ResourceKind[];
  description: string;
};

const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

const tuneSchema = {
  type: "object",
  additionalProperties: false,
  required: ["profile_name", "resources", "description"],
  properties: {
    profile_name: { type: "string", enum: Object.keys(profiles) },
    resources: {
      type: "array",
      items: { type: "string", enum: ["references", "scripts", "assets"] },
      minItems: 0
    },
    description: { type: "string" }
  }
};

const generateSchema = {
  type: "object",
  additionalProperties: false,
  required: ["profile_name", "resources", "files", "tests"],
  properties: {
    profile_name: { type: "string", enum: Object.keys(profiles) },
    resources: {
      type: "array",
      items: { type: "string", enum: ["references", "scripts", "assets"] }
    },
    files: {
      type: "object",
      additionalProperties: { type: "string" }
    },
    tests: {
      type: "array",
      items: { type: "string" },
      minItems: 3
    }
  }
};

export async function tuneWithOpenAI(idea: string): Promise<TuneResult> {
  const parsed = await createStructuredResponse<{
    profile_name: string;
    resources: ResourceKind[];
    description: string;
  }>("skill_tune", tuneSchema, [
    "You are Skill Studio, a product that creates Codex skills.",
    "Choose the closest profile, recommend resources, and write a precise trigger description.",
    "Prefer references for domain knowledge, scripts for deterministic or repeated operations, and assets for templates or visual/source assets.",
    `User idea: ${idea}`
  ].join("\n"));

  const profile = profiles[parsed.profile_name] ?? profiles["frontend-review"];
  return {
    profile,
    resources: parsed.resources,
    description: parsed.description
  };
}

export async function generateWithOpenAI(profileName: string, resources: ResourceKind[], idea?: string): Promise<GeneratedSkill> {
  const profile = profiles[profileName] ?? profiles["frontend-review"];
  const parsed = await createStructuredResponse<{
    profile_name: string;
    resources: ResourceKind[];
    files: SkillFiles;
    tests: string[];
  }>("skill_files", generateSchema, [
    "Generate a complete Codex skill package as a JSON file tree.",
    "Every package must include SKILL.md and agents/openai.yaml.",
    "SKILL.md must have YAML frontmatter with only name and description, followed by concise Markdown instructions.",
    "Do not create README.md, CHANGELOG.md, INSTALLATION_GUIDE.md, or unrelated docs.",
    "Use references/ for detailed domain material, scripts/ for deterministic helper code, and assets/ only when requested.",
    `Profile: ${profile.name}`,
    `Profile title: ${profile.title}`,
    `Trigger: ${profile.trigger}`,
    `Output: ${profile.output}`,
    `Requested resources: ${resources.join(", ") || "none"}`,
    idea ? `User idea: ${idea}` : ""
  ].join("\n"));

  return {
    profile: profiles[parsed.profile_name] ?? profile,
    resources: parsed.resources,
    files: parsed.files,
    tests: parsed.tests
  };
}

async function createStructuredResponse<T>(name: string, schema: object, prompt: string): Promise<T> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured");

  const data = await postJson("https://api.openai.com/v1/responses", apiKey, {
    model,
    input: prompt,
    text: {
      format: {
        type: "json_schema",
        name,
        schema,
        strict: true
      }
    }
  });

  const text = extractResponseText(data);
  if (!text) throw new Error("OpenAI response did not include output text");
  return JSON.parse(text) as T;
}

function postJson(url: string, apiKey: string, body: unknown): Promise<any> {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const request = https.request(
      {
        method: "POST",
        hostname: target.hostname,
        path: target.pathname,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        }
      },
      (response) => {
        let raw = "";
        response.on("data", (chunk) => {
          raw += chunk;
        });
        response.on("end", () => {
          let parsed: any;
          try {
            parsed = raw ? JSON.parse(raw) : {};
          } catch (error) {
            reject(error);
            return;
          }
          if (response.statusCode && response.statusCode >= 400) {
            reject(new Error(parsed.error?.message || `OpenAI API error ${response.statusCode}`));
            return;
          }
          resolve(parsed);
        });
      }
    );
    request.on("error", reject);
    request.write(JSON.stringify(body));
    request.end();
  });
}

function extractResponseText(data: any): string {
  if (typeof data.output_text === "string") return data.output_text;
  const output = Array.isArray(data.output) ? data.output : [];
  for (const item of output) {
    const content = Array.isArray(item.content) ? item.content : [];
    for (const part of content) {
      if (typeof part.text === "string") return part.text;
    }
  }
  return "";
}
