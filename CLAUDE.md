# Codly API: regras do projeto

API Node.js (Express 5 + TypeScript) da plataforma Codly. Valida o login do Firebase (Firebase Auth), espelha o usuário no Supabase e é a única parte que acessa o Firestore (Firebase Admin). O app (`codly-app`) fica em outro repositório e só conversa com esta API por HTTP. Siga estas regras em toda alteração, sem exceção.

## Arquitetura

- O servidor é a única barreira de segurança confiável. Nunca confie em dados do cliente: valide o token, o plano e o corpo de cada requisição.
- O token do app é o ID token do Firebase. O `requireAuth` o valida com `firebaseAuth.verifyIdToken` e preenche `req.user`.
- Toda rota nova é protegida por padrão: tudo registrado abaixo do `requireAuth` em `routes/index.ts` exige login. Uma rota pública só pode ser criada acima dessa linha, com justificativa.
- O usuário vem de `req.user`, nunca do corpo da requisição nem de parâmetros.
- O usuário é criado na primeira chamada autenticada (`ensureUser`): linha na tabela `users` do Supabase e, no Firestore, os documentos de perfil, estatísticas e assinatura (plano gratuito).
- O `uid` do Firebase é a chave dos documentos do Firestore (`users`, `stats`, `subscriptions`). O `id` (uuid) da tabela `users` do Supabase é interno: nunca o devolva ao app nem o use em URLs.
- A tabela `users` do Supabase guarda só identidade (id, firebase_uid, name, email, email_verified, picture, created_at, last_login_at). XP, sequência, plano e progresso ficam só no Firestore.
- A tabela `users` mantém RLS ativa e sem políticas. Só esta API acessa, com a `service_role`.
- O acesso a conteúdo é calculado no servidor pelo plano do aluno (`plan`, `status`, `trialEndsAt`), em `getUserPlan` (`services/subscriptions.service.ts`). Existem só dois planos: `free` (padrão) e `pro`.
- Regras dos planos: cursos avançados são exclusivos do Pro, e o plano gratuito tem limite de cursos ativos ao mesmo tempo (`plans.limits`). O Pro não tem limite. A trava é sempre aplicada na API; o app só mostra o motivo (`lockReason`: `plan` ou `limit`).
- Dado de plano inválido ou desconhecido falha fechado: no usuário vira `free` e no curso exige `pro`. Nunca libere acesso por causa de um valor inesperado.
- Nível, sequência, meta do dia e cursos ativos que o app mostra na tela inicial e no perfil são calculados aqui, em `getSummary` (`services/summary.service.ts`). O app nunca calcula. A sequência volta a 0 se o aluno não estudou ontem nem hoje, e o dia é contado no fuso de Brasília (`levels.timeZone`).
- As configurações do usuário (privacidade, preferências e notificações) ficam no campo `settings` do documento `users`, sempre devolvidas completas (o salvo por cima dos padrões de `config/settings.ts`). Gravar usa `set` com `merge`, e a entrada passa por `updateSettingsSchema`, que recusa campo desconhecido. Quem aplica as flags de privacidade (esconder online, curso atual, sequência e ranking) é esta API, em cada rota que devolve dados de outras pessoas.
- Busca de pessoas (`usersSearch.service.ts`) devolve só dados públicos (`uid`, `name`, `avatarUrl`), nunca e-mail nem campos internos.
- Concluir lição (`completeLesson`, `services/lessons.service.ts`) é decidido só aqui: o app envia os ids do curso e da lição e, opcionalmente, os acertos (`hits` e `total`), nunca XP nem posição. A API não consegue conferir as respostas, por isso o relato é validado (`hits <= total`, no máximo 20 exercícios) e o ganho tem teto: a taxa de acerto só muda o XP por um multiplicador fixo. O XP e a ordem vêm do documento da lição em `lessons` (`{courseId}_{lessonId}`, gravado por `scripts/seed-lessons.ts`). A API só aceita a lição que é a próxima (`order === lessonsDone + 1`), exige o curso ativo e o plano do curso, e repete o pedido sem pagar XP de novo. Todas as regras de XP ficam em `config/xp.ts` e `services/xp.service.ts` (multiplicador por acerto, bônus da meta do dia, meta diária). O XP vale para o total e para a semana (`weeklyXp`, que zera na segunda-feira de Brasília). Leitura e gravação do progresso e das estatísticas ficam na mesma transação. Lição nova precisa entrar no seed e na trilha do app, com o mesmo id e na mesma ordem.
- Amigos e ranking: os pedidos ficam em `friendships` (`userId` envia, `friendId` recebe, `pending` ou `accepted`). Toda rota que devolve dados de outras pessoas aplica a privacidade delas (`privacyOf`): online, curso atual e sequência escondidos viram `null`, quem desligou o ranking fica fora dele e quem desligou os pedidos não aparece na busca nem recebe pedido. Nunca devolva e-mail nem campos internos (`toPublicUser`). O ranking aceita `period=week|total`; a primeira amizade (`respondToRequest`) dá a conquista `first-friend` aos dois lados.
- Conquistas são decididas só aqui (`config/achievements.ts` e `achievements.service.ts`) e gravadas na mesma transação que conclui a lição. Excluir a conta (`DELETE /me`) apaga tudo do usuário: Firestore, Supabase e, por último, o login.
- Remover um curso só marca `enrolled: false` em `progress`. O progresso (`lessonsDone`) nunca é apagado por isso.
- Só esta API acessa o Firestore. Use sempre o `db` de `src/config/firebase.ts`.
- Nunca leia `process.env` fora de `src/config/env.ts`. Todo o resto importa `env`.
- A chave `service_role` do Supabase e a chave do Firebase nunca aparecem em log, resposta ou código.

