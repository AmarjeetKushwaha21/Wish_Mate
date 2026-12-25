import { Badge } from '../common/Badge.jsx';

export function StatusBadge({ status, simulated = false }) {
  if (simulated) {
    return <Badge tone="warning">SIMULATED</Badge>;
  }

  const map = {
    pending: { tone: 'info', label: 'Pending' },
    queued: { tone: 'info', label: 'Queued' },
    processing: { tone: 'info', label: 'Processing' },
    sent: { tone: 'brand', label: 'Sent' },
    delivered: { tone: 'success', label: 'Delivered' },
    read: { tone: 'success', label: 'Read' },
    failed: { tone: 'danger', label: 'Failed' },
    skipped: { tone: 'neutral', label: 'Skipped' },
    expired: { tone: 'neutral', label: 'Expired' },
    cancelled: { tone: 'neutral', label: 'Cancelled' },
    deferred: { tone: 'warning', label: 'Deferred' },
    unknown_outcome: { tone: 'warning', label: 'Unknown outcome' },
    ready: { tone: 'success', label: 'Connected' },
    not_configured: { tone: 'neutral', label: 'Not Configured' },
    simulated: { tone: 'warning', label: 'SIMULATED (Console)' },
    error: { tone: 'danger', label: 'Error' },
    verified: { tone: 'success', label: 'Verified' },
    test_sent: { tone: 'info', label: 'Test Sent' },
    unverified: { tone: 'warning', label: 'Unverified' },
    revoked: { tone: 'danger', label: 'Revoked' },
  };

  const entry = map[status] || { tone: 'neutral', label: status || 'Unknown' };
  return <Badge tone={entry.tone}>{entry.label}</Badge>;
}
