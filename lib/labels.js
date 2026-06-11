// Shared display labels and small formatting helpers (Korean UI).

export const CALL_STATUS = {
  draft: { label: '준비중', tone: 'gray' },
  open: { label: '공모중', tone: 'green' },
  closed: { label: '마감', tone: 'gray' },
};

export const APPLICATION_STATUS = {
  submitted: { label: '접수', tone: 'blue' },
  reviewing: { label: '심사중', tone: 'amber' },
  selected: { label: '선정', tone: 'green' },
  rejected: { label: '미선정', tone: 'red' },
};

export const PROJECT_STATUS = {
  active: { label: '수행중', tone: 'green' },
  completed: { label: '완료', tone: 'blue' },
  suspended: { label: '중단', tone: 'red' },
};

export const REPORT_STATUS = {
  submitted: { label: '제출', tone: 'blue' },
  approved: { label: '승인', tone: 'green' },
  revision: { label: '보완요청', tone: 'amber' },
};

export const REPORT_KIND = {
  progress: { label: '진도보고' },
  final: { label: '최종보고' },
};

// The four lifecycle stages of a research project.
export const STAGES = [
  { key: 'call', label: '공모' },
  { key: 'selection', label: '선정' },
  { key: 'management', label: '관리' },
  { key: 'closing', label: '마무리' },
];

export function won(n) {
  const v = Number(n || 0);
  return `${v.toLocaleString('ko-KR')}원`;
}

export function shortWon(n) {
  const v = Number(n || 0);
  if (v >= 100000000) return `${(v / 100000000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}억원`;
  if (v >= 10000) return `${(v / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 0 })}만원`;
  return `${v.toLocaleString('ko-KR')}원`;
}

export function fmtDate(s) {
  if (!s) return '-';
  return String(s).slice(0, 10);
}
