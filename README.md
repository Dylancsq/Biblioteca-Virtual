# Biblioteca SESC Online

Protótipo de aplicação web para **reserva e empréstimo de livros** nas bibliotecas do SESC, desenvolvido como ação extensionista.

## Problema
Hoje, os usuários precisam ir presencialmente à biblioteca apenas para consultar a disponibilidade de livros e acompanhar empréstimos.

## Objetivo
Modernizar o atendimento e facilitar o acesso da comunidade ao acervo, dispensando o deslocamento para consulta e solicitação.

## Funcionalidades

**Usuário (login com número da carteirinha SESC)**
- Consultar o catálogo com busca e filtros (categoria, unidade, apenas disponíveis)
- Reservar um livro disponível ou entrar na fila de espera
- Acompanhar posição na fila, retiradas e prazos de devolução
- Renovar empréstimos e cancelar solicitações
- Receber avisos quando chegar a sua vez

**Funcionário**
- Painel com indicadores (empréstimos, filas, atrasos)
- Confirmar retirada e registrar devolução
- Visualizar filas de espera por livro

**Regras automáticas**
- A fila é organizada por ordem de solicitação
- Ao devolver ou cancelar, o próximo da fila é promovido e avisado automaticamente
- Reserva não retirada em 3 dias expira e passa para o próximo
- Máximo de 3 livros simultâneos por usuário; carteirinha vencida não reserva
- Renovação (+7 dias) apenas se não houver fila e não estiver em atraso

## Como executar
Não precisa instalar nada. Baixe o projeto e abra o arquivo `index.html` no navegador (duplo clique).

## Contas de demonstração
| Perfil | Acesso |
|---|---|
| Usuária Maria | carteirinha `1001` |
| Usuário João | carteirinha `1002` (já está na fila do Dom Casmurro) |
| Usuária Ana | carteirinha `1003` (tem um empréstimo em atraso) |
| Carteirinha vencida | `1004` |
| Funcionário | usuário `func` · senha `sesc123` |

## Roteiro sugerido de demonstração
1. Entre como **Maria (1001)** e reserve um livro disponível.
2. Tente reservar *Dom Casmurro* (indisponível) e veja a posição na fila.
3. Saia e entre como **funcionário**: confirme a retirada e registre a devolução de *Dom Casmurro*.
4. Entre como **João (1002)** e veja o aviso de que chegou a vez dele.

## Tecnologias
HTML, CSS e JavaScript puros. Os dados ficam no `localStorage` do navegador (use "Restaurar dados de demonstração" no rodapé para recomeçar).

## Próximos passos (versão real)
Back-end com banco de dados, integração com a base de carteirinhas do SESC, notificações por e-mail/WhatsApp e cadastro de acervo pelo funcionário.

> Protótipo acadêmico, não oficial. A autenticação é simulada e não deve ser usada em produção.
