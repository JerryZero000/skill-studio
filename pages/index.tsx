import Head from "next/head";
import { useMemo, useState } from "react";
import { generateSkill, profiles, tuneIdea, validateSkill, type ResourceKind, type SkillFiles } from "../lib/skill";

const initialResources: ResourceKind[] = ["references", "scripts"];
const initial = generateSkill("frontend-review", initialResources);

export default function Home() {
  const [idea, setIdea] = useState(initial.profile.idea);
  const [profileName, setProfileName] = useState(initial.profile.name);
  const [resources, setResources] = useState<ResourceKind[]>(initialResources);
  const [files, setFiles] = useState<SkillFiles>(initial.files);
  const [activeFile, setActiveFile] = useState("SKILL.md");
  const [tests, setTests] = useState(initial.tests.join("\n"));
  const [notice, setNotice] = useState("v0.2 已迁到 Next 12：可在当前 Node 14 环境运行，API 形状已预留。");
  const [mode, setMode] = useState("rules");
  const [busy, setBusy] = useState(false);

  const profile = profiles[profileName] ?? profiles["frontend-review"];
  const validation = useMemo(() => validateSkill(files, profile.name, resources), [files, profile.name, resources]);
  const fileNames = Object.keys(files);

  async function generate(profileKey = profileName, selectedResources = resources) {
    setBusy(true);
    const result = await postJson<ReturnType<typeof generateSkill> & { mode?: string; warning?: string }>("/api/generate", {
      profile: profileKey,
      resources: selectedResources,
      idea
    }).catch((error) => {
      setNotice(`API 生成失败，已使用本地规则：${error.message}`);
      return { mode: "rules-local", ...generateSkill(profileKey, selectedResources) };
    });
    setProfileName(result.profile.name);
    setFiles(result.files);
    setActiveFile("SKILL.md");
    setTests(result.tests.join("\n"));
    setMode(result.mode ?? "rules");
    setNotice(result.warning ? `已回落到规则生成：${result.warning}` : `已生成 ${result.profile.name} skill 包。`);
    setBusy(false);
  }

  async function tune() {
    setBusy(true);
    const tuned = await postJson<ReturnType<typeof tuneIdea> & { mode?: string; warning?: string }>("/api/tune", { idea }).catch((error) => {
      setNotice(`API Tune 失败，已使用本地规则：${error.message}`);
      return { mode: "rules-local", ...tuneIdea(idea) };
    });
    setResources(tuned.resources);
    setMode(tuned.mode ?? "rules");
    await generate(tuned.profile.name, tuned.resources);
    setNotice(tuned.warning ? `Tune 回落到规则：${tuned.warning}` : `Tune 完成：建议 ${tuned.profile.name}，资源 ${tuned.resources.join(", ")}。`);
    setBusy(false);
  }

  function updateFile(value: string) {
    setFiles((current) => ({ ...current, [activeFile]: value }));
  }

  function addFile(kind: "reference" | "script") {
    const path = kind === "reference" ? uniquePath(files, "references/notes.md") : uniquePath(files, `scripts/${profile.name}-helper.js`);
    const content =
      kind === "reference"
        ? `# Notes\n\nAdd reference material for ${profile.title}.\n`
        : `console.log("Helper script for ${profile.name}");\n`;
    setFiles((current) => ({ ...current, [path]: content }));
    setActiveFile(path);
    setNotice(`已新增 ${path}。`);
  }

  function removeFile() {
    if (activeFile === "SKILL.md" || activeFile === "agents/openai.yaml") return;
    const removed = activeFile;
    setFiles((current) => {
      const next = { ...current };
      delete next[removed];
      return next;
    });
    setActiveFile("SKILL.md");
    setNotice(`已删除 ${removed}。`);
  }

  function exportJson() {
    download(`${profile.name}-draft.json`, JSON.stringify({ profileName, resources, files, tests, idea }, null, 2), "application/json");
  }

  return (
    <>
      <Head>
        <title>Skill Studio v0.2</title>
        <meta name="description" content="Generate, edit, validate, and export Codex skills." />
      </Head>
      <main className="shell">
        <header className="topbar">
        <div>
          <h1>Skill Studio v0.2</h1>
          <p>Next.js app skeleton for AI-generated Codex skills.</p>
        </div>
        <div className="actions">
          <button disabled={busy} onClick={tune}>{busy ? "Working..." : "Tune Prompt"}</button>
          <button disabled={busy} onClick={() => generate()}>Generate</button>
          <button onClick={exportJson}>Save Draft</button>
        </div>
      </header>

      <section className="grid">
        <aside className="panel">
          <h2>需求</h2>
          <label>
            Skill idea
            <textarea value={idea} onChange={(event) => setIdea(event.target.value)} />
          </label>

          <h2>模板</h2>
          <div className="templateList">
            {Object.values(profiles).map((item) => (
              <button
                className={item.name === profile.name ? "template active" : "template"}
                key={item.name}
                onClick={() => {
                  setIdea(item.idea);
                  generate(item.name, resources);
                }}
              >
                <strong>{item.title}</strong>
                <span>{item.trigger}</span>
              </button>
            ))}
          </div>

          <h2>资源</h2>
          <div className="chips">
            {(["references", "scripts", "assets"] as ResourceKind[]).map((kind) => (
              <button
                className={resources.includes(kind) ? "chip active" : "chip"}
                key={kind}
                onClick={() =>
                  setResources((current) => (current.includes(kind) ? current.filter((item) => item !== kind) : [...current, kind]))
                }
              >
                {kind}
              </button>
            ))}
          </div>

          <h2>测试请求</h2>
          <textarea className="smallArea" value={tests} onChange={(event) => setTests(event.target.value)} />
        </aside>

        <section className="panel editorPanel">
          <div className="fileTree">
            <div className="fileActions">
              <button onClick={() => addFile("reference")}>New Ref</button>
              <button onClick={() => addFile("script")}>New Script</button>
              <button disabled={activeFile === "SKILL.md" || activeFile === "agents/openai.yaml"} onClick={removeFile}>
                Delete
              </button>
            </div>
            {fileNames.map((file) => (
              <button className={file === activeFile ? "file active" : "file"} key={file} onClick={() => setActiveFile(file)}>
                {file}
              </button>
            ))}
          </div>
          <div className="editor">
            <div className="filebar">{activeFile}</div>
            <textarea value={files[activeFile] ?? ""} onChange={(event) => updateFile(event.target.value)} spellCheck={false} />
          </div>
        </section>

        <aside className="panel">
          <h2>质量</h2>
          <div className="score">{validation.score}</div>
          <code className="path">mode: {mode}</code>
          <div className="notice">{notice}</div>

          <h2>验证报告</h2>
          <div className="checks">
            {validation.checks.map((check) => (
              <div className={check.ok ? "check pass" : "check fail"} key={check.title}>
                <strong>{check.ok ? "✓" : "x"} {check.title}</strong>
                <span>{check.detail}</span>
              </div>
            ))}
          </div>

          <h2>API 接口</h2>
          <div className="apiList">
            <code>POST /api/tune</code>
            <code>POST /api/generate</code>
            <code>POST /api/validate</code>
          </div>

          <h2>安装预览</h2>
          <code className="path">~/.codex/skills/{profile.name}</code>
          <div className="installList">
            {fileNames.map((file) => (
              <span key={file}>{profile.name}/{file}</span>
            ))}
          </div>
        </aside>
        </section>
      </main>
    </>
  );
}

function uniquePath(files: SkillFiles, basePath: string) {
  if (!(basePath in files)) return basePath;
  const dot = basePath.lastIndexOf(".");
  const stem = dot > -1 ? basePath.slice(0, dot) : basePath;
  const ext = dot > -1 ? basePath.slice(dot) : "";
  let index = 2;
  while (`${stem}-${index}${ext}` in files) index += 1;
  return `${stem}-${index}${ext}`;
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Request failed: ${response.status}`);
  return data as T;
}
