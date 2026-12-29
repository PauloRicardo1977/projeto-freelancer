import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, addPaciente, addCobranca, registrarPagamento,
  inicioSemana, addDias, faturamentoDia, faturamentoSemana, faturamentoMes,
  serieDiaria, serieSemanal, serieMensal,
} from '../js/core.js';

function novoEstado() {
  const state = createState();
  const p = addPaciente(state, { nome: 'Maria Teste' });
  return { state, p };
}
function pagar(state, p, { valor, vencimento = '2026-01-01', data, forma = 'pix', total }) {
  const c = addCobranca(state, {
    pacienteId: p.id, descricao: 'Tratamento', valor: total ?? valor, vencimento,
  });
  registrarPagamento(state, c.id, { valor, data, forma });
  return c;
}

// ---------- inicioSemana ----------
test('inicioSemana: segunda retorna ela mesma', () => {
  assert.equal(inicioSemana('2026-12-28'), '2026-12-28');
});
test('inicioSemana: meio da semana volta para a segunda', () => {
  assert.equal(inicioSemana('2026-12-29'), '2026-12-28'); // terça
  assert.equal(inicioSemana('2027-01-01'), '2026-12-28'); // sexta, virada de ano
});
test('inicioSemana: domingo pertence à semana que começou na segunda anterior', () => {
  assert.equal(inicioSemana('2026-12-27'), '2026-12-21');
  assert.equal(inicioSemana('2027-01-03'), '2026-12-28');
});
test('inicioSemana: virada de mês', () => {
  assert.equal(inicioSemana('2026-11-01'), '2026-10-26'); // domingo
});

// ---------- addDias ----------
test('addDias: positivo, zero e negativo', () => {
  assert.equal(addDias('2026-12-28', 0), '2026-12-28');
  assert.equal(addDias('2026-12-28', 3), '2026-12-31');
  assert.equal(addDias('2026-12-28', -3), '2026-12-25');
});
test('addDias: virada de mês e de ano', () => {
  assert.equal(addDias('2026-12-31', 1), '2027-01-01');
  assert.equal(addDias('2027-01-01', -1), '2026-12-31');
  assert.equal(addDias('2026-10-31', 1), '2026-11-01');
  assert.equal(addDias('2026-03-01', -1), '2026-02-28');
});
test('addDias: ano bissexto', () => {
  assert.equal(addDias('2028-02-28', 1), '2028-02-29');
  assert.equal(addDias('2028-02-28', 2), '2028-03-01');
  assert.equal(addDias('2027-02-28', 1), '2027-03-01');
});

// ---------- faturamentoDia ----------
test('faturamentoDia: sem pagamentos é 0', () => {
  const { state } = novoEstado();
  assert.equal(faturamentoDia(state, '2026-12-29'), 0);
});
test('faturamentoDia: soma pagamentos do dia e ignora outros dias', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 100, data: '2026-12-29' });
  pagar(state, p, { valor: 50.5, data: '2026-12-29', forma: 'dinheiro' });
  pagar(state, p, { valor: 70, data: '2026-12-30' });
  assert.equal(faturamentoDia(state, '2026-12-29'), 150.5);
  assert.equal(faturamentoDia(state, '2026-12-30'), 70);
  assert.equal(faturamentoDia(state, '2026-12-28'), 0);
});
test('faturamentoDia: parcial conta no dia do pagamento, não no vencimento', () => {
  const { state, p } = novoEstado();
  const c = addCobranca(state, {
    pacienteId: p.id, descricao: 'Implante', valor: 1000, vencimento: '2026-12-10',
  });
  registrarPagamento(state, c.id, { valor: 300, data: '2026-12-12', forma: 'pix' });
  registrarPagamento(state, c.id, { valor: 200, data: '2026-12-20', forma: 'boleto' });
  assert.equal(faturamentoDia(state, '2026-12-10'), 0);
  assert.equal(faturamentoDia(state, '2026-12-12'), 300);
  assert.equal(faturamentoDia(state, '2026-12-20'), 200);
});
test('faturamentoDia: arredonda a centavos (0.1 + 0.2)', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 0.1, data: '2026-12-29' });
  pagar(state, p, { valor: 0.2, data: '2026-12-29' });
  assert.equal(faturamentoDia(state, '2026-12-29'), 0.3);
});

// ---------- faturamentoSemana ----------
test('faturamentoSemana: segunda a domingo, qualquer dia da semana dá o mesmo total', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 10, data: '2026-12-27' }); // domingo da semana anterior
  pagar(state, p, { valor: 20, data: '2026-12-28' }); // segunda
  pagar(state, p, { valor: 30, data: '2027-01-03' }); // domingo (fim)
  pagar(state, p, { valor: 40, data: '2027-01-04' }); // segunda seguinte
  for (const d of ['2026-12-28', '2026-12-31', '2027-01-03']) {
    assert.equal(faturamentoSemana(state, d), 50, d);
  }
  assert.equal(faturamentoSemana(state, '2026-12-27'), 10);
  assert.equal(faturamentoSemana(state, '2027-01-04'), 40);
});
test('faturamentoSemana: parciais em dias diferentes e arredondamento', () => {
  const { state, p } = novoEstado();
  const c = addCobranca(state, {
    pacienteId: p.id, descricao: 'Canal', valor: 0.3, vencimento: '2026-12-01',
  });
  registrarPagamento(state, c.id, { valor: 0.1, data: '2026-12-29', forma: 'pix' });
  registrarPagamento(state, c.id, { valor: 0.2, data: '2026-12-31', forma: 'pix' });
  assert.equal(faturamentoSemana(state, '2026-12-30'), 0.3);
});

