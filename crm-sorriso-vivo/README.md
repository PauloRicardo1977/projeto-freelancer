# CRM: Clínica Sorriso Vivo

CRM web da Clínica Sorriso Vivo: pacientes, agenda da clínica e de cada dentista, faltas, equipe e prestadores, cobranças e faturamento.
Visual baseado no site da clínica (azul-marinho e dourado, fontes Cormorant Garamond e Manrope).

> **Rascunho para revisão.** Os dados que vêm carregados são **fictícios** (demonstração). Nada aqui foi enviado à clínica.

## Como abrir

```bash
python3 -m http.server 5173 --directory crm-sorriso-vivo
```
Depois acesse http://localhost:5173. (Precisa de servidor: o navegador não carrega módulos JS direto do arquivo.)

## O que tem

| Tela | O que faz |
| --- | --- |
| Painel | Recebido hoje, na semana e no mês, valor em atraso, agenda do dia, gráfico de faturamento (diário/semanal/mensal), pagamentos em dia × pendentes, próximos 7 dias, dentistas do dia |
| Pacientes | Cadastro, busca sem acento, perfil com histórico, faltas, próxima consulta e cobranças |
| Agenda | Dia (uma coluna por dentista) ou semana; confirmar, concluir, marcar falta, editar, cancelar; bloqueia conflito de horário |
| Faltas | Faltas de pacientes (justificadas ou não, taxa, quem mais falta) e ausências da equipe |
| Equipe e prestadores | Dentistas, recepcionistas, auxiliares; funcionário ou prestador; ativar/desativar |
| Financeiro | Em dia × pendentes, cobranças (com pagamento parcial), faturamento |

## Arquivos

- `js/core.js`: toda a regra de negócio, sem tela (contrato em [docs/contrato-core.md](docs/contrato-core.md))
- `js/storage.js`: salva no navegador (localStorage) e gera os dados de demonstração
- `js/app.js`: telas
- `css/styles.css`: visual
- `tests/`: 144 testes automáticos (`node --test tests/`)

## Limites desta versão

- Os dados ficam **só no navegador** de quem usa (sem servidor, sem login, sem backup). Para uso real na clínica, o próximo passo é um banco de dados com login por usuário.
- Sem envio de lembretes por WhatsApp/e-mail (entra na "Automação de agendamentos").