## Limites e segurança

- Todo limite (requisições, tamanho do corpo, tamanho do token, timeout) fica em `src/config/security.ts`. Regras de planos (níveis, limites de cursos, dias de teste, plano inicial) ficam em `src/config/plans.ts`, as de nível e meta diária (XP por nível, metas aceitas, fuso do dia) em `src/config/levels.ts` e os valores padrão das configurações do usuário em `src/config/settings.ts`. Nunca escreva esses números dentro de uma rota ou serviço.
- Os limitadores ficam em `src/middlewares/rateLimit.ts`: `globalLimiter` (por IP, em toda a API), `authFailLimiter` (falhas de login), `userLimiter` (por usuário logado) e `writeLimiter` (por usuário, em rotas que gravam).
- Toda rota que grava dados (`POST`, `PUT`, `PATCH`, `DELETE`) usa `writeLimiter` e valida a entrada com Zod.
- Nunca desligue, afrouxe ou contorne um limitador sem aviso e justificativa.
- IDs vindos da URL são validados antes de chegar ao Firestore: `idParamSchema` (`schemas/common.schema.ts`) e `courseParamSchema` (`schemas/courses.schema.ts`). Só aceitam letras, números, `_` e `-`.
- Quando uma gravação depende de uma contagem (como o limite de cursos ativos), faça a leitura e a gravação dentro da mesma transação do Firestore, para dois pedidos ao mesmo tempo não passarem do limite.
- Logs nunca contêm token, cabeçalhos, query string nem dados pessoais.

## Estrutura de pastas

- `src/server.ts`: ponto de entrada, só sobe o servidor.
- `src/app.ts`: monta o Express (segurança, CORS, limites, JSON, rotas, erros).
- `src/config/`: ambiente, limites, planos, níveis, configurações padrão e clientes externos (`env`, `security`, `plans`, `levels`, `settings`, `collections`, `firebase`, `supabase`).
- `src/errors/`: erros próprios, como o `HttpError` (código HTTP e mensagem).
- `src/middlewares/`: autenticação, limites de requisição, log e tratamento de erros.
- `src/routes/`: só HTTP. Lê a requisição, chama um serviço e devolve a resposta. Sem regra de negócio.
- `src/services/`: regras de negócio e acesso ao Firestore e ao Supabase (usuários, XP, progresso, planos, amigos).
- `src/schemas/`: schemas do Zod para validar o que chega nas rotas.
- `src/types/`: tipos globais e extensões do Express.
- `scripts/`: tarefas avulsas rodadas à mão com `npx tsx` (como `seed-courses.ts`). Ficam fora do `src` e não entram no build. Gravam no Firestore do `.env`, então confira o ambiente antes de rodar.

## Um arquivo, uma responsabilidade

- Um router por arquivo (`courses.ts`, `progress.ts`, `friends.ts`), registrado em `routes/index.ts`.
- Um serviço por arquivo e por assunto (`progress.service.ts`, `xp.service.ts`). Se um arquivo passar de cerca de 100 linhas, divida.
- Rotas finas: nada de consulta ao Firestore ou ao Supabase nem cálculo dentro da rota. Isso vai para `services/`.
- Priorize funções reutilizáveis. Antes de escrever lógica nova, procure em `services/` e `middlewares/` se já existe algo parecido (por exemplo, o cálculo de acesso por plano é único e usado por todas as rotas).
- Nomes de coleções do Firestore ficam em um só lugar (`src/config/collections.ts`), nunca como texto solto nas rotas.

## Rotas e respostas

