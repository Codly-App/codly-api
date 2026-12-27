<div align="center">

# Codly API

**Servidor da plataforma Codly: valida o login, aplica as regras de acesso e guarda os dados.**

</div>

---

## Sobre

A **Codly API** é o servidor Node.js da plataforma de aprendizado gamificado de programação Codly. Ela é a única parte que acessa o banco de dados (Firebase Firestore), e o aplicativo (`codly-app`) conversa com ela por HTTP.

A API é responsável por:

- Conferir quem é o usuário a partir do token de login do Firebase.
- Criar e manter o usuário no Supabase e o perfil no Firestore na primeira vez que ele acessa.
- Ler e gravar cursos, lições, progresso, XP, amigos e planos no Firestore.
- Aplicar as regras de acesso por plano (gratuito e Pro) e o limite de cursos ao mesmo tempo.
- Registrar erros em log e devolver mensagens amigáveis.

> O app nunca é a única barreira de segurança: a API também bloqueia o conteúdo protegido.

## Como funciona

```
App ──(login Google / e-mail)──> Firebase Auth ──> token
App ──(Bearer token)──> Codly API ──(valida o token)──> Firebase Auth
                             │
                             ├──(Firebase Admin)──> Firestore
                             └──(service_role)────> Supabase (tabela users)
```

1. O usuário entra no app pelo Firebase Auth (Google ou e-mail e senha), e o Firebase devolve um token de acesso.
2. O app envia o token em cada chamada protegida, no cabeçalho `Authorization: Bearer <token>`.
3. O middleware `requireAuth` valida o token com o Firebase Admin (`verifyIdToken`) e guarda o usuário em `req.user`.
4. Na primeira chamada autenticada (`GET /me`, `GET /me/summary` ou `/me/settings`), a API cria o usuário na tabela `users` do Supabase e, no Firestore, o perfil, as estatísticas (XP e sequência) e a assinatura (plano gratuito). Nas chamadas seguintes ela só devolve o perfil, e atualiza o último login no máximo uma vez por hora.
5. As rotas leem ou gravam os dados do usuário no Firestore pelo Firebase Admin.
6. Se o token faltar ou for inválido, a API responde `401`.

**Decisão de segurança:** o login não é usado nas regras do Firebase. A API faz a ligação entre os serviços e concentra as regras de teste grátis, plano, XP e progresso. Por isso as regras de segurança do Firestore devem **negar todo acesso de cliente**: o Admin SDK, usado só aqui, ignora essas regras. A tabela `users` do Supabase também não aceita acesso do app, só da API.

## Tecnologias e bibliotecas

### Núcleo

- `express`: framework web para criar as rotas da API.
- `typescript`: linguagem do projeto, com tipagem estática.
- `tsx`: executa TypeScript direto no Node.js durante o desenvolvimento.
- `zod`: valida as variáveis de ambiente e os dados recebidos nas rotas.
- `dotenv`: carrega as variáveis do arquivo `.env`.
- `express-rate-limit`: limita requisições por IP e por usuário.

### Segurança

- `helmet`: define cabeçalhos HTTP de segurança.
- `cors`: libera o acesso apenas às origens do app (web e Capacitor).

### Serviços externos

- `firebase-admin`: SDK de servidor com acesso total ao Firestore e verificação dos tokens do Firebase Auth.
- `@supabase/supabase-js`: acessa a tabela `users` e o Storage de imagens do Supabase com a chave `service_role`.

### Observabilidade

- `@opentelemetry/api`: interface padrão do OpenTelemetry (rastreamento e métricas). Está como dependência direta, mas **nenhum código da API a usa**: ela já chega como dependência opcional do `firebase-admin` e do Firestore. Sozinha, não coleta nada. Para ter rastreamento seria preciso instalar também um SDK e um exportador.

### Tipos (desenvolvimento)

- `@types/node`: tipos do Node.js.
- `@types/express`: tipos do Express.
- `@types/cors`: tipos do CORS.

## Estrutura do projeto

