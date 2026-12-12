/* 골든 키워드: ① 추측 키워드 뽑기 → ② 마피아넷에서 직접 조회 → ③ 결과를 붙여 넣어 선정.
   마피아넷은 로그인한 사람만 쓸 수 있어 프로그램이 대신 조회하지 않습니다. shared.js 다음에 읽습니다. */
(function () {
  const S = globalThis.MedinetShared;
  const MAFIA_URL = "https://ma-pia.net/keyword/keyword.php";

  const SCHEMA = {
    type: "object",
    additionalProperties: false,
    required: ["keywords"],
    properties: { keywords: { type: "array", items: { type: "string" } } },
  };

  // 마피아넷이 받지 않는 특수문자( ' " \ , )를 빼고, 겹치는 것을 지웁니다
  function tidy(list) {
    const seen = new Set();
    return list
      .map((k) => String(k).replace(/['"\\,]/g, " ").replace(/\s+/g, " ").trim())
      .filter((k) => {
        const key = k.replace(/\s/g, "").toLowerCase();
        if (!key || key.length > 30 || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 100);
  }

  // ① 추측 키워드
  async function suggestKeywords({ client, input, signal }) {
    const stream = client.beta.messages.stream({
      model: S.MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: `당신은 네이버 블로그를 운영하는 부동산 중개사무소의 키워드 담당자입니다.
글 주제를 보고, 이 글을 찾을 사람이 네이버 검색창에 실제로 칠 만한 검색어 후보를 30개 냅니다.
- 2~4어절의 구체적인 검색어를 섞습니다: 지역+대상(연남동 상가 임대), 상황+질문(상가 계약 전 확인), 제도 이름, 비용.
- 주제와 상관없는 인기어, 특정 업체·단지의 상표처럼 쓰는 말, 과장 표현은 넣지 않습니다.
- 검색량은 짐작해서 쓰지 말고 검색어만 냅니다.`,
      messages: [{ role: "user", content: `주제: ${input.topic}\n독자: ${input.audience || "(지정 없음)"}` }],
    });
    const abort = () => stream.abort();
    signal?.addEventListener("abort", abort);
    try {
      const m = await stream.finalMessage();
      if (m.stop_reason !== "end_turn") throw new Error(`키워드 추천이 끝나지 않았습니다 (${m.stop_reason})`);
      return tidy(JSON.parse(m.content.filter((b) => b.type === "text").pop()?.text || "{}").keywords || []);
    } finally {
      signal?.removeEventListener("abort", abort);
    }
  }

  // ── ③ 붙여 넣은 결과 읽기 ──
  const NUM = /^<?\s*\d[\d,]*(\.\d+)?\s*%?$/;
  // "< 10" 처럼 표시되는 작은 값은 5 로 봅니다
  const toNum = (s) => (s.includes("<") ? 5 : Number(s.replace(/[,%\s]/g, "")));

  function splitLine(line) {
    if (line.includes("\t")) return line.split("\t");
    if (line.includes(",") && /"|^[^\s]*,[^\s]*,/.test(line)) {
      return [...line.matchAll(/("([^"]*(""[^"]*)*)"|[^,]*)(,|$)/g)].map((m) => (m[2] !== undefined ? m[2] : m[1])).slice(0, -1);
    }
    // 직접 적은 "키워드 검색량 발행량" 형식
    const m = line.match(/^(.*?)\s+(<?\s?\d[\d,]*)\s+(<?\s?\d[\d,]*)$/);
    return m ? [m[1], m[2], m[3]] : [line];
  }

  /* 마피아넷 표의 순서: 키워드, PC 검색수, 모바일 검색수, 합계, 월간 블로그 발행, …
     합계 = PC + 모바일 인 자리를 찾아 검색량과 발행량을 정합니다.
     직접 적을 때는 "키워드 검색량 발행량" 두 숫자면 됩니다. */
  function parseRows(text) {
    const rows = [];
    const skipped = [];
    const seen = new Set();
    for (const line of String(text).split(/\r?\n/)) {
      if (!line.trim()) continue;
      const cells = splitLine(line.trim()).map((c) => c.trim()).filter(Boolean);
      const at = cells.findIndex((c) => !NUM.test(c) && !/^(NO|키워드)$/i.test(c));
      const keyword = cells[at] || "";
      const nums = cells.slice(at + 1).filter((c) => NUM.test(c));
      let search = null;
      let posts = null;
      for (let i = 2; i + 1 < nums.length; i++) {
        const [pc, mobile, total] = [nums[i - 2], nums[i - 1], nums[i]].map(toNum);
        const small = nums[i - 2].includes("<") || nums[i - 1].includes("<");
        if (total > 0 && (pc + mobile === total || (small && Math.abs(pc + mobile - total) <= 10))) {
          search = total;
          posts = toNum(nums[i + 1]);
          break;
        }
      }
      if (search === null && nums.length === 2) [search, posts] = nums.map(toNum);
      if (at < 0 || search === null || !Number.isFinite(posts)) {
        if (nums.length) skipped.push(line.trim());
        continue; // 제목 줄은 숫자가 없어 조용히 넘어갑니다
      }
      const key = keyword.replace(/\s/g, "").toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ keyword, search, posts });
    }
    return { rows, skipped };
  }

  /* 골든 키워드: 검색은 되는데(minSearch 이상) 글은 적은 것. 비율 = 월간 발행 ÷ 월간 검색 (낮을수록 좋음) */
  function rankKeywords(rows, minSearch = 100) {
    const graded = rows.map((r) => {
      const ratio = r.search > 0 ? r.posts / r.search : Infinity;
      const enough = r.search >= minSearch;
      const grade = !enough ? "검색 적음" : ratio <= 0.5 ? "골든" : ratio <= 1 ? "좋음" : ratio <= 3 ? "보통" : "경쟁 심함";
      return { ...r, ratio, enough, grade };
    });
    return graded.sort((a, b) => b.enough - a.enough || a.ratio - b.ratio || b.search - a.search);
  }

  globalThis.MedinetKeyword = { MAFIA_URL, tidy, suggestKeywords, parseRows, rankKeywords };
})();
