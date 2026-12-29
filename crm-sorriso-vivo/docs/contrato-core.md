# Contrato da lógica do CRM (js/core.js)

Módulo ES puro (sem DOM), em `crm-sorriso-vivo/js/core.js`. Testes rodam com `node --test tests/` (Node 18, `node:test` + `node:assert/strict`).

Regras gerais:
- As funções **mutam** o `state` recebido e retornam o item criado/alterado.
- Erros de validação: `throw new Error(mensagemEmPortugues)`. Testes devem usar `assert.throws(fn)` (sem exigir texto exato).
- Datas: strings `'YYYY-MM-DD'`; horas `'HH:MM'` (24h). Cálculos de data em UTC (sem efeito de fuso).
- Dinheiro: número em reais; somas arredondadas a centavos (`Math.round(x*100)/100`).
- IDs: string única gerada pelo módulo (campo `id`).
- `hoje` é sempre passado como parâmetro quando importa (nada depende do relógio do sistema).

## Estado
`createState()` → `{ pacientes: [], profissionais: [], agendamentos: [], cobrancas: [], faltasFuncionarios: [] }`

## 1. Pacientes (clientes)
- `addPaciente(state, { nome, telefone?, email?, dataNascimento?, observacoes? })` → paciente `{ id, nome, telefone, email, dataNascimento, observacoes, criadoEm }`. `nome` obrigatório (trim, mínimo 2 caracteres); campos opcionais viram `''`. Email, se informado, precisa conter `@`.
- `updatePaciente(state, id, patch)` → paciente atualizado (mesma validação; `id` não muda). Id inexistente → erro.
- `removePaciente(state, id)` → `true`. Remove também os agendamentos e cobranças dele. **Erro** se o paciente tiver cobrança com saldo > 0.
- `buscarPacientes(state, termo)` → lista filtrada por nome, telefone ou email; sem diferenciar maiúsculas nem acentos ("joao" acha "João"). Termo vazio → todos. Ordenada por nome (`localeCompare` pt-BR).
- `getPaciente(state, id)` → paciente ou `null`.

## 2. Profissionais / prestadores (dentistas, recepcionistas, funcionários)
- `FUNCOES = ['dentista', 'recepcionista', 'auxiliar', 'outro']`
- `VINCULOS = ['funcionario', 'prestador']`
- `addProfissional(state, { nome, funcao, especialidade?, cro?, telefone?, email?, vinculo?, ativo? })` → `{ id, nome, funcao, especialidade, cro, telefone, email, vinculo, ativo, criadoEm }`. `nome` obrigatório (mín. 2); `funcao` precisa estar em `FUNCOES`; `vinculo` padrão `'funcionario'` e precisa estar em `VINCULOS`; `ativo` padrão `true`.
- `updateProfissional(state, id, patch)` → atualizado (mesmas validações).
- `desativarProfissional(state, id)` → profissional com `ativo: false`.
- `listarProfissionais(state, { funcao?, ativo?, vinculo? } = {})` → filtrado, ordenado por nome.
- `getProfissional(state, id)` → item ou `null`.

## 3. Agenda (de pacientes e de profissionais)
- `STATUS_AGENDAMENTO = ['agendado', 'confirmado', 'concluido', 'falta', 'cancelado']`
- `addAgendamento(state, { pacienteId, profissionalId, data, hora, duracaoMin?, procedimento?, valor?, observacoes? })` → `{ id, pacienteId, profissionalId, data, hora, duracaoMin, procedimento, valor, status: 'agendado', observacoes, falta: null }`.
  - paciente e profissional precisam existir; profissional precisa estar **ativo**.
  - `data` e `hora` em formato válido (ex.: `'2026-13-01'` e `'25:00'` são inválidos).
  - `duracaoMin` padrão 30, precisa ser > 0. `valor` padrão 0, precisa ser >= 0.
  - **Conflito:** erro se o mesmo profissional já tiver agendamento no mesmo dia cujo intervalo `[hora, hora+duracao)` se sobreponha, ignorando os com status `cancelado` ou `falta`. Encostar (um termina 09:30, outro começa 09:30) **não** é conflito.