```
codly-api/
├─ .env.example
├─ CLAUDE.md
├─ package.json
├─ tsconfig.json
├─ scripts/
│  ├─ seed-courses.ts
│  └─ seed-lessons.ts
└─ src/
   ├─ server.ts
   ├─ app.ts
   ├─ config/
   │  ├─ env.ts
   │  ├─ security.ts
   │  ├─ plans.ts
   │  ├─ levels.ts
   │  ├─ settings.ts
   │  ├─ achievements.ts
   │  ├─ collections.ts
   │  ├─ firebase.ts
   │  └─ supabase.ts
   ├─ errors/
   │  └─ HttpError.ts
   ├─ middlewares/
   │  ├─ auth.ts
   │  ├─ rateLimit.ts
   │  ├─ requestLogger.ts
   │  └─ error.ts
   ├─ routes/
   │  ├─ index.ts
   │  ├─ health.ts
   │  ├─ me.ts
   │  ├─ courses.ts
   │  ├─ lessons.ts
   │  ├─ friends.ts
   │  └─ users.ts
   ├─ services/
   │  ├─ users.service.ts
   │  ├─ usersSearch.service.ts
   │  ├─ supabaseUsers.service.ts
   │  ├─ subscriptions.service.ts
   │  ├─ courses.service.ts
   │  ├─ summary.service.ts
   │  ├─ lessons.service.ts
   │  ├─ day.service.ts
   │  ├─ achievements.service.ts
   │  ├─ friendships.service.ts
   │  ├─ friends.service.ts
   │  ├─ ranking.service.ts
   │  ├─ publicUser.service.ts
   │  ├─ account.service.ts
   │  └─ settings.service.ts
   ├─ schemas/
   │  ├─ common.schema.ts
   │  ├─ me.schema.ts
   │  ├─ courses.schema.ts
   │  ├─ users.schema.ts
   │  ├─ lessons.schema.ts
   │  ├─ friends.schema.ts
   │  └─ settings.schema.ts
   └─ types/
      └─ express.d.ts
```

