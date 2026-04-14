const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
  'Accept': 'application/json',
  'wanted-user-country': 'KR',
  'wanted-user-language': 'ko',
}

const KEYWORDS = ['수익전략', '사업전략', '전략기획', 'pricing', '수익분석', '해외송금', '핀테크', '사업기획']

const INCLUDE_TITLE = ['전략', '기획', '수익', 'pricing', 'revenue', '사업개발', '파트너십', 'BD', '사업', '운영전략', '수수료', '분석', '손익', '비즈니스']
const EXCLUDE_TITLE = ['개발자', '엔지니어', '디자이너', '디자인', '마케터', '마케팅', '백엔드', '프론트엔드', 'iOS', 'Android', 'DevOps', 'QA', '보안', 'ML', 'AI 엔지니어', '영업', '고객', 'CS ', '회계', '법무', 'HR', '채용']
const ALLOWED_LOCATIONS = ['서울']
const BORDERLINE_LOCATIONS = ['성남']

const CHILDCARE_TAGS = ['육아', '출산', '어린이집', '가족', '보육', '임산부', '유아']
const STABILITY_TAGS = ['퇴사율5%이하', '설립10년이상', '코스피', '코스닥', '상장']
const FLEX_TAGS = ['재택근무', '유연근무', '탄력근무', '자율출퇴근', '선택근무']
const FINTECH_INDUSTRY = ['금융']
const FINTECH_TAGS = ['핀테크', '금융', '해외송금', '블록체인', '결제', '보험', '증권', '투자']
const FOREIGN_LANG_KEYWORDS = [
  '영어 능통', '영어능통', '비즈니스 영어', '영어 필수', '영어로 업무', '영어로 소통',
  '영문 작성', '영어 커뮤니케이션', '영어 우수자', '외국어 능통', '원어민 수준',
  '중국어 능통', '일본어 능통', 'Business English', '영어 회화 가능', '영어회화 가능',
]

function isRelevantTitle(position) {
  const pos = position.toLowerCase()
  if (EXCLUDE_TITLE.some(ex => pos.includes(ex.toLowerCase()))) return false
  return INCLUDE_TITLE.some(inc => pos.includes(inc.toLowerCase()))
}

function scoreAndBadge(companyTags) {
  let score = 0
  const badges = []
  const tagTitles = companyTags.map(t => t.title || '')
  for (const tag of tagTitles) {
    if (CHILDCARE_TAGS.some(ct => tag.includes(ct))) { score += 3; badges.push('👶 육아친화') }
    else if (STABILITY_TAGS.some(st => tag.includes(st))) { score += 2; badges.push(`🏢 ${tag}`) }
    else if (FLEX_TAGS.some(ft => tag.includes(ft))) { score += 1; badges.push(`🏠 ${tag}`) }
  }
  return { score, badges: [...new Set(badges)] }
}

function extractMinYears(title, requirements) {
  const patterns = [
    /[(\（](\d+)\s*년\s*이상[)\）]/g,
    /경력\s*(\d+)\s*년\s*이상/g,
    /(\d+)\s*년\s*이상\s*경[력험]/g,
    /(\d+)\s*년\s*이상의\s*경[력험]/g,
    /(\d+)\s*년\s*이상/g,
  ]
  const findYears = (text) => {
    const found = []
    for (const p of patterns) {
      let m; p.lastIndex = 0
      while ((m = p.exec(text)) !== null) found.push(parseInt(m[1]))
    }
    return found
  }
  const titleYears = findYears(title)
  if (titleYears.length) return Math.min(...titleYears)
  const reqYears = findYears(requirements)
  if (reqYears.length) return Math.min(...reqYears)
  if (title.includes('시니어') || title.includes('Senior')) return 5
  return null
}

function formatSalary(from, to) {
  if (from && to) return `${from}천~${to}천만원`
  if (to) return `~${to}천만원`
  return '협의'
}

async function fetchJobs(keyword) {
  const url = `https://www.wanted.co.kr/api/v4/jobs?query=${encodeURIComponent(keyword)}&job_sort=job.latest_order&years=-1&locations=all&limit=20&country=kr`
  const res = await fetch(url, { headers: HEADERS })
  if (!res.ok) return []
  const data = await res.json()
  return data.data || []
}

async function fetchDetail(jobId) {
  const res = await fetch(`https://www.wanted.co.kr/api/v4/jobs/${jobId}`, { headers: HEADERS })
  if (!res.ok) return {}
  const data = await res.json()
  return data.job || {}
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')

  try {
    // 키워드별 공고 수집 (중복 제거)
    const allJobs = {}
    for (const kw of KEYWORDS) {
      const jobs = await fetchJobs(kw)
      for (const j of jobs) {
        const jid = j.id
        if (allJobs[jid]) continue
        const pos = j.position || ''
        const loc = j.address?.location || ''
        if (!isRelevantTitle(pos)) continue
        if (![...ALLOWED_LOCATIONS, ...BORDERLINE_LOCATIONS].includes(loc)) continue
        allJobs[jid] = { job: j, keyword: kw }
      }
    }

    // 상세 정보 + 스코어링
    const results = []
    for (const [jid, { job: j }] of Object.entries(allJobs)) {
      const detail = await fetchDetail(jid)
      const tags = detail.company_tags || []
      const { score, badges } = scoreAndBadge(tags)

      const industry = j.company?.industry_name || ''
      const tagTitles = tags.map(t => t.title || '')
      const isFintech = FINTECH_INDUSTRY.some(fi => industry.includes(fi)) ||
        FINTECH_TAGS.some(ft => tagTitles.some(tt => tt.includes(ft)))

      const requirements = detail.detail?.requirements || ''
      const preferred = detail.detail?.preferred_points || ''
      const minYears = extractMinYears(j.position || '', requirements)
      const hasForeignLang = FOREIGN_LANG_KEYWORDS.some(kw => (requirements + ' ' + preferred).includes(kw))

      results.push({
        id: jid,
        company: j.company?.name || '',
        position: j.position || '',
        location: `${j.address?.location || ''} ${j.address?.district || ''}`.trim(),
        salary: formatSalary(j.annual_from, j.annual_to),
        deadline: j.due_time ? j.due_time.slice(0, 10) : '상시',
        score,
        badges,
        industry: isFintech ? '💳 핀테크/금융' : industry,
        isFintech,
        isBorderline: BORDERLINE_LOCATIONS.includes(j.address?.location || ''),
        hasChildcare: badges.some(b => b.includes('육아친화')),
        hasStable: badges.some(b => b.includes('🏢')),
        hasFlex: badges.some(b => b.includes('🏠')),
        minYears,
        hasForeignLang,
        link: `https://www.wanted.co.kr/wd/${jid}`,
      })
      await sleep(150)
    }

    results.sort((a, b) => b.score - a.score)
    res.status(200).json({ jobs: results, updatedAt: new Date().toISOString() })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}
