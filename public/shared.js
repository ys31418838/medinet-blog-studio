/* 서버(server.js)와 브라우저 모드(GitHub Pages)가 함께 쓰는 공통 규칙·로직.
   import/export 없이 globalThis.MedinetShared 에 담아 두어 Node 와 브라우저 양쪽에서 그대로 읽힙니다. */
(function () {
  const MODEL = "claude-opus-5-5";
  const BLOG_PROMPT_FILE = "블로그포스팅 프롬프트.txt";
  const LISTING_PROMPT_FILE = "부동산 매물정리 프롬프트.txt";

  // 자동화 프로그램이 결과를 읽을 수 있도록, 사용자 프롬프트 뒤에 붙이는 출력 형식 규칙
  const OUTPUT_RULES = `━━━━━━━━━━━━━━━━━━
[출력 형식 – 자동화 프로그램이 읽습니다. 반드시 지키세요]

최종 답변은 아래 태그만 순서대로 씁니다. 태그 밖에는 아무것도 쓰지 않습니다.
웹 검색을 하는 동안에도 "검색해 보겠습니다" 같은 설명 문장은 쓰지 않습니다.

<title>SEO에 최적화된 제목 한 줄</title>
<meta>메타 설명 (160자 이내)</meta>
<body>
본문 HTML. 쓸 수 있는 태그: h2, h3, p, strong, em, u, ul, ol, li, blockquote, hr, br, table, thead, tbody, tr, th, td, a
- style, class, script, 마크다운 문법(#, **, -)은 쓰지 않습니다. 제목·메타 설명은 본문에 다시 쓰지 않습니다.
- 프롬프트의 구조(도입부 → 핵심 요약 → 목차(ol) → 소제목 3개 이상의 본문 → 실행 팁/단계별 가이드 → 자주 묻는 질문 → 결론과 생각할 거리 → CTA → 작성 기준일)를 본문 안에 담되, 짧고 가볍게 씁니다.
- [읽히는 글 – 간결하고 흥미롭게]
  · 분량 지시를 꼭 지킵니다. 프롬프트의 '충분한 길이'보다 이 분량 지시가 우선입니다. 길게 늘이지 말고 핵심만 남깁니다.
  · 첫 2~3문장은 독자가 "내 얘기네" 하고 멈추게 만드는 훅입니다. 독자의 상황을 콕 짚는 질문이나 장면, 의외의 숫자로 시작합니다.
    "~에 대해 알아보겠습니다", "~는 매우 중요합니다" 같은 교과서식 서론은 쓰지 않습니다.
  · 문단은 1~3문장, 문장은 짧게 끊습니다. 같은 말 반복, 일반론, 뻔한 당부는 지웁니다.
  · 소제목(h2)은 궁금증을 부르는 질문형·숫자형으로 짓습니다 (예: "보증금, 얼마까지 안전할까?").
  · 목차는 소제목 이름만 짧게 나열합니다. 소제목은 3~4개면 충분합니다.
  · 핵심 문장과 숫자는 <strong> 으로 강조하고, 체크할 것은 짧은 목록(ul)으로 보여 줍니다.
  · 현장 예시는 짧고 생생하게 1~2개만 씁니다.
  · 결론은 3줄 이내 요약 + 독자에게 던지는 질문 하나 + 짧은 CTA 로 끝냅니다.
- [검색·AI 답변에 인용되는 글 – AEO·GEO]
  · 도입부 바로 뒤에 <blockquote><strong>핵심 요약</strong><br>…</blockquote> 를 두고, 제목의 질문에 대한 답을 3줄 이내로 먼저 말합니다.
  · 소제목 바로 다음 첫 문장은 그 소제목의 답입니다. 배경 설명은 그 뒤에 씁니다.
  · 각 문단은 따로 떼어 읽어도 뜻이 통하게 주어·대상·조건을 씁니다. "이것", "위에서 말한"으로 시작하지 않습니다.
  · 결론 앞에 <h2>자주 묻는 질문</h2> 을 두고, 사람들이 실제로 검색할 법한 질문 2~3개를 <h3> 으로, 답은 결론부터 1~2문장으로 씁니다.
  · 수치·제도에는 기준 시점, 적용 조건, 출처 이름(법령·기관)을 함께 씁니다. 지역명·제도명·법 이름은 줄이지 않고 정확히 씁니다.
  · 글 맨 끝에 <p>작성 기준일: (오늘 날짜). 제도와 시세는 바뀔 수 있으니 계약 전에 다시 확인하세요.</p> 를 넣습니다.
  · 요청의 '대표 키워드'는 제목 앞부분, 메타 설명, 도입부 첫 2문장, 소제목(h2) 한 곳, 태그 첫 번째에 글자 그대로 씁니다.
  · '보조 키워드'는 소제목이나 본문에 한두 번씩, 태그에 넣습니다. 문장이 어색해질 만큼 반복하지 않습니다(대표 키워드는 본문 전체 3~6회).
  · 키워드에 맞추려고 사실을 바꾸거나 글 내용에 없는 것을 약속하는 제목을 만들지 않습니다.
- [정확성·표시광고 – 가장 우선]
  · 확인하지 못한 사실, 통계, 법 조문, 시세는 쓰지 않습니다. 법령·세금·대출은 적용 대상과 예외를 함께 밝히고 단정하지 않습니다.
  · "최고", "최저가", "무조건", "100%", "수익 보장", "마지막 기회" 같은 과장·단정 표현은 쓰지 않습니다.
  · 매물을 소개할 때는 주어진 매물 자료의 사실만 쓰고, 자료에 없는 면적·가격·층수·입주일 등은 만들지 않습니다.
  · 중개보조원의 이름·연락처는 쓰지 않습니다. 고객의 실명·전화번호·정확한 동호수 같은 개인정보는 쓰지 않습니다.
- 이미지가 들어갈 자리에는 그 자리에 단독 문단으로 <p>[[IMG:번호]]</p> 를 넣습니다. 번호는 1부터, <images> 의 id 와 같아야 합니다.
  이미지는 3~5장. 1번은 대표 이미지(cover)이고 본문 맨 앞에 둡니다. 나머지는 그 문단 내용을 정리한 그림이 되도록 내용 바로 뒤에 둡니다.
- 외부 링크는 웹 검색으로 실제 확인한 출처만 <a href="URL">출처명</a> 으로 넣습니다. 확인하지 못한 링크·통계는 쓰지 않습니다.
- 이 글은 그대로 발행됩니다. 빈칸, 대괄호 안내 문구([…]), "여기에 ○○를 쓰세요" 같은 작성자용 메모를 절대 넣지 않습니다.
  내부 링크 제안도 본문에 넣지 않습니다.
- 경험 부분은 '작성자 경험 메모'가 있으면 그것을 중심으로 씁니다. 메모가 없으면 경험담을 만들지 않습니다.
  "제가 상담해 보니", "얼마 전 손님이" 처럼 직접 겪은 것처럼 쓰지 말고, 대신 실수하기 쉬운 지점과 확인 순서를
  "예를 들어 보증금이 3억 원이라고 가정하면…" 처럼 가정임을 밝힌 수치 예시로 구체적으로 씁니다.
- 경제적 이해관계 표시는 요청의 '표시 문구'를 따릅니다.
</body>
<tags>태그 10~15개, 쉼표로 구분, # 없이</tags>
<images>
JSON 배열만 씁니다. 각 원소 공통 필드:
{"id":1, "kind":"cover|stats|bar|steps|compare|checklist|tip|photo", "title":"이미지 제목(18자 이내)", "alt":"대체 텍스트", "caption":"이미지 아래 들어갈 설명 한 문장"}
kind 별 추가 필드:
- cover: 블로그 목록에서 눈에 띄는 썸네일입니다. 글마다 달라야 합니다.
  "title":"클릭하고 싶은 짧은 표지 문구(16자 이내, 글 제목을 그대로 자르지 말 것)",
  "subtitle":"부제(22자 이내)", "badge":"상단 꼬리표(8자 이내, 예: 2026 최신·계약 전 필독·실수 주의)",
  "highlight":"표지 문구 안에서 색으로 강조할 낱말 하나 (title 에 그대로 들어 있는 낱말)",
  "query":"이 글 주제의 장면을 보여 주는 배경 사진 검색어(영어 2~4단어). 주제마다 다르게: 전월세 → apartment door keys, 상가 → storefront street shop, 신혼 → young couple new home, 세금 → calculator documents desk, 재개발 → city construction cranes 처럼"
- stats: "items":[{"label":"","value":"","note":""}] 2~4개 — 출처가 확인됐거나 사용자가 준 숫자만
- bar: "unit":"단위", "items":[{"label":"","value":숫자}] 3~8개 — 출처가 확인됐거나 사용자가 준 수치만
- steps: "items":[{"label":"","desc":""}] 3~6개
- compare: "columns":["구분","A","B"], "rows":[["","",""]] 3~6행 (열 2~4개)
- checklist: "items":["",""] 3~8개
- tip: "text":"핵심 한두 문장"
- photo: "query":"무료 사진 검색어(영어 2~4단어, 예: house keys handover, apartment living room)" — 분위기·상황을 보여 줄 실제 사진 자리. 1장. cover 와 다른 장면으로.
  특정 단지·특정 매물처럼 검색으로 찾을 수 없는 사진이 아니라, 누구나 쓸 수 있는 일반적인 장면을 고릅니다.
이미지 안 글자는 짧게 씁니다. 이미지로 보여 주는 핵심 내용은 본문 텍스트에도 반드시 씁니다.
</images>
<check>
JSON 배열만 씁니다. 완성된 글을 (10)·(11) 기준으로 점검한 결과 5개:
[{"item":"독자 및 목적","ok":true,"note":"한 줄 설명"},{"item":"절차 및 구체적 해결 과정",...},{"item":"대안 및 비교 분석",...},{"item":"실제 적용 사례 및 결과",...},{"item":"맥락에 맞는 이미지와 동영상",...}]
기준에 부족한 점이 있으면 글을 먼저 고쳐서 채운 뒤 점검 결과를 씁니다. 그래도 남는 한계가 있으면 ok 를 false 로 하고 note 에 씁니다.
</check>`;

  const TONES = {
    expert: "신뢰감 있는 현장 전문가 말투 (~합니다체, 근거 중심)",
    friendly: "동네 중개사가 설명하듯 친근한 말투 (~해요체)",
    review: "직접 겪은 과정을 들려주는 후기 말투 (~했어요체, 장단점 솔직하게)",
  };
  const LENGTHS = {
    short: "공백 포함 1,000~1,300자 (3분 안에 읽히는 짧은 글)",
    medium: "공백 포함 1,800~2,200자 (간결하게, 핵심만)",
    long: "공백 포함 3,000~3,500자",
  };
  const DISCLOSURES = {
    none: "경제적 대가 없음 — 별도 표시 문구 없이, 필요하면 '직접 중개·상담한 경험을 바탕으로 썼다'는 점만 밝힘",
    own: "글 맨 앞에 '내돈내산' 표시",
    sponsored: "글 맨 앞에 '업체로부터 지원을 받아 작성했습니다' 표시",
  };

  function officeBlock(office = {}) {
    const name = (office.name || "").trim();
    if (!name) return "";
    const clean = (v) => (v || "").trim();
    const parts = [name, office.phone, office.address].map(clean).filter(Boolean);
    const license = [
      clean(office.regNo) && `중개사무소 등록번호 ${clean(office.regNo)}`,
      clean(office.agent) && `개업공인중개사 ${clean(office.agent)}`,
    ].filter(Boolean);
    const footer = license.length
      ? `\n글 끝에 사무소 정보를 한 문단으로 정확히 적습니다: ${[...parts, ...license].join(" / ")}`
      : "";
    return `\n\n[블로그 운영자]\n이 블로그는 ${parts.join(" / ")} 에서 운영합니다. 글쓴이는 이 사무소의 공인중개사입니다.\nCTA에서 상담 연락처를 한 번만 자연스럽게 안내하고, 본문 곳곳에 홍보 문구를 넣지 않습니다.${footer}`;
  }

  const blogSystem = (promptText, office) => `${promptText.trim()}${officeBlock(office)}\n\n${OUTPUT_RULES}`;

  // 화면에서 받은 입력을 정리합니다
  function cleanInput(b = {}) {
    const clean = (v) => (typeof v === "string" ? v.trim() : "");
    return {
      topic: clean(b.topic),
      keywords: clean(b.keywords),
      audience: clean(b.audience),
      experience: clean(b.experience),
      listings: clean(b.listings),
      extra: clean(b.extra),
      tone: b.tone,
      length: b.length,
      disclosure: b.disclosure,
      webSearch: b.webSearch !== false,
    };
  }

  function buildUserPrompt(b) {
    const today = new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });
    const lines = [`입력된 주제: ${b.topic}`, `오늘 날짜: ${today}`];
    if (b.keywords) {
      const [main, ...subs] = b.keywords.split(",").map((k) => k.trim()).filter(Boolean);
      lines.push(`대표 키워드: ${main}`);
      if (subs.length) lines.push(`보조 키워드: ${subs.join(", ")}`);
    }
    if (b.audience) lines.push(`독자와 상황(TPO): ${b.audience}`);
    lines.push(`말투: ${TONES[b.tone] ?? TONES.expert}`);
    lines.push(`분량: ${LENGTHS[b.length] ?? LENGTHS.medium}`);
    lines.push(`표시 문구: ${DISCLOSURES[b.disclosure] ?? DISCLOSURES.none}`);
    lines.push("", "작성자 경험 메모:");
    lines.push(b.experience || "(없음 — 경험담을 지어내지 말고, 실무 지식과 가정임을 밝힌 수치 예시로 빈칸 없이 완성)");
    if (b.listings) lines.push("", "참고할 매물 자료 (이 자료에 있는 사실만 사용):", b.listings);
    if (b.extra) lines.push("", `추가 요청: ${b.extra}`);
    lines.push("", b.webSearch
      ? "필요한 통계·제도·최신 동향은 웹 검색으로 공식 기관이나 신뢰할 수 있는 출처를 확인한 뒤 인용하세요."
      : "웹 검색은 쓰지 않습니다. 확인할 수 없는 통계·날짜는 쓰지 말고 필요한 곳에는 '(확인 필요)'라고 표시하세요.");
    lines.push("위 조건으로 블로그 포스팅을 정해진 출력 형식대로 작성하세요.");
    return lines.join("\n");
  }

  /* 블로그 글 생성 (실시간 스트리밍). client 는 Anthropic SDK 클라이언트.
     on.delta(text), on.status({text, searches}) 로 진행 상황을 알리고, signal 로 중단할 수 있습니다. */
  async function runBlog({ client, system, input, prompt, on = {}, signal }) {
    const tools = input.webSearch ? [{ type: "web_search_20260209", name: "web_search", max_uses: 6 }] : undefined;
    const messages = [{ role: "user", content: prompt || buildUserPrompt(input) }];
    const sources = new Map();
    let searches = 0;
    let message;
    // 웹 검색이 길어지면 API가 pause_turn 으로 잠깐 멈추므로, 이어서 쓰도록 다시 보냅니다.
    for (let round = 0; round < 4; round++) {
      if (signal?.aborted) break;
      const stream = client.beta.messages.stream({
        model: MODEL,
        max_tokens: 64000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: { effort: "medium" },
        system,
        messages,
        ...(tools ? { tools } : {}),
      });
      const abort = () => stream.abort();
      signal?.addEventListener("abort", abort);
      stream.on("text", (delta) => on.delta?.(delta));
      stream.on("contentBlock", (block) => {
        if (block.type === "server_tool_use" && block.name === "web_search") {
          searches += 1;
          on.status?.({ text: `자료 검색 중: ${block.input?.query ?? ""}`, searches });
        }
      });
      try {
        message = await stream.finalMessage();
      } finally {
        signal?.removeEventListener("abort", abort);
      }
      for (const block of message.content) {
        if (block.type !== "text" || !block.citations) continue;
        for (const c of block.citations) if (c.url && !sources.has(c.url)) sources.set(c.url, c.title || c.url);
      }
      if (message.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: message.content });
    }
    return {
      stop_reason: message?.stop_reason,
      model: message?.model,
      searches,
      sources: [...sources].map(([url, title]) => ({ url, title })),
    };
  }

  // 매물 텍스트 → 마크다운 표
  async function runListings({ client, system, text, signal }) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      system: system.trim(),
      messages: [{ role: "user", content: `[부동산 매물 텍스트]\n${text}` }],
    });
    signal?.addEventListener("abort", () => stream.abort());
    const message = await stream.finalMessage();
    return {
      stop_reason: message.stop_reason,
      markdown: message.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim(),
    };
  }

  function describeError(err, Anthropic) {
    if (err instanceof Anthropic.AuthenticationError) return "API 키가 올바르지 않습니다. 설정에서 키를 확인해 주세요.";
    if (err instanceof Anthropic.PermissionDeniedError) return "이 API 키로는 해당 모델이나 웹 검색을 사용할 권한이 없습니다. (웹 검색을 끄고 다시 시도해 보세요)";
    if (err instanceof Anthropic.RateLimitError) return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
    if (err instanceof Anthropic.APIConnectionError) return "Anthropic 서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.";
    if (err instanceof Anthropic.APIUserAbortError) return "생성이 중단되었습니다.";
    if (err instanceof Anthropic.BadRequestError) return `요청 오류: ${err.message} (웹 검색을 끄고 다시 시도해 보세요)`;
    if (err instanceof Anthropic.APIError) return `API 오류 (${err.status ?? "?"}): ${err.message}`;
    return `알 수 없는 오류: ${err?.message ?? err}`;
  }

  // ── 무료 사진 찾기 ──
  // Pexels 키가 있으면 Pexels(고화질, 출처 표기 불필요), 없으면 Openverse(상업적 이용·수정 허용 CC 라이선스, 출처 표기 필요)
  const IMG_HOSTS = [/^images\.pexels\.com$/, /^api\.openverse\.org$/, /^upload\.wikimedia\.org$/, /^(live|farm\d+)\.staticflickr\.com$/];
  function okHost(u) {
    try {
      const url = new URL(u);
      return url.protocol === "https:" && IMG_HOSTS.some((re) => re.test(url.hostname));
    } catch {
      return false;
    }
  }
  const LICENSE_NAMES = { by: "CC BY", "by-sa": "CC BY-SA", cc0: "CC0", pdm: "퍼블릭 도메인" };

  async function searchPexels(q, key, headers = {}) {
    const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=8&orientation=landscape`, {
      headers: { Authorization: key, ...headers },
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error(`Pexels ${r.status}`);
    const j = await r.json();
    return (j.photos || []).map((p) => ({ src: p.src?.large2x || p.src?.large, credit: `사진: ${p.photographer} / Pexels`, link: p.url }));
  }

  async function searchOpenverse(q, headers = {}) {
    const r = await fetch(
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license_type=commercial,modification&page_size=20&aspect_ratio=wide&mature=false`,
      { headers, signal: AbortSignal.timeout(15000) }
    );
    if (!r.ok) throw new Error(`Openverse ${r.status}`);
    const j = await r.json();
    return (j.results || [])
      .filter((p) => p.url && (p.width || 0) >= 480)
      .sort((a, b) => (b.width || 0) - (a.width || 0))
      .slice(0, 8)
      .map((p) => {
        let big = null;
        // 플리커 기본 주소는 500px 이라 1024px(_b) 주소를 먼저 시도합니다
        if (/staticflickr\.com\/.+\/\d+_[0-9a-f]+\.jpg$/.test(p.url)) big = p.url.replace(/\.jpg$/, "_b.jpg");
        // 위키미디어 원본은 수십 MB 일 수 있어 1280px 축소본을 씁니다
        const wm = p.url.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+\.(?:jpe?g|png))$/i);
        if (wm && (p.width || 0) > 1280) big = `https://upload.wikimedia.org/wikipedia/commons/thumb/${wm[1]}/${wm[2]}/${wm[3]}/1280px-${wm[3]}`;
        const lic = `${LICENSE_NAMES[p.license] || (p.license || "").toUpperCase()} ${p.license_version || ""}`.trim();
        const site = { flickr: "Flickr", wikimedia: "Wikimedia Commons" }[p.provider] || p.source || p.provider;
        return {
          src: big || p.url,
          alt: p.url,
          fallback: p.thumbnail,
          credit: `사진: ${p.creator || "작가 미상"} / ${site} (${lic})`,
          link: p.foreign_landing_url,
        };
      });
  }

  // 검색 결과마다 시도할 주소 목록(srcs)을 붙여 돌려줍니다
  async function searchPhotos(q, pexelsKey, headers = {}) {
    let photos = [];
    if (pexelsKey) photos = await searchPexels(q, pexelsKey, headers).catch(() => []);
    if (!photos.length) photos = await searchOpenverse(q, headers);
    return photos
      .map((p) => ({ credit: p.credit, link: p.link, srcs: [p.src, p.alt, p.fallback].filter((u) => u && okHost(u)) }))
      .filter((p) => p.srcs.length);
  }

  globalThis.MedinetShared = {
    MODEL, BLOG_PROMPT_FILE, LISTING_PROMPT_FILE,
    blogSystem, cleanInput, buildUserPrompt, runBlog, runListings, describeError,
    okHost, searchPhotos,
  };
})();
