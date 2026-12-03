# Reserva de salas de estudo

Duas pessoas escolhem a mesma sala e a mesma hora. O PostgreSQL confirma uma reserva e a API informa o conflito à outra pessoa. Saída observada de `npm run demo:race`:

```text
Disputa: 201 / 409
Cancelamento: 204
```

## Executar a partir do clone

Na raiz do repositório, use Node.js 22.21.0, npm e Docker com Compose v2. O Compose inicia PostgreSQL 17 e cria os bancos `reserva` e `reserva_test` no primeiro uso do volume. As credenciais de exemplo são locais. Se já tiver PostgreSQL 17, crie esses dois bancos e ajuste as URLs.

```sh
npm ci
node -e "require('fs').copyFileSync('.env.example','.env',require('fs').constants.COPYFILE_EXCL)"
docker compose up -d --wait
npm run migrate
npm run seed
npm run demo:race
npm run build
npm start
```

A API escuta em localhost:3000. Para recarregar ao editar, use `npm run dev`. A demo abre seu próprio servidor em porta efêmera, escolhe a primeira vaga livre de amanhã na sala 1 e cancela a reserva ao terminar.

## Contrato HTTP

| Método e caminho | Resultado |
|---|---|
| GET /health | 200 com banco acessível; 503 quando indisponível |
| GET /salas | 200 com id, nome e capacidade das três salas |
| GET /salas/:id/disponibilidade?data=AAAA-MM-DD | 200 com lista crescente de instantes UTC livres; lista vazia se não houver vagas; 404 para sala inexistente |
| POST /reservas | Corpo com salaId inteiro e inicio ISO 8601. Retorna 201 com id, salaId, inicio e tokenCancelamento; 400 para entrada inválida, 404 para sala inexistente ou 409 para vaga ocupada |
| DELETE /reservas/:id | Envie Authorization: Bearer seguido do token. Cancelar ou repetir com o mesmo token retorna 204 sem corpo. Sem token: 401. Token incorreto: 403. ID inexistente com token: 404 |

Cada vaga dura uma hora. O expediente vai das 08h às 18h em America/Sao_Paulo, inclusive aos fins de semana. O último início é às 17h. Envie uma hora cheia futura com offset explícito ou Z. A data de consulta é local; as respostas usam UTC. Erros contêm `code` e `message`, por exemplo `{"code":"SLOT_TAKEN","message":"Horário já reservado."}`.

### Experimentar no Node

Com a API rodando, abra `node` em outro terminal. Este exemplo calcula o dia de amanhã em São Paulo, consulta uma vaga, cria a reserva e usa o token uma vez para cancelar.

```js
const { DateTime } = await import('luxon');
const base = 'http://localhost:3000';
const data = DateTime.now().setZone('America/Sao_Paulo').plus({ days: 1 }).toISODate();
const [inicio] = await (await fetch(base + '/salas/1/disponibilidade?data=' + data)).json();
const resposta = await fetch(base + '/reservas', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ salaId: 1, inicio })
});
const reserva = await resposta.json(); void 0;
(await fetch(base + '/reservas/' + reserva.id, {
  method: 'DELETE',
  headers: { Authorization: 'Bearer ' + reserva.tokenCancelamento }
})).status
```

Guarde o token retornado na criação. O servidor armazena seu hash SHA-256. Cada nova reserva tem um token próprio.

## Arquitetura e concorrência

```mermaid
flowchart LR
  HTTP[Rotas Fastify] --> S[Serviço de reservas]
  S --> R[Repositório SQL]
  R --> DB[(PostgreSQL)]
```

As funcionalidades ficam em `src/modules`. O serviço interpreta datas e regras; o repositório executa SQL parametrizado. As migrations ficam em `migrations/`. O índice único parcial cobre sala e início apenas enquanto a reserva estiver ativa. Consultar disponibilidade antes de gravar não garante a vaga: outra instância pode gravar no intervalo. Por isso a API tenta inserir e converte a violação daquele índice específico em 409. Cancelar marca a linha, preserva o histórico e libera o horário.

## Validar alterações

```sh
npm run lint
npm run typecheck
npm run build
npm run migrate:test
npm test
```

Use um banco exclusivo chamado `reserva_test`. A suíte remove reservas desse banco entre cenários, verifica o nome na própria conexão e usa um relógio fixo. O teste concorrente usa duas aplicações com pools separados e conta as linhas ativas no banco. O workflow em `.github/workflows/ci.yml` repete as verificações em pushes e pull requests.

Consulte [as mudanças da versão](CHANGELOG.md). Para visualizar as entregas por branch, execute `git log --graph --oneline --decorate --all`.
