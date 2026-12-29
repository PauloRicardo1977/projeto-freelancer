// Lógica do CRM da Clínica Sorriso Vivo (sem DOM). Contrato em docs/contrato-core.md.

export const FUNCOES = ['dentista', 'recepcionista', 'auxiliar', 'outro'];
export const VINCULOS = ['funcionario', 'prestador'];
export const STATUS_AGENDAMENTO = ['agendado', 'confirmado', 'concluido', 'falta', 'cancelado'];
export const FORMAS_PAGAMENTO = ['pix', 'dinheiro', 'cartao_credito', 'cartao_debito', 'boleto', 'transferencia'];

// ---------- utilidades ----------
let seq = 0;
export function gerarId(prefixo = 'id') {
  seq += 1;
  return `${prefixo}_${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
const centavos = (x) => Math.round(x * 100) / 100 || 0; // "|| 0" evita -0
const texto = (v) => (v == null ? '' : String(v).trim());
const semAcento = (s) => texto(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');
const porDataHora = (a, b) => (a.data + a.hora).localeCompare(b.data + b.hora);
const agoraISO = () => new Date().toISOString();

export function dataValida(d) {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const [a, m, dia] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, dia));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === dia;
}
export function horaValida(h) {
  if (typeof h !== 'string' || !/^\d{2}:\d{2}$/.test(h)) return false;
  const [hh, mm] = h.split(':').map(Number);
  return hh <= 23 && mm <= 59;
}
const minutos = (h) => { const [hh, mm] = h.split(':').map(Number); return hh * 60 + mm; };
const toUTC = (d) => { const [a, m, dia] = d.split('-').map(Number); return new Date(Date.UTC(a, m - 1, dia)); };
const fromUTC = (dt) => dt.toISOString().slice(0, 10);

export function addDias(data, n) {
  const dt = toUTC(data);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromUTC(dt);
}
export function inicioSemana(data) {
  const dow = toUTC(data).getUTCDay(); // 0 = domingo
  return addDias(data, dow === 0 ? -6 : 1 - dow);
}

function exigir(cond, msg) { if (!cond) throw new Error(msg); }
function achar(lista, id, nome) {
  const item = lista.find((x) => x.id === id);
  exigir(item, `${nome} não encontrado.`);
  return item;
}

export function createState() {
  return { pacientes: [], profissionais: [], agendamentos: [], cobrancas: [], faltasFuncionarios: [] };
}

// ---------- 1. Pacientes ----------
function validarPaciente(p) {
  exigir(p.nome.length >= 2, 'Informe o nome do paciente (mínimo 2 letras).');
  exigir(!p.email || p.email.includes('@'), 'E-mail inválido.');
  exigir(!p.dataNascimento || dataValida(p.dataNascimento), 'Data de nascimento inválida.');
}
export function addPaciente(state, dados = {}) {
  const p = {
    id: gerarId('pac'),
    nome: texto(dados.nome),
    telefone: texto(dados.telefone),
    email: texto(dados.email),
    dataNascimento: texto(dados.dataNascimento),
    observacoes: texto(dados.observacoes),
    criadoEm: agoraISO(),
  };
  validarPaciente(p);
  state.pacientes.push(p);
  return p;
}
export function getPaciente(state, id) { return state.pacientes.find((p) => p.id === id) || null; }
export function updatePaciente(state, id, patch = {}) {
  const atual = achar(state.pacientes, id, 'Paciente');
  const novo = { ...atual };
  for (const k of ['nome', 'telefone', 'email', 'dataNascimento', 'observacoes']) if (k in patch) novo[k] = texto(patch[k]);
  validarPaciente(novo);
  Object.assign(atual, novo);
  return atual;
}
export function removePaciente(state, id) {
  achar(state.pacientes, id, 'Paciente');
  const emAberto = state.cobrancas.some((c) => c.pacienteId === id && saldoCobranca(c) > 0);
  exigir(!emAberto, 'Este paciente tem cobrança em aberto. Quite ou cancele antes de remover.');
  state.pacientes = state.pacientes.filter((p) => p.id !== id);
  state.agendamentos = state.agendamentos.filter((a) => a.pacienteId !== id);
  state.cobrancas = state.cobrancas.filter((c) => c.pacienteId !== id);
  return true;
}
export function buscarPacientes(state, termo = '') {
  const t = semAcento(termo);
  const tDig = texto(termo).replace(/\D/g, '');
  return state.pacientes
    .filter((p) => !t || semAcento(p.nome).includes(t) || semAcento(p.email).includes(t)
      || p.telefone.includes(texto(termo)) || (tDig.length >= 3 && p.telefone.replace(/\D/g, '').includes(tDig)))
    .sort(porNome);
}

// ---------- 2. Profissionais ----------
function validarProfissional(p) {
  exigir(p.nome.length >= 2, 'Informe o nome do profissional (mínimo 2 letras).');
  exigir(FUNCOES.includes(p.funcao), 'Função inválida.');
  exigir(VINCULOS.includes(p.vinculo), 'Vínculo inválido.');
  exigir(!p.email || p.email.includes('@'), 'E-mail inválido.');
}
export function addProfissional(state, dados = {}) {
  const p = {
    id: gerarId('pro'),
    nome: texto(dados.nome),
    funcao: dados.funcao,
    especialidade: texto(dados.especialidade),
    cro: texto(dados.cro),
    telefone: texto(dados.telefone),
    email: texto(dados.email),
    vinculo: dados.vinculo ?? 'funcionario',
    ativo: dados.ativo ?? true,
    criadoEm: agoraISO(),
  };
  p.ativo = Boolean(p.ativo);
  validarProfissional(p);
  state.profissionais.push(p);
  return p;
}
export function getProfissional(state, id) { return state.profissionais.find((p) => p.id === id) || null; }
export function updateProfissional(state, id, patch = {}) {
  const atual = achar(state.profissionais, id, 'Profissional');
  const novo = { ...atual };
  for (const k of ['nome', 'especialidade', 'cro', 'telefone', 'email']) if (k in patch) novo[k] = texto(patch[k]);
  for (const k of ['funcao', 'vinculo']) if (k in patch) novo[k] = patch[k];
  if ('ativo' in patch) novo.ativo = Boolean(patch.ativo);
  validarProfissional(novo);
  Object.assign(atual, novo);
  return atual;
}
export function desativarProfissional(state, id) {
  const p = achar(state.profissionais, id, 'Profissional');
  p.ativo = false;
  return p;
}
export function listarProfissionais(state, { funcao, ativo, vinculo } = {}) {
  return state.profissionais
    .filter((p) => (funcao === undefined || p.funcao === funcao)
      && (ativo === undefined || p.ativo === ativo)
      && (vinculo === undefined || p.vinculo === vinculo))
    .sort(porNome);
}

// ---------- 3. Agenda ----------
const BLOQUEIAM = (a) => a.status !== 'cancelado' && a.status !== 'falta';
function validarAgendamento(state, a) {
  exigir(getPaciente(state, a.pacienteId), 'Paciente não encontrado.');
  const prof = getProfissional(state, a.profissionalId);
  exigir(prof, 'Profissional não encontrado.');
  exigir(prof.ativo, 'Este profissional está inativo.');
  exigir(dataValida(a.data), 'Data inválida.');
  exigir(horaValida(a.hora), 'Hora inválida.');
  exigir(Number.isFinite(a.duracaoMin) && a.duracaoMin > 0, 'Duração precisa ser maior que zero.');
  exigir(Number.isFinite(a.valor) && a.valor >= 0, 'Valor não pode ser negativo.');
  exigir(STATUS_AGENDAMENTO.includes(a.status), 'Status inválido.');
  if (!BLOQUEIAM(a)) return;
  const ini = minutos(a.hora);
  const fim = ini + a.duracaoMin;
  const choque = state.agendamentos.find((o) => o.id !== a.id && o.profissionalId === a.profissionalId
    && o.data === a.data && BLOQUEIAM(o)
    && ini < minutos(o.hora) + o.duracaoMin && minutos(o.hora) < fim);
  exigir(!choque, `Conflito de horário: o profissional já tem atendimento às ${choque?.hora}.`);
}
export function addAgendamento(state, dados = {}) {
  const a = {
    id: gerarId('age'),
    pacienteId: dados.pacienteId,
    profissionalId: dados.profissionalId,
    data: dados.data,
    hora: dados.hora,
    duracaoMin: dados.duracaoMin === undefined ? 30 : Number(dados.duracaoMin),
    procedimento: texto(dados.procedimento),
    valor: dados.valor === undefined ? 0 : Number(dados.valor),
    status: 'agendado',
    observacoes: texto(dados.observacoes),
    falta: null,
  };
  validarAgendamento(state, a);
  state.agendamentos.push(a);
  return a;
}
export function updateAgendamento(state, id, patch = {}) {
  const atual = achar(state.agendamentos, id, 'Agendamento');
  const novo = { ...atual };
  for (const k of ['pacienteId', 'profissionalId', 'data', 'hora', 'status']) if (k in patch) novo[k] = patch[k];
  for (const k of ['procedimento', 'observacoes']) if (k in patch) novo[k] = texto(patch[k]);
  for (const k of ['duracaoMin', 'valor']) if (k in patch) novo[k] = Number(patch[k]);
  if (novo.status !== 'falta') novo.falta = null;
  validarAgendamento(state, novo);
  Object.assign(atual, novo);
  return atual;
}
export function alterarStatusAgendamento(state, id, status) {
  exigir(STATUS_AGENDAMENTO.includes(status), 'Status inválido.');
  return updateAgendamento(state, id, { status });
}
export function agendaDoDia(state, data, { profissionalId } = {}) {
  return state.agendamentos
    .filter((a) => a.data === data && (!profissionalId || a.profissionalId === profissionalId))
    .sort(porDataHora);
}
export function agendaDoProfissional(state, profissionalId, inicio, fim) {
  return state.agendamentos
    .filter((a) => a.profissionalId === profissionalId && a.data >= inicio && a.data <= fim)
    .sort(porDataHora);
}
export function agendaDoPaciente(state, pacienteId) {
  return state.agendamentos.filter((a) => a.pacienteId === pacienteId).sort(porDataHora);
}

// ---------- 4. Faltas ----------
export function registrarFalta(state, agendamentoId, { justificada = false, motivo = '' } = {}) {
  const a = achar(state.agendamentos, agendamentoId, 'Agendamento');
  exigir(a.status !== 'cancelado' && a.status !== 'concluido', 'Não dá para marcar falta em atendimento cancelado ou concluído.');
  a.status = 'falta';
  a.falta = { justificada: Boolean(justificada), motivo: texto(motivo) };
  return a;
}
export function faltasDoPaciente(state, pacienteId) {
  return state.agendamentos.filter((a) => a.pacienteId === pacienteId && a.status === 'falta').sort(porDataHora);
}
export function resumoFaltas(state, { inicio, fim } = {}) {
  const noPeriodo = state.agendamentos.filter((a) => (!inicio || a.data >= inicio) && (!fim || a.data <= fim));
  const faltas = noPeriodo.filter((a) => a.status === 'falta');
  const realizados = noPeriodo.filter((a) => a.status === 'concluido').length + faltas.length;
  const justificadas = faltas.filter((a) => a.falta?.justificada).length;
  const mapa = new Map();
  for (const f of faltas) mapa.set(f.pacienteId, (mapa.get(f.pacienteId) || 0) + 1);
  const porPaciente = [...mapa.entries()]
    .map(([pacienteId, total]) => ({ pacienteId, nome: getPaciente(state, pacienteId)?.nome ?? '', total }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'));
  return {
    total: faltas.length,
    justificadas,
    injustificadas: faltas.length - justificadas,
    taxa: realizados ? faltas.length / realizados : 0,
    porPaciente,
  };
}
export function registrarFaltaFuncionario(state, { profissionalId, data, justificada = false, motivo = '' } = {}) {
  exigir(getProfissional(state, profissionalId), 'Profissional não encontrado.');
  exigir(dataValida(data), 'Data inválida.');
  const f = { id: gerarId('ffu'), profissionalId, data, justificada: Boolean(justificada), motivo: texto(motivo) };
  state.faltasFuncionarios.push(f);
  return f;
}
export function listarFaltasFuncionarios(state, { profissionalId } = {}) {
  return state.faltasFuncionarios
    .filter((f) => !profissionalId || f.profissionalId === profissionalId)
    .sort((a, b) => b.data.localeCompare(a.data));
}

// ---------- 5. Cobranças e pagamentos ----------
export function addCobranca(state, { pacienteId, descricao, valor, vencimento, agendamentoId } = {}) {
  exigir(getPaciente(state, pacienteId), 'Paciente não encontrado.');
  const c = {
    id: gerarId('cob'),
    pacienteId,
    descricao: texto(descricao),
    valor: centavos(Number(valor)),
    vencimento,
    agendamentoId: agendamentoId || null,
    pagamentos: [],
  };
  exigir(c.descricao, 'Informe a descrição da cobrança.');
  exigir(Number.isFinite(c.valor) && c.valor > 0, 'O valor precisa ser maior que zero.');
  exigir(dataValida(vencimento), 'Vencimento inválido.');
  state.cobrancas.push(c);
  return c;
}
export function saldoCobranca(c) {
  return centavos(c.valor - c.pagamentos.reduce((s, p) => s + p.valor, 0));
}
export function registrarPagamento(state, cobrancaId, { valor, data, forma } = {}) {
  const c = achar(state.cobrancas, cobrancaId, 'Cobrança');
  const v = centavos(Number(valor));
  exigir(Number.isFinite(v) && v > 0, 'O valor precisa ser maior que zero.');
  exigir(v <= saldoCobranca(c) + 0.005, 'O pagamento passa do saldo da cobrança.');
  exigir(FORMAS_PAGAMENTO.includes(forma), 'Forma de pagamento inválida.');
  exigir(dataValida(data), 'Data inválida.');
  const p = { id: gerarId('pag'), valor: v, data, forma };
  c.pagamentos.push(p);
  return p;
}
export function statusCobranca(c, hoje) {
  if (saldoCobranca(c) <= 0) return 'pago';
  return c.vencimento < hoje ? 'atrasado' : 'aberto';
}
export function situacaoPaciente(state, pacienteId, hoje) {
  let totalAberto = 0;
  let totalAtrasado = 0;
  let cobrancasAtrasadas = 0;
  for (const c of state.cobrancas) {
    if (c.pacienteId !== pacienteId) continue;
    const st = statusCobranca(c, hoje);
    if (st === 'pago') continue;
    const s = saldoCobranca(c);
    totalAberto += s;
    if (st === 'atrasado') { totalAtrasado += s; cobrancasAtrasadas += 1; }
  }
  return {
    status: cobrancasAtrasadas ? 'pendente' : 'em_dia',
    totalAberto: centavos(totalAberto),
    totalAtrasado: centavos(totalAtrasado),
    cobrancasAtrasadas,
  };
}
export function painelPagamentos(state, hoje) {
  const emDia = [];
  const pendentes = [];
  for (const paciente of [...state.pacientes].sort(porNome)) {
    const s = situacaoPaciente(state, paciente.id, hoje);
    (s.status === 'pendente' ? pendentes : emDia).push({ paciente, ...s });
  }
  pendentes.sort((a, b) => b.totalAtrasado - a.totalAtrasado);
  return { emDia, pendentes };
}

// ---------- 6. Faturamento (regime de caixa) ----------
function totalEntre(state, inicio, fim) {
  let t = 0;
  for (const c of state.cobrancas) for (const p of c.pagamentos) if (p.data >= inicio && p.data <= fim) t += p.valor;
  return centavos(t);
}
export function faturamentoDia(state, data) { return totalEntre(state, data, data); }
export function faturamentoSemana(state, data) {
  const ini = inicioSemana(data);
  return totalEntre(state, ini, addDias(ini, 6));
}
const mesStr = (ano, mes) => `${ano}-${String(mes).padStart(2, '0')}`;
export function faturamentoMes(state, ano, mes) {
  return totalEntre(state, `${mesStr(ano, mes)}-01`, `${mesStr(ano, mes)}-31`);
}
export function serieDiaria(state, inicio, fim) {
  const out = [];
  for (let d = inicio; d <= fim; d = addDias(d, 1)) out.push({ data: d, total: faturamentoDia(state, d) });
  return out;
}
export function serieSemanal(state, dataRef, n) {
  const ultima = inicioSemana(dataRef);
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const inicio = addDias(ultima, -7 * i);
    const fim = addDias(inicio, 6);
    out.push({ inicio, fim, total: totalEntre(state, inicio, fim) });
  }
  return out;
}
export function serieMensal(state, dataRef, n) {
  const [a, m] = dataRef.split('-').map(Number);
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const idx = a * 12 + (m - 1) - i;
    const ano = Math.floor(idx / 12);
    const mes = (idx % 12) + 1;
    out.push({ ano, mes, total: faturamentoMes(state, ano, mes) });
  }
  return out;
}
