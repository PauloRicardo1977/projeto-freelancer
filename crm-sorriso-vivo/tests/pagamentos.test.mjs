import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, addPaciente, addCobranca, registrarPagamento,
  saldoCobranca, statusCobranca, situacaoPaciente, painelPagamentos,
  FORMAS_PAGAMENTO,
} from '../js/core.js';

const HOJE = '2026-06-15';
// contrato ambíguo: aceita lista ou contagem em cobrancasAtrasadas
const qtd = (x) => (Array.isArray(x) ? x.length : x);

function cenario() {
  const state = createState();
  const ana = addPaciente(state, { nome: 'Ana Souza' });
  return { state, ana };
}
function cob(state, pacienteId, valor, vencimento, descricao = 'Limpeza') {
  return addCobranca(state, { pacienteId, descricao, valor, vencimento });
}

describe('addCobranca', () => {
  test('cria cobrança válida', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 150, '2026-06-20');
    assert.equal(typeof c.id, 'string');
    assert.ok(c.id);
    assert.equal(c.pacienteId, ana.id);
    assert.equal(c.valor, 150);
    assert.equal(c.vencimento, '2026-06-20');
    assert.equal(c.agendamentoId, null);
    assert.deepEqual(c.pagamentos, []);
    assert.equal(state.cobrancas.length, 1);
  });
  test('paciente inexistente dá erro', () => {
    const { state } = cenario();
    assert.throws(() => cob(state, 'nao-existe', 100, '2026-06-20'));
    assert.equal(state.cobrancas.length, 0);
  });
  test('valor <= 0 dá erro', () => {
    const { state, ana } = cenario();
    assert.throws(() => cob(state, ana.id, 0, '2026-06-20'));
    assert.throws(() => cob(state, ana.id, -10, '2026-06-20'));
    assert.equal(state.cobrancas.length, 0);
  });
  test('descrição vazia dá erro', () => {
    const { state, ana } = cenario();
    assert.throws(() => cob(state, ana.id, 100, '2026-06-20', ''));
    assert.throws(() => cob(state, ana.id, 100, '2026-06-20', '   '));
  });
  test('vencimento inválido dá erro', () => {
    const { state, ana } = cenario();
    assert.throws(() => cob(state, ana.id, 100, '2026-13-01'));
    assert.throws(() => cob(state, ana.id, 100, '2026-02-30'));
    assert.throws(() => cob(state, ana.id, 100, 'amanha'));
    assert.throws(() => cob(state, ana.id, 100, ''));
  });
});

describe('registrarPagamento', () => {
  test('pagamento parcial', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 200, '2026-06-20');
    const p = registrarPagamento(state, c.id, { valor: 50, data: HOJE, forma: 'pix' });
    assert.equal(p.valor, 50);
    assert.equal(p.data, HOJE);
    assert.equal(p.forma, 'pix');
    assert.ok(p.id);
    assert.equal(c.pagamentos.length, 1);
    assert.equal(saldoCobranca(c), 150);
    assert.equal(statusCobranca(c, HOJE), 'aberto');
  });
  test('quitação total', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 200, '2026-06-20');
    registrarPagamento(state, c.id, { valor: 50, data: HOJE, forma: 'pix' });
    registrarPagamento(state, c.id, { valor: 150, data: HOJE, forma: 'dinheiro' });
    assert.equal(saldoCobranca(c), 0);
    assert.equal(statusCobranca(c, HOJE), 'pago');
  });
  test('acima do saldo dá erro e não registra', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-06-20');
    assert.throws(() => registrarPagamento(state, c.id, { valor: 100.5, data: HOJE, forma: 'pix' }));
    registrarPagamento(state, c.id, { valor: 60, data: HOJE, forma: 'pix' });
    assert.throws(() => registrarPagamento(state, c.id, { valor: 40.5, data: HOJE, forma: 'pix' }));
    assert.equal(c.pagamentos.length, 1);
    assert.equal(saldoCobranca(c), 40);
  });
  test('forma inválida dá erro', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-06-20');
    assert.throws(() => registrarPagamento(state, c.id, { valor: 10, data: HOJE, forma: 'cheque' }));
    assert.throws(() => registrarPagamento(state, c.id, { valor: 10, data: HOJE }));
    assert.equal(c.pagamentos.length, 0);
  });
  test('todas as formas válidas são aceitas', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-06-20');
    for (const forma of FORMAS_PAGAMENTO) {
      registrarPagamento(state, c.id, { valor: 1, data: HOJE, forma });
    }
    assert.equal(c.pagamentos.length, FORMAS_PAGAMENTO.length);
  });
  test('valor <= 0 dá erro', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-06-20');
    assert.throws(() => registrarPagamento(state, c.id, { valor: 0, data: HOJE, forma: 'pix' }));
    assert.throws(() => registrarPagamento(state, c.id, { valor: -5, data: HOJE, forma: 'pix' }));
    assert.equal(c.pagamentos.length, 0);
  });
  test('data inválida e cobrança inexistente dão erro', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-06-20');
    assert.throws(() => registrarPagamento(state, c.id, { valor: 10, data: '2026-99-99', forma: 'pix' }));
    assert.throws(() => registrarPagamento(state, 'x', { valor: 10, data: HOJE, forma: 'pix' }));
  });
});

