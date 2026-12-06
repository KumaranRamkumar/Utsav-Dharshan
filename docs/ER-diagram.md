# Data model

```mermaid
erDiagram
  users ||--o{ events : submits
  cities ||--o{ events : hosts
  categories ||--o{ events : classifies
  events ||--o{ reports : receives
  users ||--o{ saved_events : saves
  events ||--o{ saved_events : saved_in
  users ||--o{ activity_logs : performs
```

Event lifecycle: `pending` -> `approved` | `rejected` -> (contributor edits) -> `pending`.
Event state (separate from review status): `scheduled` | `rescheduled` | `cancelled`.
