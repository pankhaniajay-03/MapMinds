See /app/integration_playbook_expert_v2 reference. Auth-gated testing notes:

- Backend listens on 0.0.0.0:8001 (supervisor-managed).
- Frontend calls REACT_APP_BACKEND_URL/api/...
- /api/auth/me supports both Authorization: Bearer <token> and session_token cookie.
- JWT/email login: store token in localStorage; sent as Bearer header.
- Google login: emergent session_token stored as httpOnly cookie on /api/auth/session.

Testing playbook (from integration agent) saved here for reference.
