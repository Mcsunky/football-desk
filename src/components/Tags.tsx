export function CountTags(row: {
  won: number;
  lost: number;
  void?: number;
  pending?: number;
  unverified?: number;
}) {
  return (
    <span className="tags">
      <span className="tag tag-win">
        <span className="num">{row.won}</span> won
      </span>
      <span className="tag tag-loss">
        <span className="num">{row.lost}</span> lost
      </span>
      {row.void ? (
        <span className="tag tag-void">
          <span className="num">{row.void}</span> void
        </span>
      ) : null}
      {row.pending ? (
        <span className="tag tag-void">
          <span className="num">{row.pending}</span> pending
        </span>
      ) : null}
      {row.unverified ? (
        <span className="tag tag-void">
          <span className="num">{row.unverified}</span> unverified
        </span>
      ) : null}
    </span>
  );
}