- Valide sempre o corpo, os parâmetros e a query com Zod usando `.parse()`. O `errorHandler` converte o `ZodError` em `400`, então a rota não precisa tratar.
- Para devolver um erro, lance um `HttpError` (`throw new HttpError(403, "Seu plano não dá acesso a este conteúdo.")`). Não monte a resposta de erro na mão.
- Todas as respostas de erro seguem o formato `{ "message": "texto amigável" }`.
- Códigos: `400` dado inválido, `401` sem token ou token inválido, `403` plano sem acesso, `404` não encontrado, `413` corpo grande demais, `429` limite de requisições, `500` erro interno.
- Handlers `async` sem `try/catch` desnecessário: o Express 5 envia o erro ao `errorHandler`. Use `try/catch` só quando precisar tratar o erro na própria rota.
- Mensagens ao usuário em português do Brasil. Nomes de código (arquivos, variáveis, funções) em inglês.
- Nunca devolva dados de outro usuário. Toda leitura e gravação de dados pessoais filtra pelo `req.user.id`.
- Respostas montam o objeto campo a campo (como o `toProfile`), sem devolver o documento inteiro do Firestore, para não vazar campos internos como `supabaseUserId`.

## Código

- TypeScript estrito. Sem `any`, sem `@ts-ignore`.
- CommonJS: imports sem extensão (`"./app"`, não `"./app.js"`). Não adicione `"type": "module"`.
- Hooks do Git (`.githooks/`): o `pre-commit` roda `npm run check` (tipos) e o `pre-push` roda `npm run verify` (tipos, testes e build), bloqueando em qualquer branch. Ative uma vez por clone com `git config core.hooksPath .githooks`. Não há script `prepare` de propósito, porque ele rodaria também no `npm install` do deploy. Nunca use `--no-verify`. Antes de dar uma tarefa como pronta, rode `npm run verify`.
- Respostas da API levam `Cache-Control: private, no-store` (`src/app.ts`).
- Conteúdo das lições (texto e exercícios) fica no Firestore (`lessonContents`) e só sai pela API (`getLessonContent`), com as mesmas checagens de plano, curso ativo e lição liberada. O conteúdo de curso Pro nunca vai dentro do app. A origem são os JSON do app, gravados por `scripts/seed-lesson-contents.ts`. O histórico de estudo (`history`) é gravado na transação de `completeLesson`. A foto de perfil usa um envio direto ao Supabase Storage (`avatars`) com endereço gerado pela API, e a API só aceita caminhos da pasta do próprio aluno.
- Certificados: o código é aleatório, um por aluno e curso, e a rota pública `GET /certificates/:code` nunca devolve id nem e-mail do aluno.
- Notificações push (`services/push.service.ts`): disparadas só aqui, nunca pelo app, respeitam `settings.notifications` do aluno e nunca derrubam a ação principal. Os aparelhos ficam em `pushTokens`. Erros 500 vão para o Sentry (`config/sentry.ts`) quando `SENTRY_DSN` existe. O Firestore nega todo acesso direto (`firestore.rules`): só a API acessa.
- Testes: `npm test` roda os testes de `tests/` (`*.test.ts`, `node:test` com `tsx`). Regra de negócio nova (XP, sequência, conquistas, validações) nasce com teste. Todo recurso que lê ou grava dado de um aluno precisa de teste em `tests/isolation/` provando que o aluno A não acessa dado do aluno B (use `tests/helpers/fakeFirestore.ts`, que troca o Firestore por um falso em memória). Funções que fazem conta ficam puras e em arquivos que não importam o Firebase, para testar sem banco (por isso `grantAchievement` fica em `achievementGrants.service.ts`). Rode `npx tsc --noEmit` e `npm test` antes de commitar.
- Comentários: não deixe comentários soltos no código. Cada arquivo começa com um comentário de até 3 linhas, em linguagem simples, dizendo o que ele é. Vale para todo arquivo novo ou alterado.
- Prefira exportação nomeada (`export function`, `export const`). Sem `export default`, com uma única exceção: `src/app.ts` exporta o `app` como padrão, porque a Vercel exige.
- Mantenha o `engines.node` em `22.x` e o `overrides` de `jwks-rsa` no `package.json`: sem o override a validação do token quebra em produção (`ERR_REQUIRE_ESM`).
- Indentação de 4 espaços, igual ao `codly-app`.
- Logs de erro com `console.error` contendo método e rota, sem dados sensíveis (token, e-mail completo, chaves).
- Não instale bibliotecas novas sem avisar e justificar.
- Atualize o `README.md` ao criar uma rota nova (tabela de rotas), uma coleção nova ou uma variável de ambiente nova.