- `updateAgendamento(state, id, patch)` → revalida tudo, inclusive conflito (ignorando ele mesmo).
- `alterarStatusAgendamento(state, id, status)` → status precisa estar em `STATUS_AGENDAMENTO`.
- `agendaDoDia(state, data, { profissionalId? } = {})` → agendamentos daquela data, ordenados por hora.
- `agendaDoProfissional(state, profissionalId, inicio, fim)` → agendamentos do profissional com `inicio <= data <= fim`, ordenados por data e hora.
- `agendaDoPaciente(state, pacienteId)` → agendamentos do paciente ordenados por data e hora.

## 4. Faltas
- `registrarFalta(state, agendamentoId, { justificada = false, motivo = '' } = {})` → agendamento com `status: 'falta'` e `falta: { justificada, motivo }`. Erro se o agendamento estiver `cancelado` ou `concluido`, ou não existir.
- `faltasDoPaciente(state, pacienteId)` → agendamentos com status `falta` daquele paciente.
- `resumoFaltas(state, { inicio, fim })` → `{ total, justificadas, injustificadas, taxa, porPaciente }`, considerando agendamentos com `inicio <= data <= fim`.
  - `taxa` = faltas / (agendamentos `concluido` + `falta` no período); `0` se o divisor for 0. Número entre 0 e 1 (sem arredondar).
  - `porPaciente`: `[{ pacienteId, nome, total }]` só de quem tem falta, ordenado por `total` decrescente.
- `registrarFaltaFuncionario(state, { profissionalId, data, justificada = false, motivo = '' })` → `{ id, profissionalId, data, justificada, motivo }`. Profissional precisa existir; data válida.
- `listarFaltasFuncionarios(state, { profissionalId? } = {})` → ordenadas por data decrescente.

## 5. Cobranças, pagamentos e situação do paciente
- `FORMAS_PAGAMENTO = ['pix', 'dinheiro', 'cartao_credito', 'cartao_debito', 'boleto', 'transferencia']`
- `addCobranca(state, { pacienteId, descricao, valor, vencimento, agendamentoId? })` → `{ id, pacienteId, descricao, valor, vencimento, agendamentoId: null|id, pagamentos: [] }`. Paciente precisa existir; `valor > 0`; vencimento válido; `descricao` obrigatória.
- `registrarPagamento(state, cobrancaId, { valor, data, forma })` → o pagamento `{ id, valor, data, forma }` (é adicionado em `cobranca.pagamentos`). `valor > 0` e `<= saldo` (erro se passar do saldo, com tolerância de centavo); `forma` em `FORMAS_PAGAMENTO`; data válida.
- `saldoCobranca(cobranca)` → valor − soma dos pagamentos (arredondado a centavos).
- `statusCobranca(cobranca, hoje)` → `'pago'` se saldo <= 0; `'atrasado'` se `vencimento < hoje`; senão `'aberto'`.
- `situacaoPaciente(state, pacienteId, hoje)` → `{ status: 'em_dia' | 'pendente', totalAberto, totalAtrasado, cobrancasAtrasadas }`. `totalAberto` = soma dos saldos de todas as cobranças não pagas (abertas + atrasadas); `totalAtrasado` só das atrasadas; `pendente` se houver ao menos uma atrasada.
- `painelPagamentos(state, hoje)` → `{ emDia: [...], pendentes: [...] }`, cada item `{ paciente, ...situacaoPaciente }`. Paciente sem cobranças fica em `emDia`. `pendentes` ordenado por `totalAtrasado` decrescente; `emDia` por nome.

## 6. Faturamento (regime de caixa: soma dos pagamentos pela data do pagamento)
- `inicioSemana(data)` → segunda-feira da semana de `data` (semana de segunda a domingo).
- `addDias(data, n)` → nova data string.
- `faturamentoDia(state, data)` → total pago naquele dia.
- `faturamentoSemana(state, data)` → total da semana (segunda a domingo) que contém `data`.
- `faturamentoMes(state, ano, mes)` → total do mês (`mes` de 1 a 12).
- `serieDiaria(state, inicio, fim)` → `[{ data, total }]` um item por dia, inclusive, em ordem.
- `serieSemanal(state, dataRef, n)` → `n` semanas terminando na semana de `dataRef`, da mais antiga para a mais nova: `[{ inicio, fim, total }]` (`inicio` segunda, `fim` domingo).
- `serieMensal(state, dataRef, n)` → `n` meses terminando no mês de `dataRef`, do mais antigo ao mais novo: `[{ ano, mes, total }]`.