| Caminho | Função |
| --- | --- |
| `src/server.ts` | Ponto de entrada: sobe o servidor na porta configurada, define os timeouts e encerra de forma limpa. |
| `src/app.ts` | Monta o Express: segurança, CORS, limites de requisição, leitura de JSON, rotas e tratamento de erro. |
| `src/config/env.ts` | Lê e valida as variáveis de ambiente. A API não inicia se alguma estiver faltando. |
| `src/config/security.ts` | Limites de segurança em um só lugar: tamanho do corpo, tamanho do token, timeout e limites de requisições. |
| `src/config/plans.ts` | Regras de planos: os dois planos (`free` e `pro`) e seus níveis, o limite de cursos ativos de cada um, o plano inicial e a duração do período de teste. |
| `src/config/levels.ts` | Regras de nível e de meta diária: quantos XP vale cada nível (500), as metas aceitas (20, 50 e 100 XP), a meta padrão (50) e o fuso usado para contar o dia (Brasília). |
| `src/config/achievements.ts` | As 8 conquistas (primeira lição, lição perfeita, 7 e 30 dias seguidos, 1000 XP, nível 5, curso concluído e primeiro amigo), com título e descrição. |
| `.githooks/` e `.gitattributes` | Hooks do Git versionados: `pre-commit` (tipos) e `pre-push` (tipos, testes e build), que bloqueiam em qualquer branch. Ative uma vez por clone com `git config core.hooksPath .githooks`. O `.gitattributes` força final de linha LF nos hooks. Os scripts são `npm run check` e `npm run verify`. |
| `tests/` | Testes automáticos (`npm test`, com `node:test` e `tsx`): regras de XP (acertos e meta do dia), datas (semana e sequência), conquistas e validações do que o app envia. Em `tests/isolation/` ficam os testes de isolamento (lições, amizades e ranking): provam que um aluno não lê nem altera dados de outro, que ninguém aceita pedido alheio e que a privacidade é respeitada. Eles usam um Firestore falso em memória (`tests/helpers/fakeFirestore.ts`, ligado com `mock.module`, por isso o `npm test` roda com `--experimental-test-module-mocks`). Não acessam Firebase nem Supabase, então rodam sem variáveis de ambiente e sem emulador. O que o falso não cobre: regras de segurança do Firestore e concorrência real de transações. A Action `.github/workflows/testes.yml` roda `tsc` e os testes em todo Pull Request para a `main`. |
| `src/services/achievementGrants.service.ts` | Dá uma conquista direto ao aluno (usado na primeira amizade). Fica separado de `achievements.service.ts` para as regras de conquista poderem ser testadas sem o banco. |
| `src/config/xp.ts` | Regras de XP em um só lugar: multiplicador por taxa de acerto (100% = 1,5x, a partir de 60% = 1x, abaixo = 0,5x), bônus de 10 XP ao bater a meta do dia e o limite de 20 exercícios aceito no relato de acertos. |
| `src/services/xp.service.ts` | `calculateXp` (XP base, bônus ou corte pelos acertos e bônus da meta do dia) e `dailyGoalOf` (a meta diária escolhida pelo aluno, ou a padrão). |
| `src/config/settings.ts` | Valores padrão das configurações do usuário (privacidade, preferências e notificações), usados enquanto ele não mudou nada. |
| `src/config/collections.ts` | Nomes das coleções do Firestore (`users`, `courses`, `progress`...) em um só lugar, para não repetir texto solto nas rotas. |
| `src/config/firebase.ts` | Inicia o Firebase Admin e exporta o Firestore (`db`) e o Auth (`firebaseAuth`). |
| `src/config/supabase.ts` | Cria o cliente do Supabase com a chave `service_role`, usado na tabela `users` e no Storage. |
| `src/errors/HttpError.ts` | Erro com código HTTP (`401`, `403`...), usado para responder com a mensagem certa. |
| `src/middlewares/auth.ts` | `requireAuth`: valida o token do Firebase e preenche `req.user`. |
| `src/middlewares/rateLimit.ts` | Limites de requisições: global por IP, falhas de login, por usuário e nas rotas que gravam dados. |
| `src/middlewares/requestLogger.ts` | Registra método, rota, status e tempo de cada requisição, sem query string nem cabeçalhos. |
| `src/middlewares/error.ts` | Resposta para rota inexistente (`404`) e tratamento central de erros (`400`, `401`, `403`, `413` e `500`), com log. |
| `src/routes/` | Só HTTP: lê a requisição, chama um serviço e devolve a resposta. Cada arquivo agrupa as rotas de um assunto, e o `index.ts` junta todas. Sem regra de negócio. |
| `src/services/push.service.ts` | Envia notificações (`notifyUser`) pelo Firebase Cloud Messaging, só se a opção do aluno estiver ligada (`friendActivity` ou `achievements`). Nunca derruba a ação principal e remove os aparelhos que o Google diz não existirem mais. Disparada em pedido de amizade, pedido aceito e conquista nova. |
| `src/services/pushTokens.service.ts` | Guarda, lista e remove os aparelhos do aluno. |
| `src/config/sentry.ts` | Liga o monitoramento de erros se existir `SENTRY_DSN`. Os erros 500 são enviados; sem dados pessoais. |
| `src/services/lessonContent.service.ts` | Entrega o conteúdo de uma lição (`getLessonContent`) só a quem pode fazê-la: plano do curso, curso ativo do próprio aluno e lição já liberada. |
| `src/services/history.service.ts` | Lista o histórico de estudo do aluno (`listHistory`). Ordena na memória, para não exigir índice composto no Firestore. |
| `src/services/avatar.service.ts` | Foto de perfil: gera o envio (`createAvatarUpload`), grava a foto no perfil (`saveAvatar`) e apaga as fotos ao excluir a conta. As contas de caminho ficam em `avatarPath.service.ts`. **Exige o bucket `avatars` no Supabase Storage, público, com limite de 2 MB e só PNG, JPEG e WebP** (o limite e os formatos são do bucket; a API só gera o endereço de envio). |
| `src/services/lessons.service.ts` | Conclui uma lição (`completeLesson`). Lê a lição em `lessons`, confere o plano do curso e, **dentro de uma transação**, confere que o curso está ativo e que a lição é a próxima do aluno. Calcula o XP com `calculateXp` (base da lição, acertos e meta do dia), atualiza a sequência (continua se estudou ontem, volta a 1 se pulou um dia), o XP do dia, o XP da semana (`weeklyXp`/`weeklyXpWeek`) e o total, avança `lessonsDone` e confere as conquistas novas (devolvidas em `newAchievements`). Devolve também o nível e se o aluno subiu de nível. Lição que o aluno já fez não paga XP de novo. |
| `src/services/day.service.ts` | Conta de dias no fuso de Brasília (`todayKey`, `yesterdayKey`, `toDayKey`), início da semana (`weekKey`), XP da semana (`currentWeeklyXp`) e sequência (`currentStreak` para mostrar, `nextStreak` ao estudar). Usada pelo resumo, pelo ranking e pelas lições. |
| `src/services/users.service.ts` | Cria e mantém o usuário: perfil, estatísticas e assinatura no Firestore, e o vínculo com o Supabase. |
| `src/services/usersSearch.service.ts` | Busca usuários por início do nome ou pelo código (uid) exato, sem o próprio usuário, e devolve só dados públicos (`uid`, `name`, `avatarUrl`) mais a `relation` com quem buscou. Quem desligou os pedidos de amizade só aparece para quem já tem vínculo com ele. No máximo 20 resultados. |
| `src/services/friendships.service.ts` | Pedidos e amizades (coleção `friendships`): enviar pedido (recusa a si mesmo, quem não aceita pedidos e pedidos repetidos; se a outra pessoa já tinha pedido, aceita), aceitar, recusar, cancelar e desfazer. |
| `src/services/friends.service.ts` | Lista os amigos e os pedidos. De cada amigo mostra XP, nível e XP da semana, e só o que ele deixou ver: online (usou o app nos últimos 5 minutos), sequência e curso atual. O que foi escondido vai como `null`. |
| `src/services/ranking.service.ts` | Ranking por XP, entre amigos ou geral (os 20 primeiros entre os 100 de maior XP total), da semana ou de sempre. Na semana, o XP zera toda segunda-feira (fuso de Brasília). Deixa de fora quem desligou "aparecer no ranking" (menos o próprio aluno, que sempre se vê) e devolve a posição de quem pediu. |
| `src/services/publicUser.service.ts` | Monta o usuário público (`uid`, `name`, `avatarUrl`), sem e-mail nem campos internos. |
| `src/services/achievements.service.ts` | Decide quais conquistas o aluno acabou de ganhar (`newAchievements`) e lista todas marcando as que ele tem. |
| `src/services/account.service.ts` | Exclui a conta: apaga progresso, amizades, perfil, estatísticas e assinatura no Firestore, a linha do Supabase e, por último, o login no Firebase Auth. Pode ser repetido se algum passo falhar. |
| `src/services/supabaseUsers.service.ts` | Cria ou atualiza o usuário na tabela `users` do Supabase e devolve o seu `id`. |
| `src/services/subscriptions.service.ts` | Descobre o plano que vale agora para o usuário (`getUserPlan`). Plano desconhecido, teste vencido ou assinatura inativa voltam para o gratuito. |
| `src/services/courses.service.ts` | Lista os cursos com o progresso do usuário e o motivo da trava, e adiciona ou remove um curso conferindo o plano e o limite dentro de uma transação. |
| `src/services/summary.service.ts` | Monta o resumo do aluno para a tela inicial e o perfil: plano, XP, nível, sequência, meta do dia (a escolhida nas preferências, ou 50 XP) cursos ativos (o curso mexido por último vem primeiro) e a lista de conquistas. Também marca o aluno como ativo (`lastActiveAt`, no máximo a cada 2 minutos), que é o que mostra "online" para os amigos. A sequência volta a 0 se o aluno não estudou ontem nem hoje, e o XP do dia só vale se for de hoje. |
| `src/services/settings.service.ts` | Lê e grava as configurações do usuário no campo `settings` do documento dele. Devolve sempre o conjunto completo (o que ele salvou por cima dos padrões) e, ao gravar, junta campo a campo sem apagar o resto. |
| `src/schemas/` | Schemas do Zod que validam o corpo, os parâmetros e a query das requisições (`me.schema.ts` para o nome, `courses.schema.ts` para o id do curso, `users.schema.ts` para a busca, `lessons.schema.ts` para os ids do curso e da lição e `settings.schema.ts` para as configurações: só campos conhecidos, e a meta diária só com os valores permitidos). |
| `src/services/certificates.service.ts` | Certificados (coleção `certificates`): `GET /me/certificates`, `POST /me/certificates/:courseId` (só com o curso concluído) e a rota pública `GET /certificates/:code`, que mostra apenas nome, curso, carga horária (`config/workload.ts`) e data. |
| `src/services/duos.service.ts`, `mistakes.service.ts`, `projects.service.ts` | Sequência em dupla e missões (`GET /me/duos`), revisão de erros (`/me/mistakes`) e projetos guiados (`/me/projects`), nas coleções `duos`, `mistakes` e `projects`. |
| `src/services/reviews.service.ts`, `daily.service.ts` | Revisão espaçada (`GET /me/reviews`, `POST /me/reviews/:courseId/:lessonId`) e desafio diário com ranking do dia (`GET` e `POST /me/daily`), nas coleções `reviews` e `daily`. |
| `scripts/seed-courses.ts` | Grava o catálogo inicial de cursos no Firestore. Pode rodar mais de uma vez sem duplicar. |
| `scripts/seed-lesson-contents.ts` | Grava na coleção `lessonContents` o texto e os exercícios de cada lição, lidos dos JSON do app (`../codly-app/src/components/lessons/data`, ou a pasta de `APP_LESSONS_DIR`). Rode de novo ao corrigir qualquer texto de lição: o app não precisa ser publicado. |
| `scripts/seed-lessons.ts` | Grava a lista de lições dos 4 cursos (`sql-basico`, `js-basico`, `sql-avancado` e `js-avancado`: ordem, tipo e XP, 10 por lição e 25 por desafio) na coleção `lessons`. **Sem rodar esse script, concluir uma lição responde `404`.** Pode rodar mais de uma vez. Os ids precisam ser os mesmos da trilha do app. |
| `src/types/` | Tipos globais, como o `req.user` adicionado ao Express. |

