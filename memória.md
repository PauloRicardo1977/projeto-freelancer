# Memória do projeto: Meu Negócio de Freelancer

> Este arquivo guarda as regras, definições e princípios de como eu trabalho.
> Toda nova alteração, regra, definição ou princípio deve ser registrada aqui.

_Última atualização: 29/12/2026_

---

## Nicho

Clínicas odontológicas em **São Roque (SP) e região**.

---

## O que eu vendo

1. **Landing page com agendamento**
2. **CRM de pacientes sob medida**
3. **Automação de agendamentos** (formulário -> CRM -> alerta para a clínica)
4. **Manutenção mensal** (hospedagem, ajustes e suporte)

### Serviços e preços (exemplo, ajustar para a realidade)

| Serviço | Preço (exemplo) | Prazo |
| --- | --- | --- |
| Landing page com agendamento | R$ 1.500 a R$ 2.500 | 7 dias |
| CRM de pacientes | R$ 4.000 a R$ 8.000 | 3 a 4 semanas |
| Automação de agendamentos | R$ 2.000 a R$ 3.500 | 1 a 2 semanas |
| Manutenção mensal | R$ 300 a R$ 600 por mês | contínuo |

### Forma de pagamento

- Projetos: **50% na entrada** e **50% na entrega**.
- Manutenção: **boleto ou Pix mensal**.

---

## Tom do pitch

- Próximo e respeitoso, nunca agressivo.
- Foco no **problema da clínica** (perder pacientes por não ter agendamento fácil), não na tecnologia.
- Mensagens curtas: **no máximo 120 palavras**.
- Sempre terminar com uma **pergunta simples**, por exemplo: "Posso te mostrar em 10 minutos?"
- Tom conversacional, nunca extremamente formal.

---

## Regras

- **Nunca inventar dados sobre a clínica.** Se não souber, pesquisar. Se não encontrar, não inserir valores relacionados ao negócio.
- **Tudo que for enviado a um cliente passa pela minha revisão antes.**
- **Manter este arquivo atualizado:** sempre que houver novas alterações, regras, definições ou princípios que afetem a forma de trabalhar, atualizar o `memória.md`.
- **Versionamento no GitHub:** sempre que criarmos uma nova funcionalidade, salvar as atualizações como commit e enviar para o repositório no GitHub.
- **Projetos de clientes com dados de exemplo:** quando o sistema vem com dados para demonstração, eles são fictícios e ficam marcados como "dados de demonstração" na tela.
- **Identidade visual do cliente:** sistemas feitos para uma clínica seguem a paleta e as fontes do site dela.
- **Handoff por contexto (hook global):** ao chegar em 350k tokens de contexto, o Claude escreve `status.md` na raiz do projeto. Em 400k, não começa nada novo, termina o pendente, atualiza o `status.md` e abre uma nova conversa que continua a partir dele. Script: `~/.claude/hooks/context-handoff.py`.
- **CLAUDE.md enxuto:** o `CLAUDE.md` guarda regras, funcionamento do projeto e referências a outros arquivos, com no máximo 200 linhas.

---

## Histórico de alterações

- 16/12/2026: criação do arquivo com nicho, serviços, preços, forma de pagamento, tom do pitch e regras.
- 16/12/2026: projeto passa a ser versionado no GitHub (commit a cada nova funcionalidade) e `CLAUDE.md` vira o guia do projeto (máx. 200 linhas).
- 29/12/2026: criado o CRM da Clínica Sorriso Vivo (`crm-sorriso-vivo/`), com testes automáticos. Regras novas: dados de demonstração sempre fictícios e marcados; sistemas seguem a identidade visual do site do cliente.
- 29/12/2026: criado o hook global de handoff por contexto (350k: `status.md`; 400k: finalizar, atualizar `status.md` e continuar em nova conversa).
