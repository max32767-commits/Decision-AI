import {
  CALL_STATUS,
  APPLICATION_STATUS,
  PROJECT_STATUS,
  REPORT_STATUS,
  STAGES,
} from '@/lib/labels';

const MAPS = {
  call: CALL_STATUS,
  application: APPLICATION_STATUS,
  project: PROJECT_STATUS,
  report: REPORT_STATUS,
};

export function Badge({ kind, status }) {
  const meta = MAPS[kind]?.[status] || { label: status, tone: 'gray' };
  return <span className={`badge ${meta.tone}`}>{meta.label}</span>;
}

export function Progress({ value }) {
  const v = Math.max(0, Math.min(100, Number(value || 0)));
  return (
    <div className="progress-bar" title={`${v}%`}>
      <span style={{ width: `${v}%` }} />
    </div>
  );
}

// currentStage: 0=공모,1=선정,2=관리,3=마무리(완료)
export function StageBar({ current }) {
  return (
    <div className="stages">
      {STAGES.map((s, i) => (
        <div key={s.key} className={`step ${i < current ? 'done' : i === current ? 'current' : ''}`}>
          <span className="dot" />
          <div>{s.label}</div>
        </div>
      ))}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
