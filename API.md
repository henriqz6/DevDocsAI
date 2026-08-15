# API HTTP

Todas as rotas, exceto login, usam o cookie HTTP-only `devdocs_session`. Erros retornam `{ "error": "mensagem" }`.

| Método | Rota | Acesso | Função |
|---|---|---|---|
| POST | `/api/auth/login` | público | autentica e cria cookie |
| POST | `/api/auth/logout` | autenticado | encerra sessão |
| GET | `/api/auth/session` | autenticado | retorna usuário atual |
| GET / POST | `/api/spaces` | autenticado | lista/cria espaços |
| GET / PATCH / DELETE | `/api/spaces/:id` | membro/owner | detalhe e gestão |
| POST | `/api/spaces/:id/documents` | editor | upload e processamento |
| DELETE | `/api/documents/:id` | editor | remove arquivo e chunks |
| POST | `/api/documents/:id/reprocess` | editor | recria chunks |
| POST | `/api/spaces/:id/ask` | leitor | pergunta, recuperação e resposta |
| GET | `/api/conversations/:id` | autor/admin | histórico completo |
| POST | `/api/messages/:id/feedback` | autor | cria ou atualiza feedback |
| GET | `/api/admin/dashboard` | admin | métricas operacionais |

## Perguntar

```json
POST /api/spaces/:id/ask
{
  "question": "Qual o prazo de reconhecimento de um P1?",
  "conversationId": "opcional"
}
```

A resposta inclui `answer.content`, `answer.mode`, `answer.citations`, `conversationId` e o estado do limite diário.