describe('saldoCobranca', () => {
  test('sem pagamentos é o valor total', () => {
    const { state, ana } = cenario();
    assert.equal(saldoCobranca(cob(state, ana.id, 99.9, '2026-06-20')), 99.9);
  });
  test('arredonda centavos (sem erro de ponto flutuante)', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 0.3, '2026-06-20');
    registrarPagamento(state, c.id, { valor: 0.1, data: HOJE, forma: 'pix' });
    assert.equal(saldoCobranca(c), 0.2);
    const d = cob(state, ana.id, 100.1, '2026-06-20');
    registrarPagamento(state, d.id, { valor: 33.33, data: HOJE, forma: 'pix' });
    registrarPagamento(state, d.id, { valor: 33.33, data: HOJE, forma: 'pix' });
    assert.equal(saldoCobranca(d), 33.44);
  });
  test('quitar com centavos fecha em zero', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 0.3, '2026-06-20');
    registrarPagamento(state, c.id, { valor: 0.1, data: HOJE, forma: 'pix' });
    registrarPagamento(state, c.id, { valor: 0.2, data: HOJE, forma: 'pix' });
    assert.equal(saldoCobranca(c), 0);
    assert.equal(statusCobranca(c, HOJE), 'pago');
  });
});

describe('statusCobranca', () => {
  test('atrasado quando vencimento < hoje', () => {
    const { state, ana } = cenario();
    assert.equal(statusCobranca(cob(state, ana.id, 100, '2026-06-14'), HOJE), 'atrasado');
  });
  test('aberto quando vencimento == hoje', () => {
    const { state, ana } = cenario();
    assert.equal(statusCobranca(cob(state, ana.id, 100, HOJE), HOJE), 'aberto');
  });
  test('aberto quando vencimento futuro', () => {
    const { state, ana } = cenario();
    assert.equal(statusCobranca(cob(state, ana.id, 100, '2026-06-16'), HOJE), 'aberto');
  });
  test('pago mesmo com vencimento passado', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-01-01');
    registrarPagamento(state, c.id, { valor: 100, data: HOJE, forma: 'boleto' });
    assert.equal(statusCobranca(c, HOJE), 'pago');
  });
  test('parcialmente paga e vencida continua atrasada', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-01-01');
    registrarPagamento(state, c.id, { valor: 30, data: HOJE, forma: 'pix' });
    assert.equal(statusCobranca(c, HOJE), 'atrasado');
  });
  test('comparação entre meses/anos diferentes', () => {
    const { state, ana } = cenario();
    assert.equal(statusCobranca(cob(state, ana.id, 10, '2025-12-31'), '2026-01-01'), 'atrasado');
    assert.equal(statusCobranca(cob(state, ana.id, 10, '2026-01-01'), '2025-12-31'), 'aberto');
  });
});

describe('situacaoPaciente', () => {
  test('sem cobranças: em_dia e zeros', () => {
    const { state, ana } = cenario();
    const s = situacaoPaciente(state, ana.id, HOJE);
    assert.equal(s.status, 'em_dia');
    assert.equal(s.totalAberto, 0);
    assert.equal(s.totalAtrasado, 0);
    assert.equal(qtd(s.cobrancasAtrasadas), 0);
  });
  test('só aberta: em_dia, totalAberto > 0, totalAtrasado 0', () => {
    const { state, ana } = cenario();
    cob(state, ana.id, 120.5, '2026-07-01');
    const s = situacaoPaciente(state, ana.id, HOJE);
    assert.equal(s.status, 'em_dia');
    assert.equal(s.totalAberto, 120.5);
    assert.equal(s.totalAtrasado, 0);
    assert.equal(qtd(s.cobrancasAtrasadas), 0);
  });
  test('aberta + atrasada: pendente, totais corretos', () => {
    const { state, ana } = cenario();
    cob(state, ana.id, 100, '2026-07-01');
    const atrasada = cob(state, ana.id, 80.25, '2026-06-01');
    const s = situacaoPaciente(state, ana.id, HOJE);
    assert.equal(s.status, 'pendente');
    assert.equal(s.totalAberto, 180.25);
    assert.equal(s.totalAtrasado, 80.25);
    assert.equal(qtd(s.cobrancasAtrasadas), 1);
    void atrasada;
  });
  test('usa saldo (pagamento parcial reduz totais)', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-06-01');
    registrarPagamento(state, c.id, { valor: 40, data: HOJE, forma: 'pix' });
    const s = situacaoPaciente(state, ana.id, HOJE);
    assert.equal(s.status, 'pendente');
    assert.equal(s.totalAberto, 60);
    assert.equal(s.totalAtrasado, 60);
  });
  test('cobrança paga não conta', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-06-01');
    registrarPagamento(state, c.id, { valor: 100, data: HOJE, forma: 'pix' });
    const s = situacaoPaciente(state, ana.id, HOJE);
    assert.equal(s.status, 'em_dia');
    assert.equal(s.totalAberto, 0);
    assert.equal(qtd(s.cobrancasAtrasadas), 0);
  });
  test('ignora cobranças de outros pacientes', () => {
    const { state, ana } = cenario();
    const bia = addPaciente(state, { nome: 'Bia Lima' });
    cob(state, bia.id, 500, '2026-01-01');
    const s = situacaoPaciente(state, ana.id, HOJE);
    assert.equal(s.status, 'em_dia');
    assert.equal(s.totalAberto, 0);
  });
  test('várias atrasadas somam com centavos', () => {
    const { state, ana } = cenario();
    cob(state, ana.id, 0.1, '2026-06-01');
    cob(state, ana.id, 0.2, '2026-06-02');
    const s = situacaoPaciente(state, ana.id, HOJE);
    assert.equal(s.totalAtrasado, 0.3);
    assert.equal(qtd(s.cobrancasAtrasadas), 2);
  });
});

