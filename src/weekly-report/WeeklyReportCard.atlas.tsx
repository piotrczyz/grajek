import { Lead, LinkButton, Notice, Panel, Row, RowList, ScreenHeader, WeekStrip, type WeekStripDay } from '../atlas/index.ts';
import { REPORT_EMPTY, REPORT_FAILED, REPORT_HOME, REPORT_LOADING, REPORT_STRIP_LABEL, TITLE, type WeeklyReportRows } from './copy.ts';

export type ReportView =
  | { kind: 'loading' | 'failed' }
  | { kind: 'ready'; report: WeeklyReportRows | null; days: readonly WeekStripDay[] };

/** Atlas `week`: the report of the previous week, its states and the way back. Stateless. */
export function WeeklyReportCardAtlas({ view }: { view: ReportView }) {
  const report = view.kind === 'ready' ? view.report : null;
  return (
    <section aria-labelledby="report-title">
      <ScreenHeader id="report-title" title={TITLE} />
      <Notice live>{view.kind === 'loading' ? REPORT_LOADING : null}</Notice>
      <Notice role="alert" tone="warn">
        {view.kind === 'failed' ? REPORT_FAILED : null}
      </Notice>
      {view.kind === 'ready' && !report ? <Notice>{REPORT_EMPTY}</Notice> : null}
      {view.kind === 'ready' && report ? (
        <>
          <Lead>
            {report.dates} · {report.programNote}
          </Lead>
          {report.quiet ? <Notice>{report.quiet}</Notice> : null}
          {report.rows.length > 0 ? (
            <Panel tone="plain">
              <WeekStrip days={view.days} label={REPORT_STRIP_LABEL} />
              <RowList>
                {report.rows.map((row) => (
                  <Row key={row.label} label={row.label} value={row.value} />
                ))}
                {report.suggestion ? <Row label={report.suggestion.label} value={report.suggestion.text} /> : null}
              </RowList>
            </Panel>
          ) : null}
        </>
      ) : null}
      <LinkButton variant="outline" href="#">
        {REPORT_HOME}
      </LinkButton>
    </section>
  );
}
