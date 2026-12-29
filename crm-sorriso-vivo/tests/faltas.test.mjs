import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, addPaciente, addProfissional, addAgendamento,
  alterarStatusAgendamento, registrarFalta, faltasDoPaciente, resumoFaltas,
  registrarFaltaFuncionario, listarFaltasFuncionarios,
} from '../js/core.js';

function base() {
  const s = createState();
  const p1 = addPaciente(s, { nome: 'Ana Souza' });
  const p2 = addPaciente(s, { nome: 'Bruno Lima' });
  const p3 = addPaciente(s, { nome: 'Carla Dias' });
  const d1 = addProfissional(s, { nome: 'Dra. Marta', funcao: 'dentista' });
  const d2 = addProfissional(s, { nome: 'Rita Recep', funcao: 'recepcionista' });
  return { s, p1, p2, p3, d1, d2 };
}
function ag(s, p, d, data, hora, extra = {}) {
  return addAgendamento(s, { pacienteId: p.id, profissionalId: d.id, data, hora, ...extra });
}

test('registrarFalta: padrao injustificada, motivo vazio', () => {
  const { s, p1, d1 } = base();
  const a = ag(s, p1, d1, '2026-12-10', '09:00');
  const r = registrarFalta(s, a.id);
  assert.equal(r.status, 'falta');
  assert.deepEqual(r.falta, { justificada: false, motivo: '' });
  assert.equal(s.agendamentos.find(x => x.id === a.id).status, 'falta');
});

test('registrarFalta: justificada com motivo', () => {
  const { s, p1, d1 } = base();
  const a = ag(s, p1, d1, '2026-12-10', '09:00');
  const r = registrarFalta(s, a.id, { justificada: true, motivo: 'Doente' });
  assert.equal(r.status, 'falta');
  assert.deepEqual(r.falta, { justificada: true, motivo: 'Doente' });
});

test('registrarFalta: aceita agendamento confirmado', () => {
  const { s, p1, d1 } = base();
  const a = ag(s, p1, d1, '2026-12-10', '09:00');
  alterarStatusAgendamento(s, a.id, 'confirmado');
  assert.equal(registrarFalta(s, a.id).status, 'falta');
});

test('registrarFalta: bloqueia cancelado', () => {
  const { s, p1, d1 } = base();
  const a = ag(s, p1, d1, '2026-12-10', '09:00');
  alterarStatusAgendamento(s, a.id, 'cancelado');
  assert.throws(() => registrarFalta(s, a.id));
  assert.equal(a.status, 'cancelado');
});

test('registrarFalta: bloqueia concluido', () => {
  const { s, p1, d1 } = base();
  const a = ag(s, p1, d1, '2026-12-10', '09:00');
  alterarStatusAgendamento(s, a.id, 'concluido');
  assert.throws(() => registrarFalta(s, a.id));
  assert.equal(a.status, 'concluido');
});

test('registrarFalta: id inexistente', () => {
  const { s } = base();
  assert.throws(() => registrarFalta(s, 'nao-existe'));
});

test('falta libera o horario para novo agendamento', () => {
  const { s, p1, p2, d1 } = base();
  const a = ag(s, p1, d1, '2026-12-10', '09:00', { duracaoMin: 60 });
  assert.throws(() => ag(s, p2, d1, '2026-12-10', '09:30'));
  registrarFalta(s, a.id);
  const novo = ag(s, p2, d1, '2026-12-10', '09:30');
  assert.equal(novo.status, 'agendado');
});

