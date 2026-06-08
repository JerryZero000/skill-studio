export type ResourceKind = "references" | "scripts" | "assets";

export type SkillProfile = {
  name: string;
  title: string;
  idea: string;
  description: string;
  trigger: string;
  output: string;
  shortDescription: string;
  defaultPrompt: string;
  focus: string[];
  tests: string[];
  signals: string[];
  excludes: string[];
};

export type SkillFiles = Record<string, string>;

export type GeneratedSkill = {
  profile: SkillProfile;
  resources: ResourceKind[];
  files: SkillFiles;
  tests: string[];
};

export const profiles: Record<string, SkillProfile> = {
  "frontend-review": {
    name: "frontend-review",
    title: "Frontend Review",
    idea: "我想做一个帮我审查前端代码的 skill，重点检查 UI 还原度、响应式问题、可访问性、明显的交互 bug，并输出带文件位置的 review 结果。",
    description:
      "Review frontend implementations for visual fidelity, responsive layout, accessibility, and interaction defects. Use when Codex is asked to inspect UI code, compare an implementation with a design, test responsive behavior, or produce code-review findings for frontend user experience issues.",
    trigger: "当用户要求审查前端实现、UI 细节、响应式布局或可访问性问题时使用。",
    output: "按严重程度排序的 review findings，包含文件路径、行号、风险和建议。",
    shortDescription:
      "Review frontend implementations for UI fidelity, responsive behavior, accessibility, and interaction issues.",
    defaultPrompt:
      "Review this frontend implementation and report the highest-impact UI, responsive, accessibility, and interaction issues first.",
    focus: [
      "Visual fidelity: spacing, alignment, typography, contrast, and state styling.",
      "Responsive layout: mobile, tablet, and desktop breakpoints.",
      "Accessibility: keyboard access, labels, focus states, semantic structure, and contrast.",
      "Interaction defects: broken controls, unreachable states, layout shifts, and stale UI."
    ],
    tests: [
      "帮我 review 这个 React 页面，看看移动端有没有布局问题。",
      "这个实现和 Figma 不太一致，你帮我找出 UI 还原问题。",
      "帮我检查这个接口有没有 SQL 注入风险。"
    ],
    signals: ["前端", "ui", "UI", "React", "页面", "移动端", "响应式", "Figma", "还原", "布局", "交互", "可访问"],
    excludes: ["SQL", "接口", "后端", "数据库", "安全", "注入", "架构"]
  },
  "pdf-processing": {
    name: "pdf-processing",
    title: "PDF Processing",
    idea: "我想做一个处理 PDF 的 skill，可以提取文本、旋转页面、合并拆分文件、生成处理报告，并在复杂操作时优先使用脚本保证稳定。",
    description:
      "Process PDF files with repeatable extraction, rotation, splitting, merging, and reporting workflows. Use when Codex needs to inspect, transform, or create deterministic utilities for PDF documents while preserving clear validation steps.",
    trigger: "当用户要求提取、旋转、拆分、合并或批量处理 PDF 文件时使用。",
    output: "处理后的 PDF 文件、提取结果或操作报告，包含输入输出路径和验证说明。",
    shortDescription: "Process PDF files with extraction, rotation, splitting, merging, and validation workflows.",
    defaultPrompt: "Process this PDF task using deterministic steps, preserve file paths clearly, and report validation results.",
    focus: [
      "Choose a structured PDF library instead of ad hoc byte or string edits.",
      "Preserve page order, rotation metadata, and output filenames clearly.",
      "Validate page counts and output existence after transformation.",
      "Use scripts for repeatable or fragile PDF operations."
    ],
    tests: [
      "帮我把这个 PDF 的第 2 页旋转 90 度。",
      "提取这份合同 PDF 的文字并整理成 Markdown。",
      "帮我给这个 React 页面做 UI review。"
    ],
    signals: ["PDF", "pdf", "文档", "页面旋转", "旋转", "合并", "拆分", "提取文本", "页码", "合同"],
    excludes: ["React", "前端", "UI", "接口", "SQL"]
  },
  "sop-builder": {
    name: "sop-builder",
    title: "SOP Builder",
    idea: "我想做一个把公司流程资料整理成 SOP 的 skill，可以从会议纪要、聊天记录和文档里生成步骤、检查清单、FAQ 和培训材料。",
    description:
      "Turn messy process notes, meeting records, chat logs, and internal documents into concise SOPs, checklists, FAQs, and training materials. Use when Codex is asked to standardize company workflows or convert operational knowledge into reusable procedures.",
    trigger: "当用户要求把流程资料、会议纪要、聊天记录或内部文档整理成 SOP、清单、FAQ 或培训材料时使用。",
    output: "结构化 SOP、执行检查清单、常见问题和培训摘要。",
    shortDescription: "Convert operational notes and internal knowledge into SOPs, checklists, FAQs, and training material.",
    defaultPrompt: "Turn this operational material into a concise SOP with steps, checks, owners, and reusable FAQs.",
    focus: [
      "Identify roles, prerequisites, steps, decision points, and handoffs.",
      "Keep SOPs operational, concise, and easy to execute.",
      "Separate uncertain assumptions from facts found in the source material.",
      "Create checklists and FAQs when they make repeated execution easier."
    ],
    tests: [
      "把这些客服聊天记录整理成新人培训 SOP。",
      "根据这份会议纪要生成执行检查清单。",
      "帮我旋转这个 PDF 的第一页。"
    ],
    signals: ["SOP", "流程", "会议纪要", "聊天记录", "培训", "检查清单", "FAQ", "新人", "操作手册"],
    excludes: ["PDF", "旋转", "React", "SQL", "代码"]
  }
};

