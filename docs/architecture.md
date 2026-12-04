# Backend architecture
```mermaid
flowchart TD
UI[React UI]-->Q[TanStack Query hooks]-->C[API client]-->M[MSW handlers]-->S[Services]-->R[Repository interfaces]-->D[Dexie IndexedDB]
S-->SH[Shared schemas, permissions and engines]
```
Only repository adapters access IndexedDB. MSW and fake JWT operate in the browser and are demo-only, not a production security boundary.
## Request pipeline
The reusable createApiPipeline composes middleware in this order:
requestId → latency/failure injection → rateLimit → auth → authorize → validate → handler → audit → errorMapper.
MSW route handlers keep transport parsing and response shaping separate from service rules and repository data access. The browser worker is started before React mounts; tests use MSW's Node server and fake IndexedDB.