## Rotas

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/health` | Pública | Confirma que a API está no ar. |
| `GET` | `/me` | Com token | Devolve o perfil do usuário logado (`id`, `name`, `email`, `photoURL`, `tema`, `metaDiaria`). Na primeira chamada, cria o usuário no Supabase e o perfil, as estatísticas e a assinatura no Firestore. |
| `GET` | `/me/summary` | Com token | Resumo do aluno: `plan`, `stats` (`xp`, `weeklyXp`, `streak`, `level`, `levelXp`, `nextLevelXp`), `dailyGoal` (`earnedXp`, `targetXp`), `achievements` (as 8 conquistas com `unlocked`) e `courses` ativos com `lessonsDone` e `lessonsTotal`. Cria o usuário no primeiro acesso. |
| `GET` | `/me/settings` | Com token | Devolve as configurações: `privacy`, `preferences` (`dailyGoalXp`, `soundEffects`, `reduceMotion`), `onboarding` (`completed`, `goal`, `experience`) e `notifications`. O que o usuário nunca mudou vem com o valor padrão. |
| `PATCH` | `/me/settings` | Com token | Altera só os campos enviados (por grupo). Recusa campo desconhecido e meta diária fora de 20, 50 e 100 (`400`). Devolve o conjunto completo. |
| `GET` | `/users/search?q=` | Com token | Busca pessoas pelo começo do nome ou pelo código (`uid`) exato. `q` precisa ter de 2 a 80 letras (`400` se for menor). Devolve até 20 resultados com `uid`, `name`, `avatarUrl` e `relation` (`none`, `friend`, `sent` ou `received`), sem o próprio usuário e sem quem desligou os pedidos de amizade. |
| `GET` | `/friends` | Com token | `friends` (com `xp`, `level`, `weeklyXp` e, se a pessoa deixou, `online`, `streak` e `currentCourse`), `received` e `sent`. |
| `POST` | `/friends/requests` | Com token | Corpo `{ "uid": "..." }`. Envia o pedido. `400` para si mesmo, `403` se a pessoa não aceita pedidos, `404` se não existe e `409` se já são amigos ou o pedido já foi enviado. Se ela já tinha pedido para você, aceita. |
| `POST` | `/friends/requests/:uid/accept` e `/decline` | Com token | Aceita ou recusa um pedido recebido (`404` se não há pedido). |
| `DELETE` | `/friends/:uid` | Com token | Desfaz a amizade ou cancela um pedido enviado. |
| `GET` | `/ranking?scope=friends\|all&period=week\|total` | Com token | Ranking por XP (`period` padrão: `total`): `entries` (posição, nome, nível, `xp` do período, `totalXp` e `isMe`) e `me`. Respeita a opção de aparecer no ranking. |
| `DELETE` | `/me` | Com token | Exclui a conta e todos os dados (Firestore, Supabase e login). Sem volta. |
| `PATCH` | `/me` | Com token | Altera o nome (2 a 50 letras). Grava no Supabase, no Firestore (`nome` e `name`) e no Firebase Auth e, se um passo falhar, desfaz os anteriores. |
| `GET` | `/courses` | Com token | Lista os cursos publicados com `lessonsDone`, `enrolled` e `lockReason` (`plan`, `limit` ou `null`). |
| `PUT` | `/me/courses/:courseId` | Com token | Adiciona o curso. `403` se o curso é exclusivo do Pro ou se o limite de cursos do plano foi atingido, `404` se não existe. Repetir o pedido não dá erro. |
| `DELETE` | `/me/courses/:courseId` | Com token | Remove o curso da lista do usuário e mantém o progresso salvo. Sempre permitido. |
| `GET` | `/me/courses/:courseId/lessons/:lessonId` | Com token | Conteúdo da lição (`id`, `intro` e `exercises`, no mesmo formato dos JSON do app). Só entrega para o curso ativo do próprio aluno, no plano certo e para lições já liberadas na trilha (`403` nos outros casos, `404` se a lição ou o conteúdo não existem). O conteúdo dos cursos Pro só existe aqui, nunca dentro do app. |
| `GET` | `/me/history?limit=30` | Com token | Histórico de estudo do próprio aluno, da lição mais recente para a mais antiga: `courseId`, `lessonId`, `xp`, `hits`, `total` e `completedAt`. `limit` vai de 1 a 100. |
| `POST` | `/me/push-token` | Com token | Corpo `{ token, platform }` (`android` ou `ios`). Cadastra o aparelho para receber notificações. Responde `204`. |
| `DELETE` | `/me/push-token` | Com token | Corpo `{ token }`. Remove o aparelho (só o dono consegue). Responde `204`. |
| `POST` | `/me/avatar/upload-url` | Com token | Corpo `{ contentType }` (`image/png`, `image/jpeg` ou `image/webp`). Devolve `{ path, token }` para o app enviar a foto direto ao Supabase Storage (bucket `avatars`, pasta com o id do aluno). |
| `PUT` | `/me/avatar` | Com token | Corpo `{ path }`. Confere que o caminho é da pasta do próprio aluno e que o arquivo foi enviado, e grava o endereço público como `avatar` no perfil. Devolve `{ photoURL }`. |
| `POST` | `/me/courses/:courseId/lessons/:lessonId/complete` | Com token | Conclui a lição. Corpo opcional `{ hits, total }` (acertos e exercícios; app antigo pode omitir e recebe o XP base). Devolve `xpEarned`, `breakdown` (`base`, `accuracy`, `dailyGoal`), `alreadyDone`, `lessonsDone`, `level`, `leveledUp`, `dailyGoalReached` e `newAchievements`. `404` se a lição não existe (ou o seed não foi rodado), `403` se o curso é do Pro, se o curso não está ativo ou se o aluno pulou uma lição. Lição já concluída devolve `alreadyDone: true` com `xpEarned: 0`. |

Ainda **não existem**: o pagamento do plano Pro (assinatura e liberação do Pro depois de pagar), o conteúdo das lições dos cursos Pro na API (hoje o conteúdo fica no app) e as notificações push (conquistas e atividade dos amigos). As flags de privacidade são aplicadas em amigos, ranking e busca. O "online" depende de o aluno abrir a tela inicial (que registra a atividade). O XP, a sequência, o XP do dia e as conquistas são gravados ao concluir uma lição.

## Convenções

- **Rotas finas:** a rota só trata HTTP. Consultas ao Firestore e cálculos ficam em `services/`.
- **Validação:** todo dado que chega do cliente passa por um schema do Zod antes de ser usado.
- **Usuário:** vem sempre de `req.user`, preenchido pelo `requireAuth`. Nunca do corpo da requisição.
- **Identificadores:** o `uid` do Firebase é a chave dos documentos do Firestore. O `id` do Supabase (uuid) é interno e nunca é devolvido ao app.
- **Respostas de erro:** seguem o formato `{ "message": "texto amigável" }`, com os códigos `400`, `401`, `403`, `404`, `413`, `429` e `500`.
- **Um arquivo por responsabilidade:** um router por arquivo e um serviço por assunto.
- **Rotas que gravam dados:** usam o `writeLimiter` e validam a entrada com Zod.
- **Regras completas:** estão no `CLAUDE.md`.

## Segurança

| Proteção | Detalhe |
| --- | --- |
| Limite global por IP | 300 requisições a cada 15 minutos. |
| Limite de falhas de login | 20 tentativas com erro a cada 15 minutos, por IP. |
| Limite por usuário | 120 requisições por minuto, em rotas protegidas. |
| Limite de gravação | 30 requisições por minuto, em rotas que gravam dados. |
| Tamanho do corpo | Máximo de 10 KB (`413` acima disso). |
| CORS | Só as origens da lista `CORS_ORIGINS`. |
| Cabeçalhos | `helmet` ativo e `x-powered-by` desligado. |
| Cache | Respostas com `Cache-Control: no-store`. |
| Token | Formato `Bearer` e tamanho máximo conferidos antes de consultar o Firebase. |
| Rotas | Protegidas por padrão: tudo abaixo do `requireAuth` em `routes/index.ts` exige login. |
| Supabase | Tabela `users` com RLS ativa e sem políticas: só a API (`service_role`) acessa. |
| Logs | Sem token, cabeçalhos ou query string. |
| Timeouts | Requisição com limite de 30 segundos. |

Os valores ficam em `src/config/security.ts`.

## Dados

### Supabase: tabela `users`

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `id` | uuid | Chave primária, gerada pelo Supabase. Uso interno, nunca vai para o app. |
| `firebase_uid` | text, único | Liga o usuário ao login do Firebase. |
| `name` | text | Nome. |
| `email` | text, único | E-mail. |
| `email_verified` | boolean | E-mail confirmado. |
| `picture` | text | Endereço da foto de perfil. |
| `created_at` | timestamptz | Criação da conta. |
| `last_login_at` | timestamptz | Último login. |

Dados de estudo (XP, sequência, plano, progresso) ficam só no Firestore, nunca nesta tabela.

### Firestore

| Coleção | Campos principais |
| --- | --- |
| `users` | userId, supabaseUserId, nome, name (cópia do nome, gravada ao editar), email, avatar, tema, metaDiaria (antigo, não é mais lido), settings (privacy, preferences, onboarding, notifications), lastActiveAt (última atividade, para o online), createdAt, lastSyncAt |
| `courses` | id (ex.: `sql-basico`), title, description, iconKey, lessonsTotal, requiredPlan (`free` ou `pro`), order, published |
| `modules` | courseId, titulo, ordem, nivel |
| `lessons` | Hoje por lição de curso: courseId, lessonId, order (posição no curso, começando em 1), kind (`lesson` ou `challenge`), xp, published. O ID do documento é `{courseId}_{lessonId}`. O conteúdo dos exercícios fica no app. |
| `exercises` | lessonId, tipo, enunciado, opções, resposta/validador |
| `progress` | Hoje por curso: userId, courseId, enrolled, lessonsDone, enrolledAt, updatedAt. O progresso por lição (lessonId, status, score, attempts, completedAt) será acrescentado com as lições. |
| `pushTokens` | Aparelhos que recebem notificações (id = SHA-256 do token): userId, token, platform e updatedAt. Apagada junto com a conta. |
| `history` | Uma entrada por lição concluída (id `{userId}_{courseId}_{lessonId}`): userId, courseId, lessonId, xp ganho, hits e total (acertos, ou nulos se o app não relatou) e completedAt. Gravada na mesma transação que conclui a lição. Apagada junto com a conta. |
| `lessonContents` | Texto e exercícios de cada lição (id `{courseId}_{lessonId}`): courseId, lessonId, intro e exercises. Gravada por `scripts/seed-lesson-contents.ts`. |
| `stats` | userId, xp, streak, lastStudyDate (`aaaa-mm-dd` ou data do Firestore), totalLessons, dailyXp e dailyXpDate (XP do dia e o dia a que ele se refere, em `aaaa-mm-dd`; gravados ao concluir uma lição), weeklyXp e weeklyXpWeek (XP da semana e a segunda-feira dela; quando a semana muda, o valor antigo é ignorado), achievements (ids das conquistas ganhas) |
| `subscriptions` | userId, plan, status, trialEndsAt, updatedAt |
| `friendships` | userId (quem enviou o pedido), friendId (quem recebeu), status (`pending` ou `accepted`), createdAt e acceptedAt. O ID do documento é `{userId}_{friendId}`. |

Os documentos de `users`, `stats` e `subscriptions` usam o `uid` do Firebase como ID. O de `progress` usa `{uid}_{courseId}`, o de `lessons` usa `{courseId}_{lessonId}` e o de `courses` usa o id do curso.

## Regras de acesso por plano

Existem só dois planos, definidos em `src/config/plans.ts`:

| | Gratuito (`free`) | Pro (`pro`) |
| --- | --- | --- |
| Cursos iniciais (SQL e JavaScript do zero) | Sim | Sim |
| Cursos avançados | Não | Sim |
| Cursos ativos ao mesmo tempo | Até 2 | Sem limite (3 ou mais) |

- Todo usuário novo começa no plano `free` (`plans.defaultPlan`).
- A API calcula o plano que vale agora em `getUserPlan`: o Pro só vale com a assinatura ativa (`status: "active"`) ou com o período de teste em dia (`trialEndsAt`). Caso contrário, vale o gratuito.
- Cada curso tem um `requiredPlan`. Se o usuário não tem esse plano, o curso vem com `lockReason: "plan"` e `PUT /me/courses/:courseId` responde `403`.
- Se o usuário já está no limite de cursos ativos do plano, os outros cursos vêm com `lockReason: "limit"` e o `PUT` responde `403`. A contagem e a gravação acontecem na mesma transação, então dois pedidos ao mesmo tempo não passam do limite.
- Quem tem um curso nunca o vê travado, mesmo se o plano mudar. As rotas de lição conferem o plano de novo.
- Valor de plano desconhecido falha fechado: no usuário vira `free`, e no curso exige `pro`.
- O período de teste de 7 dias (`trialDays`) ainda é criado para novos usuários, mas o plano inicial é o gratuito, então hoje ele não muda o acesso.

## Como rodar

```bash
npm install
cp .env.example .env
npm run dev
```

No PowerShell, troque o segundo comando por `Copy-Item .env.example .env`.

Preencha o `.env` antes de iniciar. A API sobe em `http://localhost:3333`.

