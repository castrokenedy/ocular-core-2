# OCULAR GATEWAY — API CONTRACT (v1)

> **Contrato de referência.** Este documento é a autoridade sobre o contrato HTTP do
> Ocular Gateway. A implementação atual é um **adapter temporário em Readdy Backend
> Functions**; o serviço definitivo será um **Ocular Gateway Python/FastAPI externo**
> que **deverá reproduzir exatamente este contrato** para permitir a migração sem
> alterar o frontend nem os conectores.

- **Versão da API:** `v1`
- **Serviço (contrato):** Ocular Gateway
- **Rede:** todas as rotas são servidas sob o prefixo `/api/v1/` (health fora do prefixo).
- **Transporte:** HTTPS, JSON (`application/json`).
- **Autoridade:** toda autenticação machine-to-machine é resolvida **no backend**.

---

## 1. Autenticação (Connector Authentication)

Os endpoints de connector exigem um **Connector Token** no header:

```
Authorization: Bearer <connector-token>
```

- O token é `oc_live_<random>` (32 bytes de entropia criptográfica).
- O servidor **nunca** armazena o token em texto puro — apenas `token_hash` (SHA-256) e um `token_prefix` para exibição.
- A resolução de `connector_id` e `organization_id` é feita **server-side a partir do token**.
- Um token revogado/expirado **deixa de ser aceito imediatamente**.

Códigos de falha de autenticação: `CONNECTOR_UNAUTHORIZED` (401), `CONNECTOR_REVOKED` (403), `CONNECTOR_DISABLED` (403).

---

## 2. Health checks

### `GET /health/live`
Processo vivo (não verifica dependências).
```json
{ "status": "ok" }
```

### `GET /health/ready`
Verifica dependências necessárias para receber tráfego (configuração + conectividade de banco).
```json
{ "status": "ready", "checks": { "database": "ok" } }
```
Se o banco estiver indisponível → HTTP `503` com `{ "status": "not_ready", "checks": { "database": "unavailable" } }`.

---

## 3. Identidade do connector

### `GET /api/v1/connectors/me`
Valida o token e retorna o contexto resolvido server-side (útil como "quem sou eu").
```json
{
  "connectorId": "uuid",
  "organizationId": "uuid",
  "connectorName": "Connector Recepção — Unidade Sul",
  "scope": "ingest",
  "status": "authenticated"
}
```

---

## 4. Heartbeat

### `POST /api/v1/connectors/heartbeat`
**Request**
```json
{
  "version": "0.1.0",
  "queueDepth": 3,
  "diskUsagePercent": 42.5,
  "status": "online",
  "devicesDetected": 2
}
```
**Server-side:** identifica o connector pelo token, atualiza `last_seen_at`, `version`,
`queue_depth`, `disk_usage`, `devices_detected`. O **status efetivo é derivado do
`last_seen_at`** (heartbeat recente → `online`; atrasado → `degraded`; expirado → `offline`) —
não se confia apenas no status enviado.

**Response 200**
```json
{ "accepted": true, "serverTime": "2026-09-29T12:00:00.000Z", "connectorId": "uuid", "status": "online" }
```

---

## 5. Ingestão — criação de sessão

### `POST /api/v1/ingestion/sessions`
**Headers**
```
Authorization: Bearer <connector-token>
Idempotency-Key: <string única>
Content-Type: application/json
```
**Request**
```json
{
  "studyInstanceUID": "1.2.826.0.1.3680043.8.498.0000000001",
  "expectedInstances": 128,
  "source": "dicom",
  "metadata": {}
}
```
- `organizationId` **não** é aceito como autoridade. Se vier no payload e divergir do token → rejeitado (cross-tenant).
- `source` ∈ `manual | upload | dicom | dicomweb | connector | api`.

**Idempotência (obrigatória):** requer o header `Idempotency-Key`. A combinação
`organization_id + idempotency_key` é única no banco (`ingestion_sessions_idem_uniq`).
Repetir a mesma chave **retorna a MESMA sessão** e não cria duplicata.

- **201 Created** quando a sessão é criada.
- **200 OK** quando uma sessão idempotente existente é retornada.

```json
{ "session": { "id": "uuid", "status": "created", "idempotency_key": "...", "...": "..." },
  "duplicated": true }
```

---

## 6. Ingestão — consulta e conclusão

### `GET /api/v1/ingestion/sessions/{id}`
Retorna a sessão **se pertencer à organização do token**; caso contrário `SESSION_NOT_FOUND` (404).
```json
{ "session": { "id": "uuid", "status": "receiving", "received_instances": 12 } }
```

### `POST /api/v1/ingestion/sessions/{id}/complete`
Valida a transição de estado, marca a sessão como `processing` e **enfileira um
processing_job** (`dicom_validation`) — **ACK rápido, processamento assíncrono**.
Não executa trabalho pesado (pydicom, thumbnail, IA) dentro da request.

**Response 202**
```json
{ "accepted": true, "sessionId": "uuid", "status": "processing", "processingJobId": "uuid" }
```