// ---------- faturamentoMes ----------
test('faturamentoMes: soma só o mês pedido (fronteiras incluídas)', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 100, data: '2026-11-30' });
  pagar(state, p, { valor: 200, data: '2026-12-01' });
  pagar(state, p, { valor: 300, data: '2026-12-31' });
  pagar(state, p, { valor: 400, data: '2027-01-01' });
  assert.equal(faturamentoMes(state, 2026, 12), 500);
  assert.equal(faturamentoMes(state, 2026, 11), 100);
  assert.equal(faturamentoMes(state, 2027, 1), 400);
  assert.equal(faturamentoMes(state, 2026, 10), 0);
});
test('faturamentoMes: ano diferente não se mistura e fevereiro bissexto', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 10, data: '2027-12-15' });
  pagar(state, p, { valor: 20, data: '2028-02-29' });
  pagar(state, p, { valor: 5, data: '2028-03-01' });
  assert.equal(faturamentoMes(state, 2026, 12), 0);
  assert.equal(faturamentoMes(state, 2027, 12), 10);
  assert.equal(faturamentoMes(state, 2028, 2), 20);
});
test('faturamentoMes: pagamento parcial conta no mês do pagamento', () => {
  const { state, p } = novoEstado();
  const c = addCobranca(state, {
    pacienteId: p.id, descricao: 'Aparelho', valor: 900, vencimento: '2026-11-10',
  });
  registrarPagamento(state, c.id, { valor: 450, data: '2026-11-10', forma: 'pix' });
  registrarPagamento(state, c.id, { valor: 450, data: '2026-12-10', forma: 'pix' });
  assert.equal(faturamentoMes(state, 2026, 11), 450);
  assert.equal(faturamentoMes(state, 2026, 12), 450);
});
test('faturamentoMes: arredonda a centavos', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 0.1, data: '2026-12-02' });
  pagar(state, p, { valor: 0.2, data: '2026-12-03' });
  assert.equal(faturamentoMes(state, 2026, 12), 0.3);
});

// ---------- serieDiaria ----------
test('serieDiaria: inclusiva, um item por dia, com zeros', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 100, data: '2026-12-30' });
  pagar(state, p, { valor: 25, data: '2027-01-02' });
  const s = serieDiaria(state, '2026-12-29', '2027-01-02');
  assert.deepEqual(s, [
    { data: '2026-12-29', total: 0 },
    { data: '2026-12-30', total: 100 },
    { data: '2026-12-31', total: 0 },
    { data: '2027-01-01', total: 0 },
    { data: '2027-01-02', total: 25 },
  ]);
});
test('serieDiaria: inicio igual a fim devolve 1 item', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 12.34, data: '2026-12-29' });
  assert.deepEqual(serieDiaria(state, '2026-12-29', '2026-12-29'), [
    { data: '2026-12-29', total: 12.34 },
  ]);
});
test('serieDiaria: atravessa fevereiro bissexto', () => {
  const { state } = novoEstado();
  const s = serieDiaria(state, '2028-02-28', '2028-03-01');
  assert.deepEqual(s.map((x) => x.data), ['2028-02-28', '2028-02-29', '2028-03-01']);
  assert.ok(s.every((x) => x.total === 0));
});

// ---------- serieSemanal ----------
test('serieSemanal: n semanas, antiga -> nova, segunda a domingo', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 10, data: '2026-12-28' });
  pagar(state, p, { valor: 20, data: '2027-01-03' });
  pagar(state, p, { valor: 30, data: '2027-01-12' });
  const s = serieSemanal(state, '2027-01-15', 3);
  assert.deepEqual(s, [
    { inicio: '2026-12-28', fim: '2027-01-03', total: 30 },
    { inicio: '2027-01-04', fim: '2027-01-10', total: 0 },
    { inicio: '2027-01-11', fim: '2027-01-17', total: 30 },
  ]);
});
test('serieSemanal: n=1 é a semana de dataRef; dataRef domingo fica na semana certa', () => {
  const { state } = novoEstado();
  assert.deepEqual(serieSemanal(state, '2027-01-03', 1), [
    { inicio: '2026-12-28', fim: '2027-01-03', total: 0 },
  ]);
});

// ---------- serieMensal ----------
test('serieMensal: atravessa virada de ano (2027-01-15, n=3)', () => {
  const { state, p } = novoEstado();
  pagar(state, p, { valor: 100, data: '2026-11-05' });
  pagar(state, p, { valor: 200, data: '2026-12-31' });
  pagar(state, p, { valor: 300, data: '2027-01-01' });
  pagar(state, p, { valor: 999, data: '2027-02-01' });
  const s = serieMensal(state, '2027-01-15', 3);
  assert.deepEqual(s, [
    { ano: 2026, mes: 11, total: 100 },
    { ano: 2026, mes: 12, total: 200 },
    { ano: 2027, mes: 1, total: 300 },
  ]);
});
test('serieMensal: n=1 e 12 meses', () => {
  const { state } = novoEstado();
  assert.deepEqual(serieMensal(state, '2026-12-29', 1), [{ ano: 2026, mes: 12, total: 0 }]);
  const s = serieMensal(state, '2026-12-29', 12);
  assert.equal(s.length, 12);
  assert.deepEqual(s[0], { ano: 2026, mes: 1, total: 0 });
  assert.deepEqual(s[11], { ano: 2026, mes: 12, total: 0 });
});

// ---------- erros ----------
// O contrato (seção 6) não define validação de datas; só testamos entrada claramente não-data.
test('entrada que não é data lança erro', () => {
  assert.throws(() => inicioSemana('lixo'));
  assert.throws(() => addDias('lixo', 1));
});
