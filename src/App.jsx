import { useState, useEffect, useMemo } from 'react'

const FILTERS_INIT = {
  onlyBookmarked: false,
  onlyFintech: false,
  showBorderline: true,
  onlyChildcare: false,
  onlyStable: false,
  onlyFlex: false,
  hideForeign: false,
  maxYears: 10,
  minScore: 0,
}

export default function App() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [bookmarks, setBookmarks] = useState(() => {
    const s = localStorage.getItem('job-bookmarks')
    return s ? new Set(JSON.parse(s)) : new Set()
  })
  const [filters, setFilters] = useState(FILTERS_INIT)
  const [showFilters, setShowFilters] = useState(false)
  const [expandedId, setExpandedId] = useState(null)

  useEffect(() => {
    fetch('/api/jobs')
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setJobs(d.jobs)
        setUpdatedAt(d.updatedAt)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const toggleBookmark = (id) => {
    const next = new Set(bookmarks)
    next.has(id) ? next.delete(id) : next.add(id)
    setBookmarks(next)
    localStorage.setItem('job-bookmarks', JSON.stringify([...next]))
  }

  const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val }))

  const filtered = useMemo(() => jobs.filter(j => {
    if (filters.onlyBookmarked && !bookmarks.has(j.id)) return false
    if (filters.onlyFintech && !j.isFintech) return false
    if (!filters.showBorderline && j.isBorderline) return false
    if (filters.onlyChildcare && !j.hasChildcare) return false
    if (filters.onlyStable && !j.hasStable) return false
    if (filters.onlyFlex && !j.hasFlex) return false
    if (filters.hideForeign && j.hasForeignLang) return false
    if (j.score < filters.minScore) return false
    if (j.minYears !== null && j.minYears > filters.maxYears) return false
    return true
  }), [jobs, bookmarks, filters])

  const stats = useMemo(() => ({
    total: filtered.length,
    bookmarked: filtered.filter(j => bookmarks.has(j.id)).length,
    fintech: filtered.filter(j => j.isFintech).length,
    childcare: filtered.filter(j => j.hasChildcare).length,
    stable: filtered.filter(j => j.hasStable).length,
    flex: filtered.filter(j => j.hasFlex).length,
  }), [filtered, bookmarks])

  const activeFilterCount = [
    filters.onlyBookmarked, filters.onlyFintech, !filters.showBorderline,
    filters.onlyChildcare, filters.onlyStable, filters.onlyFlex,
    filters.hideForeign, filters.maxYears < 10, filters.minScore > 0,
  ].filter(Boolean).length

  return (
    <div style={{ minHeight: '100vh', background: '#F0F4FF', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto', minHeight: '100vh', background: '#F8F9FF', display: 'flex', flexDirection: 'column' }}>

        {/* 헤더 */}
        <div style={{ background: 'linear-gradient(135deg, #3B5BDB 0%, #5C7CFA 100%)', padding: '36px 24px 24px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: -40, right: -40, width: 180, height: 180, background: 'rgba(255,255,255,0.08)', borderRadius: '50%' }} />
          <div style={{ position: 'absolute', bottom: -20, left: -20, width: 120, height: 120, background: 'rgba(255,255,255,0.06)', borderRadius: '50%' }} />
          <div style={{ position: 'relative' }}>
            <div style={{ fontSize: '28px', fontWeight: '800', color: 'white', marginBottom: '4px' }}>💼 채용공고 트래커</div>
            <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.75)', marginBottom: '20px' }}>수익전략 · 사업기획 · 핀테크 포지션 모아보기</div>

            {/* 통계 카드 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {[
                { label: '전체', value: stats.total, emoji: '📋' },
                { label: '찜', value: stats.bookmarked, emoji: '❤️' },
                { label: '핀테크', value: stats.fintech, emoji: '💳' },
                { label: '육아친화', value: stats.childcare, emoji: '👶' },
                { label: '안정적', value: stats.stable, emoji: '🏢' },
                { label: '유연근무', value: stats.flex, emoji: '🏠' },
              ].map(s => (
                <div key={s.label} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '12px', padding: '10px 12px', backdropFilter: 'blur(4px)' }}>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'white' }}>{loading ? '…' : s.value}</div>
                  <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.8)' }}>{s.emoji} {s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 필터 토글 버튼 */}
        <div style={{ background: 'white', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #EEF0FF', position: 'sticky', top: 0, zIndex: 10 }}>
          <div style={{ fontSize: '13px', color: '#666' }}>
            {loading ? '불러오는 중...' : `${filtered.length}개 공고`}
            {updatedAt && <span style={{ color: '#aaa', marginLeft: '8px' }}>· {new Date(updatedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} 기준</span>}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '99px', border: 'none', background: activeFilterCount > 0 ? '#3B5BDB' : '#EEF0FF', color: activeFilterCount > 0 ? 'white' : '#3B5BDB', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
          >
            🔧 필터 {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>
        </div>

        {/* 필터 패널 */}
        {showFilters && (
          <div style={{ background: 'white', padding: '16px', borderBottom: '1px solid #EEF0FF' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '16px' }}>
              {[
                { key: 'onlyBookmarked', label: '❤️ 찜한 공고만' },
                { key: 'onlyFintech', label: '💳 금융/핀테크만' },
                { key: 'showBorderline', label: '📍 판교(성남) 포함', invert: true },
                { key: 'onlyChildcare', label: '👶 육아친화만' },
                { key: 'onlyStable', label: '🏢 안정적인 회사만' },
                { key: 'onlyFlex', label: '🏠 유연근무만' },
                { key: 'hideForeign', label: '🌐 외국어 필수 제외' },
              ].map(({ key, label, invert }) => (
                <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: filters[key] !== invert ? '#EEF0FF' : '#f9f9f9', cursor: 'pointer', fontSize: '13px', fontWeight: filters[key] !== invert ? '700' : '400', color: filters[key] !== invert ? '#3B5BDB' : '#666' }}>
                  <input type="checkbox" checked={invert ? !filters[key] : filters[key]} onChange={e => setFilter(key, invert ? !e.target.checked : e.target.checked)} style={{ accentColor: '#3B5BDB' }} />
                  {label}
                </label>
              ))}
            </div>
            <div style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                <span style={{ color: '#555', fontWeight: '600' }}>최대 요구 경력</span>
                <span style={{ color: '#3B5BDB', fontWeight: '700' }}>{filters.maxYears}년 이하</span>
              </div>
              <input type="range" min="0" max="15" value={filters.maxYears} onChange={e => setFilter('maxYears', Number(e.target.value))} style={{ width: '100%', accentColor: '#3B5BDB' }} />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                <span style={{ color: '#555', fontWeight: '600' }}>최소 점수</span>
                <span style={{ color: '#3B5BDB', fontWeight: '700' }}>{filters.minScore}점 이상</span>
              </div>
              <input type="range" min="0" max="10" value={filters.minScore} onChange={e => setFilter('minScore', Number(e.target.value))} style={{ width: '100%', accentColor: '#3B5BDB' }} />
            </div>
            <button onClick={() => setFilters(FILTERS_INIT)} style={{ marginTop: '12px', width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #ddd', background: 'white', color: '#999', fontSize: '13px', cursor: 'pointer' }}>
              필터 초기화
            </button>
          </div>
        )}

        {/* 공고 목록 */}
        <div style={{ flex: 1, padding: '12px 16px 24px' }}>
          {loading && (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>🔍</div>
              <div style={{ fontSize: '15px', color: '#999', marginBottom: '8px' }}>원티드에서 공고 불러오는 중...</div>
              <div style={{ fontSize: '12px', color: '#bbb' }}>키워드별로 검색 후 스코어링까지 1~2분 걸려요</div>
            </div>
          )}
          {error && (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>⚠️</div>
              <div style={{ fontSize: '15px', color: '#e03131' }}>{error}</div>
            </div>
          )}
          {!loading && !error && filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>📭</div>
              <div style={{ fontSize: '15px', color: '#999' }}>조건에 맞는 공고가 없어요</div>
            </div>
          )}
          {filtered.map(job => {
            const isBookmarked = bookmarks.has(job.id)
            const isExpanded = expandedId === job.id
            const stars = '⭐'.repeat(Math.min(job.score, 5))
            return (
              <div key={job.id} style={{ background: 'white', borderRadius: '16px', marginBottom: '10px', boxShadow: '0 2px 10px rgba(59,91,219,0.07)', borderLeft: `4px solid ${job.isFintech ? '#5C7CFA' : job.hasChildcare ? '#FF8FAB' : '#E9ECEF'}`, overflow: 'hidden' }}>
                {/* 카드 헤더 */}
                <div style={{ padding: '14px 16px', cursor: 'pointer' }} onClick={() => setExpandedId(isExpanded ? null : job.id)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13px', color: '#888', marginBottom: '3px', fontWeight: '600' }}>{job.company}</div>
                      <div style={{ fontSize: '15px', fontWeight: '700', color: '#1A1A2E', lineHeight: 1.3, marginBottom: '8px' }}>{job.position}</div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {job.isFintech && <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '99px', background: '#EEF0FF', color: '#3B5BDB', fontWeight: '700' }}>💳 핀테크</span>}
                        {job.badges.map((b, i) => (
                          <span key={i} style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '99px', background: b.includes('👶') ? '#FFEFF4' : b.includes('🏢') ? '#F0F9F0' : '#FFF8F0', color: '#555', fontWeight: '600' }}>{b}</span>
                        ))}
                        {job.hasForeignLang && <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '99px', background: '#FFF3BF', color: '#976600', fontWeight: '600' }}>🌐 외국어</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', flexShrink: 0 }}>
                      <button onClick={(e) => { e.stopPropagation(); toggleBookmark(job.id) }} style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>
                        {isBookmarked ? '❤️' : '🤍'}
                      </button>
                      {stars && <div style={{ fontSize: '11px' }}>{stars}</div>}
                    </div>
                  </div>
                </div>

                {/* 펼쳤을 때 상세 */}
                {isExpanded && (
                  <div style={{ padding: '0 16px 16px', borderTop: '1px solid #F0F2FF' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', margin: '12px 0' }}>
                      {[
                        { label: '📍 위치', value: job.location + (job.isBorderline ? ' (판교권역)' : '') },
                        { label: '🏭 업종', value: job.industry || '미기재' },
                        { label: '💰 연봉', value: job.salary },
                        { label: '📅 마감', value: job.deadline },
                        { label: '🗓 경력', value: job.minYears !== null ? `${job.minYears}년 이상` : '경력 무관/미기재' },
                        { label: '📊 점수', value: `${job.score}점` },
                      ].map(({ label, value }) => (
                        <div key={label} style={{ background: '#F8F9FF', borderRadius: '8px', padding: '8px 10px' }}>
                          <div style={{ fontSize: '11px', color: '#999', marginBottom: '2px' }}>{label}</div>
                          <div style={{ fontSize: '13px', fontWeight: '600', color: '#333' }}>{value}</div>
                        </div>
                      ))}
                    </div>
                    <a href={job.link} target="_blank" rel="noreferrer"
                      style={{ display: 'block', textAlign: 'center', padding: '12px', borderRadius: '12px', background: 'linear-gradient(135deg, #3B5BDB, #5C7CFA)', color: 'white', fontWeight: '700', fontSize: '14px', textDecoration: 'none' }}>
                      원티드에서 보기 →
                    </a>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
