"use strict";

const API = "/api";

// ---- State ----
// criteria: [{ name, weight, type }]
// options:  [{ name, description, scores: number[] aligned to criteria order }]
const state = {
  domains: [],
  criteria: [],
  options: [],
  activeId: null,
};

// ---- Small DOM helper ----
function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v !== null && v !== undefined) {
      node.setAttribute(k, v);
    }
  }
  for (const c of [].concat(children)) {
    if (c == null) continue;
    node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return node;
}

const $ = (id) => document.getElementById(id);

// ---- Init ----
async function init() {
  bindStaticEvents();
  await Promise.all([loadHealth(), loadDomains(), loadDecisions()]);
}

function bindStaticEvents() {
  $("new-btn").addEventListener("click", resetForm);
  $("add-criterion").addEventListener("click", () => {
    state.criteria.push({ name: "새 기준", weight: 1, type: "benefit" });
    state.options.forEach((o) => o.scores.push(5));
    renderCriteria();
    renderMatrix();
  });
  $("add-option").addEventListener("click", () => {
    state.options.push({ name: "새 대안", description: "", scores: state.criteria.map(() => 5) });
    renderMatrix();
  });
  $("domain").addEventListener("change", (e) => applyTemplate(e.target.value));
  $("analyze-btn").addEventListener("click", submit);
}

async function loadHealth() {
  try {
    const h = await fetch(`${API}/health`).then((r) => r.json());
    const badge = $("llm-badge");
    if (h.llm) {
      badge.textContent = "AI 엔진 연결됨";
      badge.className = "badge badge-on";
    } else {
      badge.textContent = "규칙 기반 엔진 (API 키 없음)";
      badge.className = "badge badge-muted";
    }
  } catch {
    $("llm-badge").textContent = "엔진 오프라인";
  }
}

async function loadDomains() {
  state.domains = await fetch(`${API}/domains`).then((r) => r.json());
  const sel = $("domain");
  sel.innerHTML = "";
  state.domains.forEach((d) => sel.appendChild(el("option", { value: d.key, text: d.label })));
  if (state.domains.length && state.criteria.length === 0) {
    applyTemplate(state.domains[0].key);
  }
}

function applyTemplate(key) {
  const dom = state.domains.find((d) => d.key === key);
  if (!dom) return;
  state.criteria = dom.criteria.map((c) => ({ name: c.name, weight: c.weight, type: c.type }));
  state.options = [
    { name: "대안 A", description: "", scores: state.criteria.map(() => 5) },
    { name: "대안 B", description: "", scores: state.criteria.map(() => 5) },
  ];
  renderCriteria();
  renderMatrix();
}

// ---- Criteria table ----
function renderCriteria() {
  const tbody = $("criteria-table").querySelector("tbody");
  tbody.innerHTML = "";
  state.criteria.forEach((c, i) => {
    const nameInput = el("input", { type: "text", value: c.name });
    nameInput.addEventListener("input", (e) => {
      c.name = e.target.value;
      const head = document.querySelector(`#matrix-head-${i} .crit-name`);
      if (head) head.textContent = e.target.value;
    });

    const weightInput = el("input", { type: "number", min: "0.1", step: "0.5", value: c.weight });
    weightInput.addEventListener("input", (e) => {
      c.weight = parseFloat(e.target.value) || 0;
    });

    const typeSel = el("select", {});
    typeSel.appendChild(el("option", { value: "benefit", text: "편익 (높을수록 좋음)" }));
    typeSel.appendChild(el("option", { value: "cost", text: "비용 (낮을수록 좋음)" }));
    typeSel.value = c.type;
    typeSel.addEventListener("change", (e) => {
      c.type = e.target.value;
      const tag = document.querySelector(`#matrix-head-${i} .crit-type`);
      if (tag) tag.textContent = e.target.value === "cost" ? "비용" : "편익";
    });

    const del = el("button", { class: "icon-btn", title: "삭제", text: "✕" });
    del.addEventListener("click", () => {
      if (state.criteria.length <= 1) return;
      state.criteria.splice(i, 1);
      state.options.forEach((o) => o.scores.splice(i, 1));
      renderCriteria();
      renderMatrix();
    });

    tbody.appendChild(
      el("tr", {}, [
        el("td", {}, nameInput),
        el("td", { class: "w-weight" }, weightInput),
        el("td", { class: "w-type" }, typeSel),
        el("td", { class: "w-act" }, del),
      ])
    );
  });
}

