import { CHECKS } from './catalog.mjs';
// Incidents opened before email alerts existed are never emailed (their state is old news).
export const ALERTS_SINCE = '2026-12-14T00:00:00Z';
const nameOf = id => CHECKS.find(check => check.id === id)?.name || id;
const eastern = value => new Date(value).toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' }) + ' ET';
const minutes = (from, to) => Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60000));

// Decide which emails this round owes. One email covers every service that went down together.
export function planAlerts(state) {
  const fresh = state.incidents.filter(i => i.startedAt >= ALERTS_SINCE);
  const down = fresh.filter(i => !i.resolvedAt && !i.alertedAt);
  const recovered = fresh.filter(i => i.resolvedAt && i.alertedAt && !i.recoveryAlertedAt);
  const alerts = [];
  if (down.length) alerts.push({ kind: 'down', incidents: down,
    subject: `URGENT: ShiurBank ${down.map(i => nameOf(i.checkId)).join(', ')} ${down.length > 1 ? 'are' : 'is'} down`,
    lines: down.map(i => `${nameOf(i.checkId)}: failed two checks in a row, since ${eastern(i.firstObservedAt || i.startedAt)}.`) });
  if (recovered.length) alerts.push({ kind: 'recovered', incidents: recovered,
    subject: `Resolved: ShiurBank ${recovered.map(i => nameOf(i.checkId)).join(', ')} working again`,
    lines: recovered.map(i => `${nameOf(i.checkId)}: working again at ${eastern(i.resolvedAt)} (down about ${minutes(i.startedAt, i.resolvedAt)} min).`) });
  return alerts;
}

export function markSent(alert, now) {
  for (const incident of alert.incidents) incident[alert.kind === 'down' ? 'alertedAt' : 'recoveryAlertedAt'] = new Date(now).toISOString();
}

export function emailBody(alert, runUrl) {
  return [...alert.lines, '', 'Status page: https://status.shiurbank.org', ...(runUrl ? [`Check log: ${runUrl}`] : [])].join('\n');
}