describe('painelPagamentos', () => {
  test('estado vazio', () => {
    const p = painelPagamentos(createState(), HOJE);
    assert.deepEqual(p.emDia, []);
    assert.deepEqual(p.pendentes, []);
  });
  test('paciente sem cobrança fica em emDia', () => {
    const { state, ana } = cenario();
    const p = painelPagamentos(state, HOJE);
    assert.equal(p.emDia.length, 1);
    assert.equal(p.emDia[0].paciente.id, ana.id);
    assert.equal(p.emDia[0].status, 'em_dia');
    assert.equal(p.pendentes.length, 0);
  });
  test('emDia ordenado por nome', () => {
    const state = createState();
    addPaciente(state, { nome: 'Carlos' });
    addPaciente(state, { nome: 'Ana' });
    addPaciente(state, { nome: 'Bruno' });
    const p = painelPagamentos(state, HOJE);
    assert.deepEqual(p.emDia.map((x) => x.paciente.nome), ['Ana', 'Bruno', 'Carlos']);
  });
  test('pendentes ordenado por totalAtrasado decrescente', () => {
    const state = createState();
    const a = addPaciente(state, { nome: 'Ana' });
    const b = addPaciente(state, { nome: 'Bruno' });
    const c = addPaciente(state, { nome: 'Carlos' });
    cob(state, a.id, 100, '2026-06-01');
    cob(state, b.id, 300, '2026-06-01');
    cob(state, c.id, 200, '2026-06-01');
    const p = painelPagamentos(state, HOJE);
    assert.deepEqual(p.pendentes.map((x) => x.paciente.nome), ['Bruno', 'Carlos', 'Ana']);
    assert.deepEqual(p.pendentes.map((x) => x.totalAtrasado), [300, 200, 100]);
    assert.equal(p.emDia.length, 0);
  });
  test('separa em dia e pendentes; item traz campos da situação', () => {
    const state = createState();
    const a = addPaciente(state, { nome: 'Ana' });
    const b = addPaciente(state, { nome: 'Bruno' });
    const c = addPaciente(state, { nome: 'Carlos' });
    cob(state, a.id, 100, '2026-06-01');      // atrasada
    cob(state, b.id, 100, '2026-07-01');      // aberta, em dia
    void c;                                    // sem cobrança
    const p = painelPagamentos(state, HOJE);
    assert.deepEqual(p.pendentes.map((x) => x.paciente.nome), ['Ana']);
    assert.deepEqual(p.emDia.map((x) => x.paciente.nome), ['Bruno', 'Carlos']);
    assert.equal(p.pendentes[0].status, 'pendente');
    assert.equal(p.pendentes[0].totalAtrasado, 100);
    assert.equal(qtd(p.pendentes[0].cobrancasAtrasadas), 1);
    assert.equal(p.emDia[0].totalAberto, 100);
    assert.equal(p.emDia[0].totalAtrasado, 0);
  });
  test('quitar a dívida move o paciente de pendentes para emDia', () => {
    const { state, ana } = cenario();
    const c = cob(state, ana.id, 100, '2026-06-01');
    let p = painelPagamentos(state, HOJE);
    assert.equal(p.pendentes.length, 1);
    assert.equal(p.emDia.length, 0);
    registrarPagamento(state, c.id, { valor: 40, data: HOJE, forma: 'pix' });
    p = painelPagamentos(state, HOJE);
    assert.equal(p.pendentes.length, 1);
    assert.equal(p.pendentes[0].totalAtrasado, 60);
    registrarPagamento(state, c.id, { valor: 60, data: HOJE, forma: 'pix' });
    p = painelPagamentos(state, HOJE);
    assert.equal(p.pendentes.length, 0);
    assert.equal(p.emDia.length, 1);
    assert.equal(p.emDia[0].paciente.id, ana.id);
    assert.equal(p.emDia[0].totalAberto, 0);
  });
  test('mudar "hoje" muda a classificação (vencimento passa a atrasar)', () => {
    const { state, ana } = cenario();
    cob(state, ana.id, 100, '2026-06-20');
    assert.equal(painelPagamentos(state, '2026-06-20').pendentes.length, 0);
    assert.equal(painelPagamentos(state, '2026-06-21').pendentes.length, 1);
  });
});