// ---- Options + scoring matrix ----
function renderMatrix() {
  const wrap = $("options-wrap");
  wrap.innerHTML = "";
  const table = el("table", { class: "grid-table matrix" });

  // Header: 대안 | criterion columns | (remove)
  const headRow = el("tr", {}, el("th", { class: "opt-col", text: "대안" }));
  state.criteria.forEach((c, i) => {
    headRow.appendChild(
      el("th", { class: "crit-head", id: `matrix-head-${i}` }, [
        el("span", { class: "crit-name", text: c.name }),
        el("span", { class: "crit-type", text: c.type === "cost" ? "비용" : "편익" }),
      ])
    );
  });
  headRow.appendChild(el("th", { class: "w-act" }));
  table.appendChild(el("thead", {}, headRow));

  const tbody = el("tbody", {});
  state.options.forEach((opt, oi) => {
    const row = el("tr", {});
    const nameInput = el("input", { type: "text", class: "opt-name-input", value: opt.name });
    nameInput.addEventListener("input", (e) => (opt.name = e.target.value));
    row.appendChild(el("td", {}, nameInput));

    state.criteria.forEach((_, ci) => {
      const scoreInput = el("input", {
        type: "number",
        min: "0",
        max: "10",
        step: "1",
        value: opt.scores[ci] ?? 5,
      });
      scoreInput.addEventListener("input", (e) => {
        let v = parseFloat(e.target.value);
        if (isNaN(v)) v = 0;
        opt.scores[ci] = Math.max(0, Math.min(10, v));
      });
      row.appendChild(el("td", { class: "score-cell" }, scoreInput));
    });

    const del = el("button", { class: "icon-btn", title: "삭제", text: "✕" });
    del.addEventListener("click", () => {
      if (state.options.length <= 2) return;
      state.options.splice(oi, 1);
      renderMatrix();
    });
    row.appendChild(el("td", { class: "w-act" }, del));
    tbody.appendChild(row);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
}

// ---- Submit / analyze ----
function buildPayload() {
  const criteria = state.criteria.map((c) => ({
    name: c.name.trim(),
    weight: c.weight,
    type: c.type,
  }));
  const options = state.options.map((o) => {
    const scores = {};
    state.criteria.forEach((c, i) => {
      scores[c.name.trim()] = o.scores[i] ?? 0;
    });
    return { name: o.name.trim(), description: o.description || "", scores };
  });
  return {
    title: $("title").value.trim(),
    domain: $("domain").value,
    context: $("context").value.trim(),
    criteria,
    options,
    use_llm: $("use-llm").checked,
  };
}

function validate(payload) {
  if (!payload.title) return "제목을 입력하세요.";
  if (payload.criteria.some((c) => !c.name)) return "모든 기준에 이름이 필요합니다.";
  if (payload.criteria.some((c) => !(c.weight > 0))) return "가중치는 0보다 커야 합니다.";
  const names = payload.options.map((o) => o.name.toLowerCase());
  if (payload.options.some((o) => !o.name)) return "모든 대안에 이름이 필요합니다.";
  if (new Set(names).size !== names.length) return "대안 이름은 서로 달라야 합니다.";
  return null;
}

async function submit() {
  const payload = buildPayload();
  const err = validate(payload);
  const errBox = $("form-error");
  if (err) {
    errBox.textContent = err;
    errBox.classList.remove("hidden");
    return;
  }
  errBox.classList.add("hidden");

  const btn = $("analyze-btn");
  btn.disabled = true;
  btn.textContent = "분석 중…";
  try {
    const decision = await fetch(`${API}/decisions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(async (r) => {
      if (!r.ok) throw new Error((await r.json()).detail || "분석 실패");
      return r.json();
    });
    state.activeId = decision.id;
    renderResults(decision.analysis);
    await loadDecisions();
  } catch (e) {
    errBox.textContent = String(e.message || e);
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "분석 및 저장";
  }
}

// ---- Results rendering ----
function renderResults(analysis) {
  $("results").classList.remove("hidden");
  const winner = analysis.ranking[0];

  $("winner-name").textContent = analysis.winner;
  $("winner-score").textContent = winner.total_score;
  $("winner-margin").textContent = analysis.confidence;
  $("decisive").textContent = analysis.decisive_criteria.length
    ? `핵심 기준: ${analysis.decisive_criteria.join(", ")}`
    : "";

  // Ranking chart (scale to 100)
  const rc = $("ranking-chart");
  rc.innerHTML = "";
  analysis.ranking.forEach((r) => {
    rc.appendChild(barRow(r.name, r.total_score, 100, r.rank === 1));
  });

  // Contribution chart for winner (scale to largest contribution)
  const cc = $("contrib-chart");
  cc.innerHTML = "";
  const maxContrib = Math.max(...winner.contributions.map((c) => c.contribution), 0.0001);
  winner.contributions.forEach((c) => {
    cc.appendChild(barRow(c.criterion, c.contribution, maxContrib, false, `${c.contribution}점`));
  });
  $("contrib-sub").textContent =
    "각 막대는 (정규화 가중치 × 점수)로 계산된 종합 점수 기여분입니다.";

  renderNarrative(analysis.narrative);
  $("results").scrollIntoView({ behavior: "smooth", block: "start" });
}

function barRow(label, value, max, rank1, valueText) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return el("div", { class: "bar-row" + (rank1 ? " bar-rank1" : "") }, [
    el("div", { class: "bar-label", title: label, text: label }),
    el("div", { class: "bar-track" }, el("div", { class: "bar-fill", style: `width:${pct}%` })),
    el("div", { class: "bar-val", text: valueText || String(value) }),
  ]);
}

function renderNarrative(n) {
  const box = $("narrative");
  box.innerHTML = "";
  const srcBadge = $("narrative-source");
  if (!n) {
    srcBadge.textContent = "";
    return;
  }
  if (n.source === "llm") {
    srcBadge.textContent = "AI 생성";
    srcBadge.className = "badge badge-llm";
  } else {
    srcBadge.textContent = "규칙 기반";
    srcBadge.className = "badge badge-muted";
  }

  box.appendChild(
    el("div", { class: "narr-block narr-summary" }, [
      el("h4", { text: "요약" }),
      el("p", { text: n.summary }),
    ])
  );
  box.appendChild(
    el("div", { class: "narr-block narr-rec" }, [
      el("h4", { text: "권고" }),
      el("p", { text: n.recommendation }),
    ])
  );
  box.appendChild(listBlock("주요 리스크", n.key_risks));
  box.appendChild(listBlock("추가 고려사항", n.considerations));
}

function listBlock(title, items) {
  const ul = el("ul", {});
  (items || []).forEach((it) => ul.appendChild(el("li", { text: it })));
  return el("div", { class: "narr-block" }, [el("h4", { text: title }), ul]);
}

// ---- Sidebar / saved decisions ----
async function loadDecisions() {
  const list = await fetch(`${API}/decisions`).then((r) => r.json());
  const ul = $("decision-list");
  ul.innerHTML = "";
  if (!list.length) {
    ul.appendChild(el("li", { class: "di-empty", text: "아직 저장된 항목이 없습니다." }));
    return;
  }
  list.forEach((d) => {
    const domainLabel = (state.domains.find((x) => x.key === d.domain) || {}).label || d.domain;
    const item = el("li", { class: state.activeId === d.id ? "active" : "" }, [
      el("div", { class: "di-title", text: d.title }),
      el("div", { class: "di-meta" }, [
        el("span", { text: domainLabel }),
        el("span", { text: d.analysis ? `${d.analysis.winner}` : "" }),
      ]),
    ]);
    item.addEventListener("click", () => openDecision(d.id));
    ul.appendChild(item);
  });
}

async function openDecision(id) {
  const d = await fetch(`${API}/decisions/${id}`).then((r) => r.json());
  state.activeId = id;
  // Populate form
  $("title").value = d.title;
  $("domain").value = d.domain;
  $("context").value = d.context || "";
  $("use-llm").checked = d.use_llm;
  state.criteria = d.criteria.map((c) => ({ name: c.name, weight: c.weight, type: c.type }));
  state.options = d.options.map((o) => ({
    name: o.name,
    description: o.description || "",
    scores: d.criteria.map((c) => o.scores[c.name] ?? 0),
  }));
  renderCriteria();
  renderMatrix();
  if (d.analysis) renderResults(d.analysis);
  loadDecisions();
}

function resetForm() {
  state.activeId = null;
  $("title").value = "";
  $("context").value = "";
  $("use-llm").checked = true;
  $("form-error").classList.add("hidden");
  $("results").classList.add("hidden");
  if (state.domains.length) {
    $("domain").value = state.domains[0].key;
    applyTemplate(state.domains[0].key);
  }
  loadDecisions();
  $("form-card").scrollIntoView({ behavior: "smooth", block: "start" });
}

init();
