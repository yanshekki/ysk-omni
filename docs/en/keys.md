# API keys

Keys are `omni_live_…`. Create in Admin or CLI. The secret is shown once (and copied automatically in Admin, with a **Quick Connect** modal offering ready-to-paste cURL, TypeScript SDK, Python SDK, Anthropic API, and Cursor / Open WebUI snippets).

## Role and mode

| Field | Values |
|-------|--------|
| Role | `admin` · `client` |
| Mode | `safe` (external) · `agent` (full media + tools) |
| Rate | Requests per minute |
| IP allowlist | One IP or CIDR per line. Empty = all IPs |
| Allowed models | Multi-select + extra ids. Empty = all models |

Admin OTP sessions are unrestricted for models (empty allowlist).

## Allowlist

Stored as JSON on the key. Exact id match (`echo`, `piper/lessac-high`, `org/repo:Q4_K_M`).

- Empty list: no restriction (shared catalog — tenant A’s pull is visible to tenant B unless you set allowlists)
- Non-empty: chat, embeddings, image, video, speech, transcribe, `POST /v1/models/pull`, and `GET /v1/models` only accept those ids
- Miss → **403** `model_not_allowed`
- Optional: `OMNI_REQUIRE_CLIENT_ALLOWLIST=true` requires a list on **new** client keys

Do not give **admin** API keys to apps. Admin keys on `/v1` can still read any document (audited). Set `OMNI_V1_ADMIN_OWNER_SCOPE=true` to owner-scope them. Cross-tenant listing stays on `/admin/api/documents`.

```bash
ysk-omni key create -n app -r client -m safe --models echo,piper/lessac-high
ysk-omni key update <id> --models echo
```

Clients discover the list with `GET /v1/models`.
