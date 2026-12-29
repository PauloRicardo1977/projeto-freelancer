# CLAUDE.md: Projeto Freelancer

Guia para o Claude trabalhar neste projeto. Mantenha este arquivo **curto (máximo 200 linhas)**.
Detalhes longos vão em arquivos próprios, apenas referenciados aqui.

## O que é este projeto

Meu negócio de freelancer: sites, CRM e automações para **clínicas odontológicas em São Roque (SP) e região**.

## Onde está cada coisa

| Arquivo | Conteúdo |
| --- | --- |
| [memória.md](memória.md) | Regras do negócio: nicho, serviços, preços, forma de pagamento, tom do pitch e histórico de decisões |
| `CLAUDE.md` | Este arquivo: regras de trabalho e mapa do projeto |
| [prospeccao/](prospeccao/) | Listas de leads. `clinicas-sao-roque.xlsx`: clínicas sem site ou com site fraco (pesquisa de 17/12/2026, abas "Clínicas (leads)", "Descartadas" e "Como foi feito") |
| [crm-sorriso-vivo/](crm-sorriso-vivo/) | CRM da Clínica Sorriso Vivo (HTML/CSS/JS puro). Como abrir e estrutura no [README](crm-sorriso-vivo/README.md); testes: `node --test crm-sorriso-vivo/tests/` |

Regras do negócio (sempre seguir): @memória.md

## Regras de trabalho

1. **Nunca inventar dados sobre clínicas.** Pesquisar; se não achar, deixar sem o dado.
2. **Nada vai para um cliente sem a revisão do usuário.** Entregar sempre como rascunho.
3. **Manter `memória.md` atualizado:** toda nova regra, definição ou princípio de trabalho entra na seção certa e no "Histórico de alterações", com data.
4. **Commit e push a cada nova funcionalidade:** ao concluir uma funcionalidade ou alteração relevante, fazer commit com mensagem clara em português e enviar (`git push`) para o GitHub.
5. **Manter este CLAUDE.md enxuto:** se uma seção crescer demais, mover para um arquivo novo (ex.: `docs/...`) e só referenciar aqui. Atualizar a tabela "Onde está cada coisa" quando criar arquivos ou pastas importantes.

## Git e GitHub

- Branch principal: `main`.
- Mensagens de commit em português, no imperativo (ex.: "Adiciona modelo de pitch para clínicas").
- Não versionar segredos (senhas, tokens, chaves). Usar `.env` (já no `.gitignore`).