export function tuneIdea(idea: string) {
  const resources = new Set<ResourceKind>(["references"]);
  if (/脚本|script|批量|稳定|deterministic|文件|pdf|处理|转换|合并|拆分/i.test(idea)) resources.add("scripts");
  if (/模板|素材|图片|截图|品牌|设计|asset/i.test(idea)) resources.add("assets");

  let profile = profiles["frontend-review"];
  if (/pdf|PDF|文档|合同/.test(idea)) profile = profiles["pdf-processing"];
  else if (/sop|SOP|流程|会议|培训|检查清单|FAQ/i.test(idea)) profile = profiles["sop-builder"];
  else if (/前端|ui|UI|react|figma|响应式|review/i.test(idea)) profile = profiles["frontend-review"];

  return {
    profile,
    resources: Array.from(resources),
    description: profile.description
  };
}

export function generateSkill(profileName: string, resources: ResourceKind[]): GeneratedSkill {
  const profile = profiles[profileName] ?? profiles["frontend-review"];
  const files: SkillFiles = {
    "SKILL.md": skillMarkdown(profile, resources),
    "agents/openai.yaml": openaiYaml(profile)
  };

  if (resources.includes("references")) files["references/checklist.md"] = checklist(profile);
  if (resources.includes("scripts")) files[`scripts/${profile.name}.js`] = helperScript(profile);
  if (resources.includes("assets")) files["assets/.gitkeep"] = "";

  return { profile, resources, files, tests: profile.tests };
}

export function skillMarkdown(profile: SkillProfile, resources: ResourceKind[]) {
  return `---
name: ${profile.name}
description: ${profile.description}
---

# ${profile.title}

Use this skill for: ${profile.trigger}

## Workflow

1. Inspect the user's request and identify the target artifacts, inputs, constraints, and expected output.
2. Read only the files or references needed to understand the task.
3. Choose the most deterministic workflow available for fragile or repeatable operations.
4. Produce the requested output with clear source, path, or assumption notes.
5. Validate the result and report any residual risks or untested surfaces.

## Focus

${profile.focus.map((item) => `- ${item}`).join("\n")}

## Output Format

${profile.output}

## Resources

${resources.includes("references") ? "- Read `references/checklist.md` when a deeper checklist is needed.\n" : ""}${
    resources.includes("scripts") ? `- Run \`scripts/${profile.name}.js\` only when a deterministic helper would save time.\n` : ""
  }${resources.includes("assets") ? "- Use `assets/` for supplied templates, snapshots, or supporting files.\n" : ""}`.trim();
}

export function openaiYaml(profile: SkillProfile) {
  return `display_name: ${profile.title}
short_description: ${profile.shortDescription}
default_prompt: ${profile.defaultPrompt}`;
}

export function checklist(profile: SkillProfile) {
  return `# ${profile.title} Checklist

Use this reference only when the task needs a deeper pass.

${profile.focus.map((item) => `- ${item}`).join("\n")}`;
}

export function helperScript(profile: SkillProfile) {
  return `console.log("Helper script for ${profile.name}");
console.log("Replace this with deterministic task logic when the workflow is fragile or repeated.");`;
}

export function validateSkill(files: SkillFiles, profileName: string, resources: ResourceKind[]) {
  const profile = profiles[profileName] ?? profiles["frontend-review"];
  const skill = files["SKILL.md"] ?? "";
  const yaml = files["agents/openai.yaml"] ?? "";
  const checks = [
    { title: "SKILL.md frontmatter", ok: /^---\n[\s\S]*?\n---/.test(skill), detail: "需要以 YAML frontmatter 开头。" },
    { title: "Skill name", ok: skill.includes(`name: ${profile.name}`), detail: `当前模板期望 name 为 ${profile.name}。` },
    { title: "Trigger description", ok: /description:\s+.{80,}/.test(skill), detail: "description 应足够具体。" },
    { title: "UI metadata", ok: yaml.includes("display_name:") && yaml.includes("default_prompt:"), detail: "需要 openai.yaml UI metadata。" },
    { title: "No extra docs", ok: !/README\.md|CHANGELOG\.md|INSTALLATION/i.test(Object.keys(files).join(" ")), detail: "避免无关文档。" },
    {
      title: "References",
      ok: !resources.includes("references") || Object.keys(files).some((file) => file.startsWith("references/")),
      detail: "选择 references 时应包含引用文件。"
    },
    {
      title: "Scripts",
      ok: !resources.includes("scripts") || Object.keys(files).some((file) => file.startsWith("scripts/")),
      detail: "选择 scripts 时应包含脚本。"
    },
    { title: "Concise body", ok: skill.length < 5000, detail: "SKILL.md 建议保持简洁。" }
  ];

  const passed = checks.filter((check) => check.ok).length;
  return {
    checks,
    score: Math.round((passed / checks.length) * 100)
  };
}
