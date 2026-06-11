import { reviewApplicationAction } from '../../../../actions/applications';

export default function ReviewForm({ id, defaultScore, defaultComment }) {
  return (
    <form action={reviewApplicationAction}>
      <input type="hidden" name="id" value={id} />

      <label className="field">
        <span>평가 점수 (0~100)</span>
        <input type="number" name="score" min="0" max="100" defaultValue={defaultScore} placeholder="예: 85" />
      </label>
      <label className="field">
        <span>심사 의견</span>
        <textarea name="review_comment" defaultValue={defaultComment} placeholder="선정/미선정 사유를 작성하세요." />
      </label>

      <div className="actions mt">
        <button className="btn" type="submit" name="decision" value="selected">선정 (과제 개설)</button>
        <button className="btn ghost" type="submit" name="decision" value="reviewing">심사중으로</button>
        <button className="btn danger" type="submit" name="decision" value="rejected">미선정</button>
      </div>
    </form>
  );
}
