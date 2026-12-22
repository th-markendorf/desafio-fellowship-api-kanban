# Project Manager – API Kanban

API REST para gerenciar usuários e tarefas de um quadro Kanban com três colunas: To Do, In Progress e Done.

Projeto desenvolvido no Desafio 01 do Fellowship da Compass UOL, trilha Fullstack com TypeScript.

## Tecnologias

- Node.js 24 e TypeScript
- NestJS 12
- MongoDB 8 com Mongoose
- class-validator e class-transformer
- Docker e Docker Compose

## Como rodar com Docker

É necessário ter o [Docker](https://www.docker.com/) instalado e em execução, com as portas `3000` e `27017` livres.

```bash
git clone https://github.com/th-markendorf/desafio-fellowship-api-kanban.git
cd desafio-fellowship-api-kanban
docker compose up --build -d
```

A API fica disponível em `http://localhost:3000`. Não é preciso criar um arquivo `.env`: as variáveis já estão no `docker-compose.yml`.

O banco começa vazio. Para parar os containers, use `docker compose down`. Os dados continuam salvos em um volume do Docker.

## Como rodar em desenvolvimento

Nesse modo, só o MongoDB roda no Docker. É necessário ter o Node.js 24.

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Crie um arquivo `.env` na raiz com o conteúdo do `.env.example`.
3. Suba o banco e inicie a API:
   ```bash
   docker compose up -d mongo
   npm run start:dev
   ```

| Variável | Descrição | Exemplo |
| --- | --- | --- |
| `PORT` | Porta da API | `3000` |
| `MONGO_URI` | Endereço do MongoDB | `mongodb://localhost:27017/kanban` |

## Primeiros passos

Toda tarefa precisa de um criador e de pelo menos um participante. Por isso, comece criando um usuário.

**1. Crie um usuário** com `POST /users` e copie o `_id` da resposta:

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "username": "john.doe",
  "jobTitle": "Desenvolvedor",
  "avatarUrl": "https://example.com/john.png",
  "socials": {
    "twitter": "johndoe",
    "instagram": "johndoe",
    "linkedin": "johndoe"
  }
}
```

Os campos `jobTitle`, `avatarUrl` e `socials` são opcionais.

**2. Crie uma tarefa** com `POST /tasks`, usando o `_id` do usuário:

```json
{
  "title": "Criar a API",
  "description": "Desenvolver a API do quadro Kanban",
  "priority": "high",
  "createdBy": "<id do usuário>",
  "participants": ["<id do usuário>"],
  "startDate": "2026-01-10T09:00:00Z",
  "endDate": "2026-01-20T18:00:00Z"
}
```

Os campos `status` e `coverImageUrl` (URL de uma imagem de capa) são opcionais.

### Testando com o Postman

Para testar no Postman, importe o arquivo [postman_collection.json](postman_collection.json) e envie as requisições na ordem em que aparecem, ou use **Run** para executar todas. 

**OBS**: Os ids são guardados automaticamente em variáveis.

## Rotas

### Usuários

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/users` | Cadastra um usuário |
| `GET` | `/users` | Lista todos os usuários |
| `GET` | `/users/:id` | Busca um usuário |
| `PATCH` | `/users/:id` | Atualiza os dados enviados de um usuário |

### Tarefas

| Método | Rota | Descrição | Body |
| --- | --- | --- | --- |
| `POST` | `/tasks` | Cria uma tarefa | Ver exemplo acima |
| `GET` | `/tasks` | Lista todas as tarefas | – |
| `GET` | `/tasks/:id` | Busca uma tarefa | – |
| `PATCH` | `/tasks/:id` | Atualiza título, descrição, prioridade, datas ou capa | `{ "title": "Novo título" }` |
| `DELETE` | `/tasks/:id` | Remove uma tarefa | – |
| `PATCH` | `/tasks/:id/status` | Move a tarefa entre as colunas | `{ "status": "in_progress" }` |
| `PATCH` | `/tasks/:id/progress` | Atualiza o progresso | `{ "progress": 40 }` |
| `POST` | `/tasks/:id/participants` | Adiciona participantes | `{ "participants": ["<id do usuário>"] }` |
| `DELETE` | `/tasks/:id/participants/:userId` | Remove um participante | – |

### Valores aceitos

| Campo | Valores |
| --- | --- |
| `status` | `to_do` (To Do), `in_progress` (In Progress), `done` (Done) |
| `priority` | `low`, `mid`, `high` |
| `progress` | Número inteiro de 0 a 100 |
| `startDate` e `endDate` | Data no formato ISO 8601, como `2026-01-10` ou `2026-01-10T09:00:00Z` |

### Códigos de erro

| Código | Quando acontece |
| --- | --- |
| `400` | Dados inválidos, campo desconhecido, id em formato inválido ou regra de negócio violada |
| `404` | Usuário ou tarefa não encontrados |
| `409` | `email` ou `username` já cadastrados |

## Regras de negócio

- Toda tarefa tem um criador, que não pode ser alterado depois, e pelo menos um participante.
- O criador e os participantes precisam ser usuários cadastrados.
- A data de término deve ser posterior à data de início.
- Toda tarefa começa em `to_do` com 0% de progresso, a menos que seja criada com outro status.
- Ao entrar em `done`, inclusive na criação, a tarefa recebe 100% de progresso e a data de conclusão (`completedAt`).
- Ao sair de `done`, o progresso continua em 100% e a data de conclusão é removida.
- O progresso não pode ser alterado enquanto a tarefa está em `done`.
- Chegar a 100% de progresso manualmente não move a tarefa para `done`.

## Decisões de modelagem

- **Duas collections, `users` e `tasks`.** A tarefa guarda apenas os ids do criador e dos participantes. A API busca os dados atuais deles na consulta, então uma mudança de nome ou foto aparece em todas as tarefas.
- **Redes sociais dentro do usuário.** `socials` é um subdocumento, porque só faz sentido junto com o usuário.
- **Rotas próprias para status, progresso e participantes.** Cada uma tem suas regras, por isso ficam separadas da atualização geral da tarefa.
- **Criador informado no body.** Como o desafio não inclui autenticação, o `createdBy` é enviado na criação da tarefa.
- **Imagens por URL.** `avatarUrl` e `coverImageUrl` recebem o endereço da imagem. Não há upload de arquivos.

## Estrutura do projeto

```
src/
├── common/      # Decorator @Trim(), usado nos DTOs
├── users/       # Módulo de usuários
│   ├── dto/
│   └── schemas/
├── tasks/       # Módulo de tarefas
│   ├── dto/
│   ├── enums/
│   └── schemas/
├── app.module.ts
└── main.ts
```