**Máquina de estados da ingestão (transições válidas):**
```
created → receiving → validating → matching → processing → ready → completed
   ↘          ↘            ↘           ↘           ↘
  error ← ─────────────── (qualquer estado não-terminal)
unmatched, expired
```
Estado terminal: `completed`, `expired`. Transição inválida → HTTP `409`.

---

## 7. Correlation ID e Request ID

- **Request ID:** identifica uma única request HTTP. Gerado no Gateway se `X-Request-ID` não vier.
- **Correlation ID:** identifica uma operação distribuída (logs, eventos, jobs, IA, RetiSync). Se o cliente enviar `X-Correlation-ID`, é preservado; caso contrário o Gateway gera (igual ao request id).
- Ambos são devolvidos no **error model** e propagados para `event_log.correlation_id`, `processing_jobs.metadata` e logs estruturados.

---

## 8. Error model (padronizado)

```json
{
  "error": {
    "code": "CONNECTOR_UNAUTHORIZED",
    "message": "Connector authentication failed.",
    "requestId": "uuid",
    "correlationId": "uuid"
  }
}
```

| Código | HTTP | Significado |
| --- | --- | --- |
| `CONNECTOR_UNAUTHORIZED` | 401 | Token ausente/inválido |
| `CONNECTOR_REVOKED` | 403 | Credencial revogada |
| `CONNECTOR_DISABLED` | 403 | Connector desativado/inexistente |
| `INVALID_REQUEST` | 400 / 403 / 409 | Payload/rota/transição inválidos; cross-tenant (403) |
| `IDEMPOTENCY_CONFLICT` | 409 | Conflito de idempotência |
| `SESSION_NOT_FOUND` | 404 | Sessão inexistente ou de outra organização |
| `DATABASE_UNAVAILABLE` | 503 | Dependência indisponível |
| `INTERNAL_ERROR` | 500 | Erro inesperado (nunca expõe stack trace) |

`UNAUTHENTICATED` (401), `FORBIDDEN` (403) e `NOT_FOUND` (404) são usados pela
**Admin API** (user JWT).

---

## 9. Admin API (user JWT) — superfície administrativa

Usada pelo frontend administrativo (não é M2M). Autentica com o JWT do usuário e resolve
a organização **server-side** via `org_members`. Corpo sempre com `op`:

| `op` | Efeito |
| --- | --- |
| `connectors.register` | Cria connector + emite credencial (token retornado **uma única vez**) |
| `connectors.revoke` | Revoga o connector e todas as credenciais ativas |
| `credentials.issue` | Emite nova credencial (rotação) para um connector |
| `credentials.revoke` | Revoga uma credencial individual (efeito imediato) |

O frontend **nunca** gera token, **nunca** hasheia token e **nunca** valida credencial — apenas administra.

---

## 10. Compatibilidade de migração

O Ocular Gateway Python deve expor os mesmos caminhos, verbos, headers, payloads e códigos
de erro. Quando isso acontecer, a única mudança necessária no produto será apontar o
`GATEWAY_CONNECTOR_BASE` (e o endpoint admin) para o novo host — **sem tocar no domínio**.

---

## 11. Como um serviço externo se conecta (Python Gateway)

> ⚠️ **Não existe `DATABASE_URL`.** O Readdy Backend é gerenciado e **não expõe** uma
> string de conexão Postgres (usuário/senha) para serviços externos. Nenhum serviço
> externo deve tentar abrir conexão TCP direta com o banco.

O caminho de integração suportado é **HTTPS contra as Backend Functions**, que são a
porta de entrada server-side real:

```
Ocular Gateway Python (externo)
        │  HTTPS · JSON
        ▼
Readdy Backend Functions   ← porta de entrada suportada
        │  (service-side auth + service-role DB access)
        ▼
Postgres (gerenciado, nunca exposto)
```

### Endpoints base

| Superfície | URL base |
| --- | --- |
| Connector API (M2M) | `https://<backend-host>/functions/v1/gateway-connector-api` |
| Admin API (user JWT) | `https://<backend-host>/functions/v1/gateway-admin` |

### Headers obrigatórios por tipo de chamada

```
# M2M (Connector API)
Authorization: Bearer oc_live_<connector-token>
Idempotency-Key: <string única>        # obrigatório em POST /api/v1/ingestion/sessions
X-Correlation-ID: <uuid>               # opcional (Gateway gera se ausente)
```

### Regras

- **Sem conexão direta ao banco.** Todo acesso a dados passa pelas Functions (que usam a
  service role server-side e aplicam a resolução de organização a partir do token).
- **Sem `SUPABASE_SERVICE_ROLE_KEY` no cliente.** Se o Python precisar de privilégio
  elevado, ele não recebe a service role — ele chama a Admin/Connector API.
- **Migração sem tocar no domínio:** quando o Gateway Python assumir a responsabilidade,
  ele deve reproduzir este contrato; a troca é apenas apontar a base URL para o novo host.
- Se um dia for necessário acesso Postgres direto (Fora do Readdy Backend), o pré-requisito
  é **migrar o backend para um projeto Postgres próprio/SaaS Supabase**, onde a
  `DATABASE_URL` existe e é obtida pelo dono do projeto — nunca colada em chat.