Antes da primeira execução, crie a tabela `users` no Supabase (SQL Editor) com o script da seção **Dados**, com RLS ativada e sem políticas.

| Script | O que faz |
| --- | --- |
| `npm run dev` | Inicia em modo de desenvolvimento, reiniciando a cada alteração. |
| `npm run build` | Compila o TypeScript para a pasta `dist/`. |
| `npm start` | Executa a versão compilada (produção). |
| `npx tsx scripts/seed-lessons.ts` | Grava a lista de lições dos cursos no Firestore (rode uma vez, e de novo quando acrescentar lições). Grava no projeto do `.env`. |
| `npx tsx scripts/backup.ts` | Exporta os dados dos alunos (Firestore e tabela `users` do Supabase) para `backups/<data>/*.json`. Só lê. A pasta tem dados pessoais e está no `.gitignore`: guarde fora do Git, em local seguro. |
| `npx tsx scripts/seed-lesson-contents.ts` | Grava o conteúdo das lições (texto e exercícios) no Firestore. Rode depois do `seed-lessons`. Grava no projeto do `.env`. |
| `npx tsx scripts/seed-courses.ts` | Grava o catálogo de cursos no Firestore (rode uma vez, e de novo quando mudar o catálogo). Grava no projeto do `.env`. |

## Publicação (Vercel)

