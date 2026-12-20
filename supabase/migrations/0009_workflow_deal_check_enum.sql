-- Grimsby Sales Coach — add 'deal_check' to the workflow_type enum
-- Created: 2026-05-20
-- Lets the Deal Check workflow persist a coaching_sessions row
-- (workflow = 'deal_check'). Without this, that insert is rejected and
-- the deal-check session is not counted (the Deal Check still returns
-- coaching and still writes deal_check_diagnostics — this is just for
-- session-count parity).
-- Safe to re-run.

alter type workflow_type add value if not exists 'deal_check';
