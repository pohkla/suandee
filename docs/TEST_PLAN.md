# Acceptance tests (pending real UAT)
Use separate test Supabase project, accounts A and B, sample data. Never test with production records.
| ID | Test | Expected |
|---|---|---|
| AUTH-01 | Valid/invalid credentials, reload and expired token | Correct login, isolation, session recovery |
| DB-01 | A creates garden, activity, customer sale, expense, plan | Persisted snapshot and revision |
| RLS-01 | B/anonymous REST attempts to read or modify A row | Denied or zero accessible rows; A unchanged |
| SYNC-01 | A on second device | Same data after sync |
| SYNC-02 | Offline create/edit, close and relaunch cached PWA, reconnect | Pending survives and syncs exactly once |
| SYNC-03 | Conflicting updates on two devices | No silent overwrite; backup both and explicit resolution |
| SYNC-04 | Logout while offline or pending, expired token | Data protected, re-login retains pending |
| REG-01 | All six activities, mixed ingredients, harvest grades | Correct saved and shown values |
| REG-02 | Customer and finance summaries, garden rankings | Totals, payment status and period filters correct |
| REG-03 | Recurring tasks, overdue status, completion, ICS | Expected schedule, no plan counted as actual |
| REG-04 | Import V1.6 backup, JSON roundtrip, CSV | No unintended loss or duplicates |
| PWA-01 | Android Chrome, iOS Safari install; offline reload; cache update | Correct shell and assets |
| OPS-01 | Backup restore and rollback drill | Recoverable test data and release |

Automated smoke tests in tests/ verify files and build only. All above need execution/evidence before production approval. Record environment, expected/actual, pass/fail and defect IDs.
| AUTH-02 | In isolated Supabase, attempt account creation as an ordinary owner and as the configured admin; sign in with the new account | Ordinary owner denied; admin creates a confirmed account; new owner sees only their own data |