A API roda na Vercel, em `https://api.codly.app.br`. Três detalhes do projeto existem por causa dela:

- **`export default app` em `src/app.ts`:** a Vercel exige que o módulo exporte o app do Express (sem isso dá "Invalid export found in module"). É a única exportação padrão do projeto. Localmente o `server.ts` é quem sobe o servidor.
- **`engines.node` em `22.x`:** fixa a versão do Node usada no deploy.
- **`overrides` de `jwks-rsa` em `^3.2.2`:** evita o erro `ERR_REQUIRE_ESM` na validação do token do Firebase.

As variáveis da seção abaixo precisam estar configuradas no painel da Vercel (e `CORS_ORIGINS` deve incluir o endereço do app).

## Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `PORT` | Porta do servidor (padrão `3333`). |
| `NODE_ENV` | `development`, `production` ou `test`. |
| `TRUST_PROXY` | Quantos proxies existem na frente da API (`0` nenhum, `1` Render, Railway ou Nginx). Define de onde vem o IP usado nos limites de requisição. |
| `CORS_ORIGINS` | Origens permitidas, separadas por vírgula. Inclui o app web e as origens do Capacitor (`capacitor://localhost` no iOS e `https://localhost` no Android). Obrigatório em produção. |
| `SUPABASE_URL` | URL do projeto no Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave `service_role` do Supabase. |
| `FIREBASE_PROJECT_ID` | ID do projeto no Firebase. |
| `FIREBASE_CLIENT_EMAIL` | E-mail da conta de serviço do Firebase. |
| `FIREBASE_PRIVATE_KEY` | Chave privada da conta de serviço do Firebase. |

