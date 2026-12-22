/* Substitui window.claude.use fora do Claude: IA via servidor local, microfone e voz do navegador. */
(function () {
  "use strict";
  const err = (code, text) => Object.assign(new Error(text || code), { code, text });

  async function call(prompt, opts, onText) {
    const r = await fetch("/api/sample", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, tier: (opts && opts.modelTier) || "default" }),
    });
    if (!r.ok) {
      const t = await r.text();
      throw err(r.status === 429 ? "rate_limited" : "error", t || "erro " + r.status);
    }
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += dec.decode(value, { stream: true });
      if (onText) onText({ text });
    }
    if (text.startsWith("[[ERRO]]")) throw err("error", text.slice(8));
    return text;
  }

  function parseJSON(t) {
    t = t.replace(/^[\s\S]*?```(?:json)?\s*/i, (m) => (m.includes("```") ? "" : m)).replace(/```[\s\S]*$/, "");
    const a = t.search(/[\[{]/);
    const end = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
    if (a < 0 || end < a) throw err("invalid_json");
    try { return JSON.parse(t.slice(a, end + 1)); } catch (e) { throw err("invalid_json"); }
  }

  const sample = (prompt, opts) => call(prompt, opts, opts && opts.onText);
  sample.json = async (prompt, opts) => parseJSON(await call(prompt + "\n\nResponda apenas com o JSON, sem texto antes ou depois.", opts));
  sample.limits = async () => ({ images: false });

  function makeDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const h = { partial: () => {}, final: () => {}, state: () => {} };
    let rec = null, want = false;
    const LANGS = { en: "en-US", es: "es-ES" };
    function begin(lang) {
      rec = new SR();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev) => {
        let interim = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) h.final({ text: " " + res[0].transcript.trim() });
          else interim += res[0].transcript;
        }
        h.partial({ text: interim });
      };
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") { want = false; h.state({ state: "idle", reason: "denied" }); }
      };
      rec.onend = () => {
        if (want) { try { rec.start(); return; } catch (e) {} }
        h.state({ state: "idle", reason: document.hidden ? "hidden" : "stopped" });
      };
      rec.start();
      h.state({ state: "listening" });
    }
    return {
      onPartial: (f) => (h.partial = f),
      onFinal: (f) => (h.final = f),
      onState: (f) => (h.state = f),
      active: () => want,
      start: async (o) => { want = true; begin((o && LANGS[o.language]) || "pt-BR"); },
      stop: async () => { want = false; if (rec) rec.stop(); },
    };
  }

  const tts = window.speechSynthesis ? {
    speak: async (text, o) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = ({ en: "en-US", es: "es-ES" })[o && o.language] || "pt-BR";
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    },
  } : null;

  const downloads = {
    save: async ({ filename, data }) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(data);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
  };

  const caps = { sample, dictation: makeDictation(), tts, downloads };
  window.claude = {
    use: async (name) => { if (!caps[name]) throw err("unavailable"); return caps[name]; },
  };
})();