test('faltasDoPaciente: so faltas do paciente', () => {
  const { s, p1, p2, d1 } = base();
  const a1 = ag(s, p1, d1, '2026-12-10', '09:00');
  const a2 = ag(s, p1, d1, '2026-12-11', '09:00');
  ag(s, p1, d1, '2026-12-12', '09:00');
  const b1 = ag(s, p2, d1, '2026-12-10', '10:00');
  registrarFalta(s, a1.id);
  registrarFalta(s, a2.id);
  registrarFalta(s, b1.id);
  const f = faltasDoPaciente(s, p1.id);
  assert.equal(f.length, 2);
  assert.deepEqual(f.map(x => x.id).sort(), [a1.id, a2.id].sort());
  assert.ok(f.every(x => x.status === 'falta' && x.pacienteId === p1.id));
  assert.deepEqual(faltasDoPaciente(s, p2.id).map(x => x.id), [b1.id]);
  assert.deepEqual(faltasDoPaciente(s, 'outro'), []);
});

test('resumoFaltas: sem dados -> zeros e taxa 0', () => {
  const { s } = base();
  const r = resumoFaltas(s, { inicio: '2026-01-01', fim: '2026-12-31' });
  assert.equal(r.total, 0);
  assert.equal(r.justificadas, 0);
  assert.equal(r.injustificadas, 0);
  assert.equal(r.taxa, 0);
  assert.deepEqual(r.porPaciente, []);
});

test('resumoFaltas: total, justificadas, injustificadas e taxa', () => {
  const { s, p1, p2, d1 } = base();
  const f1 = ag(s, p1, d1, '2026-12-10', '08:00');
  const f2 = ag(s, p1, d1, '2026-12-10', '09:00');
  const f3 = ag(s, p2, d1, '2026-12-10', '10:00');
  const c1 = ag(s, p2, d1, '2026-12-10', '11:00');
  const c2 = ag(s, p2, d1, '2026-12-10', '12:00');
  ag(s, p2, d1, '2026-12-10', '13:00'); // agendado: fora do divisor
  const x = ag(s, p2, d1, '2026-12-10', '14:00');
  alterarStatusAgendamento(s, x.id, 'cancelado'); // fora do divisor
  registrarFalta(s, f1.id, { justificada: true, motivo: 'x' });
  registrarFalta(s, f2.id);
  registrarFalta(s, f3.id);
  alterarStatusAgendamento(s, c1.id, 'concluido');
  alterarStatusAgendamento(s, c2.id, 'concluido');
  const r = resumoFaltas(s, { inicio: '2026-12-01', fim: '2026-12-31' });
  assert.equal(r.total, 3);
  assert.equal(r.justificadas, 1);
  assert.equal(r.injustificadas, 2);
  assert.equal(r.taxa, 3 / 5);
});

test('resumoFaltas: taxa 0 com divisor 0 (so agendados)', () => {
  const { s, p1, d1 } = base();
  ag(s, p1, d1, '2026-12-10', '08:00');
  const r = resumoFaltas(s, { inicio: '2026-12-01', fim: '2026-12-31' });
  assert.equal(r.taxa, 0);
  assert.equal(r.total, 0);
});

test('resumoFaltas: taxa 1 quando so ha faltas, sem arredondar', () => {
  const { s, p1, d1 } = base();
  registrarFalta(s, ag(s, p1, d1, '2026-12-10', '08:00').id);
  assert.equal(resumoFaltas(s, { inicio: '2026-12-10', fim: '2026-12-10' }).taxa, 1);
  const a = ag(s, p1, d1, '2026-12-10', '09:00');
  const b = ag(s, p1, d1, '2026-12-10', '10:00');
  registrarFalta(s, a.id);
  alterarStatusAgendamento(s, b.id, 'concluido');
  // 2 faltas / 3 => nao arredondado
  assert.equal(resumoFaltas(s, { inicio: '2026-12-10', fim: '2026-12-10' }).taxa, 2 / 3);
});

test('resumoFaltas: periodo inclusivo nas duas pontas e exclui fora', () => {
  const { s, p1, d1 } = base();
  for (const [i, data] of ['2026-11-30', '2026-12-01', '2026-12-15', '2026-12-31', '2027-01-01'].entries()) {
    registrarFalta(s, ag(s, p1, d1, data, '08:00').id);
  }
  const r = resumoFaltas(s, { inicio: '2026-12-01', fim: '2026-12-31' });
  assert.equal(r.total, 3);
  assert.equal(r.taxa, 1);
  const um = resumoFaltas(s, { inicio: '2026-12-15', fim: '2026-12-15' });
  assert.equal(um.total, 1);
});

