# Backend architecture
```mermaid
flowchart TD
UI[React UI]-->Q[TanStack Query hooks]-->C[API client]-->M[MSW handlers]-->S[Services]-->R[Repository interfaces]-->D[Dexie IndexedDB]
S-->SH[Shared schemas, permissions and engines]
```
Only repository adapters access IndexedDB. MSW and fake JWT operate in the browser and are demo-only, not a production security boundary.