#!/usr/bin/env node
// Capability probe for OpenAI-compatible local servers (llama-swap / llama.cpp / LM Studio).
//
// Usage:
//   node tools/probe-llama-swap.mjs --base http://127.0.0.1:8080/v1 \
//        --out probe.json [--image ./digit7.png] [--models a,b,c]
//
// It checks, per model: visible content with a realistic budget, vision (when --image is
// given), infill via /completions + suffix, and time to first *content* token while streaming.
// Results are written as JSON and also summarized on stdout.

import fs from "node:fs/promises";

function parseArgs(argv) {
  const out = { base: "http://127.0.0.1:8080/v1", out: "probe.json", image: null, models: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--base") out.base = argv[++i];
    else if (a === "--out") out.out = argv[++i];
    else if (a === "--image") out.image = argv[++i];
    else if (a === "--models") out.models = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const now = () => Number(process.hrtime.bigint() / 1000000n);

async function post(path, body, timeoutMs = 900000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  const t0 = now();
  try {
    const res = await fetch(`${args.base}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: ac.signal,
    });
    if (!res.ok) {
      return { ok: false, status: res.status, ms: now() - t0, error: (await res.text()).slice(0, 400) };
    }
    return { ok: true, status: res.status, ms: now() - t0, json: await res.json() };
  } catch (e) {
    return { ok: false, ms: now() - t0, error: String(e) };
  } finally {
    clearTimeout(timer);
  }
}

async function listModels() {
  const res = await fetch(`${args.base}/models`);
  if (!res.ok) throw new Error(`GET /models -> ${res.status}`);
  const json = await res.json();
  return (json.data ?? []).map((m) => m.id);
}

let imageB64 = null;
if (args.image) {
  imageB64 = (await fs.readFile(args.image)).toString("base64");
}

const models = args.models.length > 0 ? args.models : await listModels();
const results = {};

for (const model of models) {
  const r = { model };
  console.log(`\n=== ${model} ===`);

  const c = await post("/chat/completions", {
    model,
    messages: [
      { role: "user", content: "Escreva exatamente uma frase curta sobre o mar. Responda so a frase." },
    ],
    max_tokens: 600,
    stream: false,
  });
  const cmsg = c.json?.choices?.[0]?.message ?? {};
  r.content = {
    ok: c.ok,
    ms: c.ms,
    finish: c.json?.choices?.[0]?.finish_reason,
    content: (cmsg.content ?? "").slice(0, 200),
    reasoningLen: (cmsg.reasoning_content ?? "").length,
    tokPerSec: c.json?.timings?.predicted_per_second ?? null,
    predictedN: c.json?.timings?.predicted_n ?? null,
    error: c.error,
  };
  console.log("content:", JSON.stringify(r.content));

  const t = await post("/chat/completions", {
    model,
    messages: [{ role: "user", content: "Qual e o clima em Recife agora? Use a ferramenta disponivel." }],
    tools: [
      {
        type: "function",
        function: {
          name: "get_weather",
          description: "Clima atual de uma cidade",
          parameters: {
            type: "object",
            properties: { city: { type: "string" } },
            required: ["city"],
          },
        },
      },
    ],
    tool_choice: "auto",
    max_tokens: 800,
    stream: false,
  });
  const tmsg = t.json?.choices?.[0]?.message ?? {};
  const call = tmsg.tool_calls?.[0];
  r.tools = {
    ok: t.ok,
    called: Boolean(call),
    name: call?.function?.name ?? null,
    args: call?.function?.arguments ?? null,
    error: t.error,
  };
  console.log("tools:", JSON.stringify(r.tools));

  if (imageB64) {
    const v = await post("/chat/completions", {
      model,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Qual e o digito que aparece na imagem? Responda apenas o digito." },
            { type: "image_url", image_url: { url: `data:image/png;base64,${imageB64}` } },
          ],
        },
      ],
      max_tokens: 600,
      stream: false,
    });
    const vmsg = v.json?.choices?.[0]?.message ?? {};
    r.vision = {
      ok: v.ok,
      status: v.status,
      content: (vmsg.content ?? "").slice(0, 80),
      reasoningLen: (vmsg.reasoning_content ?? "").length,
      error: v.error,
    };
    console.log("vision:", JSON.stringify(r.vision));
  }

  const f = await post("/completions", {
    model,
    prompt: "O vento uivava sobre as dunas quando",
    suffix: " e ela percebeu que nao estava sozinha.",
    max_tokens: 120,
    stream: false,
  });
  r.fim = {
    ok: f.ok,
    status: f.status,
    text: (f.json?.choices?.[0]?.text ?? "").slice(0, 160),
    error: f.error,
  };
  console.log("fim:", JSON.stringify(r.fim));

  {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 900000);
    const t0 = now();
    try {
      const res = await fetch(`${args.base}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: "Diga apenas: pronto" }],
          max_tokens: 300,
          stream: true,
        }),
        signal: ac.signal,
      });
      let firstContentMs = null;
      let firstAnyMs = null;
      let text = "";
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith("data:")) continue;
          const p = t.slice(5).trim();
          if (p === "[DONE]") continue;
          try {
            const j = JSON.parse(p);
            const d = j.choices?.[0]?.delta ?? {};
            if (firstAnyMs === null) firstAnyMs = now() - t0;
            if (d.content) {
              if (firstContentMs === null) firstContentMs = now() - t0;
              text += d.content;
            }
          } catch {
            /* keepalive or partial frame */
          }
        }
      }
      r.stream = { ok: true, totalMs: now() - t0, firstAnyMs, firstContentMs, text: text.slice(0, 120) };
    } catch (e) {
      r.stream = { ok: false, error: String(e) };
    } finally {
      clearTimeout(timer);
    }
    console.log("stream:", JSON.stringify(r.stream));
  }

  results[model] = r;
}

await fs.writeFile(args.out, JSON.stringify(results, null, 2), "utf8");
console.log(`\nWrote ${args.out}`);