> **Atenção:** a `service_role` do Supabase e a chave privada do Firebase dão acesso total. Nunca comite o `.env` nem coloque esses valores no app.

## Propriedade intelectual

Este repositório é mantido pela equipe responsável pela Codly. Salvo disposição expressa em licença aplicável ou autorização específica, todos os direitos autorais e demais direitos de propriedade intelectual permanecem reservados aos respectivos titulares.

---

<div align="center">

**Codly — Aprenda. Pratique. Evolua.**

</div>

## Segurança, backup e monitoramento

- **Regras do Firestore** (`firestore.rules`): negam todo acesso direto. Só a API (credencial de administrador, que ignora as regras) lê e grava. Publique com `firebase deploy --only firestore:rules` ou colando o arquivo em Firestore > Regras. As regras antigas permitiam o app ler e criar o documento do usuário, o que o app não usa.
- **Dependências:** rode `npm audit --omit=dev` de tempos em tempos e `npm audit fix` (sem `--force`).
- **Backup gerenciado (recomendado, agenda diária com 7 dias de retenção):** `gcloud firestore backups schedules create --database="(default)" --recurrence=daily --retention=7d --project=codly-app-cd5ae`. No Supabase, ative os backups diários do projeto (plano Pro) ou rode `pg_dump`. O `scripts/backup.ts` é a cópia manual em JSON, útil antes de mudanças grandes.
- **Monitoramento:** crie um projeto Node no Sentry e coloque o DSN em `SENTRY_DSN` (Vercel). Sem a variável, nada é enviado.
- **Notificações push:** as mensagens saem pelo Firebase Cloud Messaging com a mesma credencial de administrador. Para iOS, envie a chave APNs em Firebase > Configurações do projeto > Cloud Messaging.
