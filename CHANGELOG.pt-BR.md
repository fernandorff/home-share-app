# Novidades

🌐 [English](CHANGELOG.md) · **Português**

O que mudou para quem usa o Home Share. O app não tem número de versão, então as novidades vão por data, da mais nova para a mais antiga.

## 18 a 22 de dezembro de 2026

### Mudou

- **Apagar pagamento agora tem limite.** Só quem registrou o pagamento, quem pagou ou um admin da casa pode apagá-lo. Para as outras pessoas, o ✕ não aparece mais. Se precisar apagar um pagamento, peça a uma delas. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
- **A importação de CSV recusa plataforma desconhecida.** Uma linha com plataforma que a casa não tem agora é rejeitada. Cadastre a plataforma em Catálogos ou deixe a coluna vazia. ([#99](https://github.com/fernandorff/home-share-app/pull/99))

### Novo

- Dois temas: **Livro-caixa Noturno** (escuro) e **Clareza** (claro). Escolha em Configurações › Aparência. ([#100](https://github.com/fernandorff/home-share-app/pull/100))
- A importação de CSV usa a coluna de plataforma, com maiúsculas ou minúsculas, com ou sem acento. ([#99](https://github.com/fernandorff/home-share-app/pull/99))

### Corrigido

- Ao rolar uma lista longa de despesas, ela podia parar antes das mais antigas. Agora carrega até o fim. ([#104](https://github.com/fernandorff/home-share-app/pull/104))
- "Por pessoa" podia mostrar só parte das despesas de um mês ao lado do total do mês inteiro. Agora carrega todas. ([#107](https://github.com/fernandorff/home-share-app/pull/107))
- Algumas despesas lançadas até março de 2026 apareciam um dia antes, às vezes no mês errado. Os totais e os saldos não mudaram. ([#107](https://github.com/fernandorff/home-share-app/pull/107))
- Limpar a observação de uma despesa agora funciona. Antes, o texto antigo continuava lá. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
- A importação de CSV lê "10,50€" como 10,50, e não como 1.050, e mantém observações com mais de uma linha. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
- Se a sua conta não carregar, aparece o botão "Tentar de novo" em vez de uma tela em branco. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
- O app funciona melhor com teclado e leitor de tela. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
