# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Gateway do GesImo (porta 4000): único ponto de entrada do front, sem banco; valida o JWT e repassa a chamada ao microsserviço dono do assunto. Visão geral, modelo de autenticação e Docker: [`../CLAUDE.md`](../CLAUDE.md). O [`README.md`](README.md) é introdutório (lista só 3 variáveis de ambiente; a lista real está abaixo).

## Comandos (só o que difere do padrão da raiz)

- `start:prod` roda `dist/main`. Não há Prisma. Swagger em `/api/docs`.
- Variáveis (nomes): `JWT_SECRET`, `FRONTEND_ORIGIN` (CORS com `credentials: true`; padrão `http://localhost:5173`), `PORT`, mais uma URL por destino (tabela abaixo).
- O gateway escuta em todas as interfaces; os microsserviços escutam só em `127.0.0.1`.

## Mapa de módulos

| Rota pública | Variável de ambiente | Destino (porta padrão) | Observação |
|---|---|---|---|
| `auth`, `usuarios`, `roles` | `AUTH_MICROSERVICE_URL` | auth-api (3000) | `auth` não passa pelo `JwtMiddleware` |
| `locadores` | `LOCADORES_MICROSERVICE_URL` | api-locador (3001) | |
| `locatarios`, `contas-bancarias` | `LOCATARIOS_MICROSERVICE_URL` | api-microservico-locatario (3002) | contas bancárias moram no serviço de locatários |
| `imoveis`, `irrf`, `indices`, `recibos` | `IMOVEIS_MICROSERVICE_URL` | microsservico-imoveis (3003) | `recibos/locador/...` e `recibos/locatario/...` |
| `agendamentos` | `AGENDAMENTOS_MICROSERVICE_URL` | api-agendamento-visitas (3004) | vira `/api/appointments` no destino; o fallback de porta no código é 3003 (errado) |
| `repasses` | `REPASSES_MICROSERVICE_URL` | api-repasses (3005) | |

## Convenções que exigem ler vários arquivos

- **Autenticação por lista, não por padrão:** `JwtMiddleware` só protege as rotas listadas em `forRoutes(...)` de `app.module.ts`. Módulo novo precisa entrar nessa lista, senão fica PÚBLICO. Exceções públicas dentro delas: `POST /usuarios` (cadastro) e `GET /{locadores,locatarios,imoveis}/health`. `agendamentos` e `repasses` não têm `health` público.
- O middleware valida o JWT localmente e chama `GET /usuarios/:id` no auth-api a cada requisição (exige `status === 1`); anexa `req.user` com o payload e o `rawToken`. Falha em qualquer etapa devolve 401.
- **Proxy fino:** cada `*.service.ts` repassa com `HttpService` e envia `Authorization: Bearer <rawToken>` mais `x-user-id`, `x-user-role` e `x-user-email`. Só `api-agendamento-visitas` confia nesses headers (não valida JWT); os demais revalidam o token. `handleError` converte o erro do destino em `HttpException` com o mesmo status e corpo.
- **Query params não passam sozinhos.** Cada controller declara o que aceita: `GET /imoveis`, `/locadores` e `/contas-bancarias` repassam só `status` (por isso `page`/`limit` do front são ignorados nesses três), enquanto `locatarios` e `repasses` repassam todo o `@Query()`. Filtro novo em um microsserviço exige ligar aqui também.
- **Ordem das rotas:** rotas literais (`health`, `contratos`, `despesas`, `locador/:id`, `informe-rendimentos`, `memoria-calculo`) vêm ANTES de `@Get(':id')`, senão o Nest as trata como ID.
- **ADMIN checado duas vezes:** as rotas `hard`, o `reativar` de imóveis e a escrita do IRRF recusam não-ADMIN aqui (403 ou 401, conforme o controller) antes da chamada de rede; o microsserviço checa de novo. O `DELETE :id` (exclusão lógica) de locador e de locatário também exige ADMIN só no gateway, embora os serviços aceitem USER.
- **Arquivos:** upload (contrato em PDF, comprovante de despesa e de repasse) vira `FormData` com `import FormData from 'form-data'` (o `import * as` quebra). Downloads (PDF e Excel) usam `responseType: 'arraybuffer'` e repassam `Content-Disposition`; o nome acentuado só chega ao front porque o CORS expõe esse header.
- **Retry e timeout:** uma única instância de `HttpService` (módulo global), timeout de 10 s e `axios-retry` (3 tentativas, só GET/idempotentes com erro de rede ou 5xx), configurado em `main.ts`. Vale também para a chamada ao auth-api. Um destino com erro 500 atrasa a resposta do gateway em vários segundos.
- **Sessão:** `auth/login` e `auth/refresh` guardam o refresh token em cookie httpOnly (`sameSite: strict`, `path=/auth`, `secure` só em produção). Com o header `x-gesimo-client: desktop` o token também vai no corpo, porque o Electron (`file://`) não usa o cookie. A duração de 15 dias está duplicada aqui (`maxAge`) e no auth-api.
- **Diagnóstico:** `RequestIdMiddleware` usa o `X-Request-Id` do front (ou gera um) e loga toda resposta com status ≥ 400 como `[id] METODO /rota -> status`. Erro de destino aparece como "ERRO DE COMUNICAÇÃO NO GATEWAY" com a URL tentada.
- **Rotas que o front já chamou e não existem aqui:** `/dashboard/resumo`, `/appointments`. Confira o controller antes de consumir uma rota no front.