test('resumoFaltas: porPaciente so quem faltou, ordenado por total desc', () => {
  const { s, p1, p2, p3, d1 } = base();
  let h = 8;
  const hora = () => String(h++).padStart(2, '0') + ':00';
  for (let i = 0; i < 1; i++) registrarFalta(s, ag(s, p1, d1, '2026-12-10', hora()).id);
  for (let i = 0; i < 3; i++) registrarFalta(s, ag(s, p2, d1, '2026-12-10', hora()).id);
  ag(s, p3, d1, '2026-12-10', hora()); // sem falta
  const r = resumoFaltas(s, { inicio: '2026-12-01', fim: '2026-12-31' });
  assert.equal(r.porPaciente.length, 2);
  assert.deepEqual(r.porPaciente[0], { pacienteId: p2.id, nome: 'Bruno Lima', total: 3 });
  assert.deepEqual(r.porPaciente[1], { pacienteId: p1.id, nome: 'Ana Souza', total: 1 });
});

test('registrarFaltaFuncionario: cria registro com padroes', () => {
  const { s, d2 } = base();
  const r = registrarFaltaFuncionario(s, { profissionalId: d2.id, data: '2026-12-05' });
  assert.equal(typeof r.id, 'string');
  assert.ok(r.id.length > 0);
  assert.equal(r.profissionalId, d2.id);
  assert.equal(r.data, '2026-12-05');
  assert.equal(r.justificada, false);
  assert.equal(r.motivo, '');
  assert.equal(s.faltasFuncionarios.length, 1);
});

test('registrarFaltaFuncionario: justificada com motivo e ids unicos', () => {
  const { s, d2 } = base();
  const a = registrarFaltaFuncionario(s, { profissionalId: d2.id, data: '2026-12-05', justificada: true, motivo: 'Atestado' });
  const b = registrarFaltaFuncionario(s, { profissionalId: d2.id, data: '2026-12-06' });
  assert.equal(a.justificada, true);
  assert.equal(a.motivo, 'Atestado');
  assert.notEqual(a.id, b.id);
});

test('registrarFaltaFuncionario: validacoes', () => {
  const { s, d2 } = base();
  assert.throws(() => registrarFaltaFuncionario(s, { profissionalId: 'nao-existe', data: '2026-12-05' }));
  assert.throws(() => registrarFaltaFuncionario(s, { data: '2026-12-05' }));
  assert.throws(() => registrarFaltaFuncionario(s, { profissionalId: d2.id, data: '2026-13-01' }));
  assert.throws(() => registrarFaltaFuncionario(s, { profissionalId: d2.id, data: 'abc' }));
  assert.throws(() => registrarFaltaFuncionario(s, { profissionalId: d2.id }));
  assert.equal(s.faltasFuncionarios.length, 0);
});

test('listarFaltasFuncionarios: ordem decrescente por data e filtro', () => {
  const { s, d1, d2 } = base();
  registrarFaltaFuncionario(s, { profissionalId: d2.id, data: '2026-12-05' });
  registrarFaltaFuncionario(s, { profissionalId: d1.id, data: '2026-12-20' });
  registrarFaltaFuncionario(s, { profissionalId: d2.id, data: '2026-12-12' });
  const todas = listarFaltasFuncionarios(s);
  assert.deepEqual(todas.map(x => x.data), ['2026-12-20', '2026-12-12', '2026-12-05']);
  const so = listarFaltasFuncionarios(s, { profissionalId: d2.id });
  assert.deepEqual(so.map(x => x.data), ['2026-12-12', '2026-12-05']);
  assert.ok(so.every(x => x.profissionalId === d2.id));
  assert.deepEqual(listarFaltasFuncionarios(s, { profissionalId: 'x' }), []);
});
