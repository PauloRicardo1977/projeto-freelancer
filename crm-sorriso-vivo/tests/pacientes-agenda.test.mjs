import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, addPaciente, updatePaciente, removePaciente, buscarPacientes, getPaciente,
  addProfissional, desativarProfissional,
  STATUS_AGENDAMENTO, addAgendamento, updateAgendamento, alterarStatusAgendamento,
  agendaDoDia, agendaDoProfissional, agendaDoPaciente,
  addCobranca, registrarPagamento,
} from '../js/core.js';

function base() {
  const s = createState();
  const p = addPaciente(s, { nome: 'João da Silva' });
  const d = addProfissional(s, { nome: 'Dra. Ana', funcao: 'dentista' });
  return { s, p, d };
}
const ag = (s, p, d, extra = {}) =>
  addAgendamento(s, { pacienteId: p.id, profissionalId: d.id, data: '2026-02-10', hora: '09:00', ...extra });

describe('Estado', () => {
  test('createState retorna estrutura vazia', () => {
    assert.deepEqual(createState(), {
      pacientes: [], profissionais: [], agendamentos: [], cobrancas: [], faltasFuncionarios: [],
    });
  });
});

describe('Pacientes', () => {
  test('addPaciente cria com campos completos e opcionais vazios', () => {
    const s = createState();
    const p = addPaciente(s, { nome: '  Maria Souza  ' });
    assert.equal(typeof p.id, 'string');
    assert.ok(p.id.length > 0);
    assert.equal(p.nome, 'Maria Souza');
    for (const k of ['telefone', 'email', 'dataNascimento', 'observacoes']) assert.equal(p[k], '');
    assert.ok('criadoEm' in p);
    assert.equal(s.pacientes.length, 1);
    assert.equal(getPaciente(s, p.id).nome, 'Maria Souza');
  });

  test('addPaciente guarda campos informados', () => {
    const s = createState();
    const p = addPaciente(s, { nome: 'Carlos', telefone: '11999990000', email: 'c@x.com', dataNascimento: '1990-05-01', observacoes: 'alergia' });
    assert.equal(p.telefone, '11999990000');
    assert.equal(p.email, 'c@x.com');
    assert.equal(p.dataNascimento, '1990-05-01');
    assert.equal(p.observacoes, 'alergia');
  });

  test('ids são únicos', () => {
    const s = createState();
    const a = addPaciente(s, { nome: 'Aa' });
    const b = addPaciente(s, { nome: 'Bb' });
    assert.notEqual(a.id, b.id);
  });

  test('addPaciente valida nome e email', () => {
    const s = createState();
    assert.throws(() => addPaciente(s, {}));
    assert.throws(() => addPaciente(s, { nome: '' }));
    assert.throws(() => addPaciente(s, { nome: '   ' }));
    assert.throws(() => addPaciente(s, { nome: 'A' }));
    assert.throws(() => addPaciente(s, { nome: ' A ' }));
    assert.throws(() => addPaciente(s, { nome: 'Ana', email: 'semarroba' }));
    assert.equal(s.pacientes.length, 0);
    assert.doesNotThrow(() => addPaciente(s, { nome: 'Ab' }));
  });

  test('getPaciente inexistente retorna null', () => {
    assert.equal(getPaciente(createState(), 'nada'), null);
  });

  test('updatePaciente altera, mantém id e valida', () => {
    const s = createState();
    const p = addPaciente(s, { nome: 'Pedro', telefone: '1' });
    const r = updatePaciente(s, p.id, { nome: 'Pedro Alves', email: 'p@x.com', id: 'outro' });
    assert.equal(r.id, p.id);
    assert.equal(r.nome, 'Pedro Alves');
    assert.equal(r.email, 'p@x.com');
    assert.equal(r.telefone, '1');
    assert.equal(getPaciente(s, p.id).nome, 'Pedro Alves');
    assert.throws(() => updatePaciente(s, p.id, { nome: 'X' }));
    assert.throws(() => updatePaciente(s, p.id, { email: 'invalido' }));
    assert.throws(() => updatePaciente(s, 'inexistente', { nome: 'Fulano' }));
    assert.equal(getPaciente(s, p.id).nome, 'Pedro Alves');
  });

  test('removePaciente remove e retorna true; remove agendamentos e cobranças', () => {
    const { s, p, d } = base();
    const outro = addPaciente(s, { nome: 'Outro Paciente' });
    ag(s, p, d);
    ag(s, outro, d, { hora: '10:00' });
    const c = addCobranca(s, { pacienteId: p.id, descricao: 'Limpeza', valor: 100, vencimento: '2026-03-01' });
    registrarPagamento(s, c.id, { valor: 100, data: '2026-02-10', forma: 'pix' });
    const c2 = addCobranca(s, { pacienteId: outro.id, descricao: 'X', valor: 50, vencimento: '2026-03-01' });
    assert.equal(removePaciente(s, p.id), true);
    assert.equal(getPaciente(s, p.id), null);
    assert.equal(s.agendamentos.length, 1);
    assert.equal(s.agendamentos[0].pacienteId, outro.id);
    assert.equal(s.cobrancas.length, 1);
    assert.equal(s.cobrancas[0].id, c2.id);
  });

  test('removePaciente é bloqueado por cobrança com saldo em aberto', () => {
    const { s, p, d } = base();
    ag(s, p, d);
    const c = addCobranca(s, { pacienteId: p.id, descricao: 'Canal', valor: 500, vencimento: '2026-03-01' });
    assert.throws(() => removePaciente(s, p.id));
    assert.ok(getPaciente(s, p.id));
    assert.equal(s.agendamentos.length, 1);
    assert.equal(s.cobrancas.length, 1);
    // pagamento parcial ainda bloqueia
    registrarPagamento(s, c.id, { valor: 200, data: '2026-02-10', forma: 'pix' });
    assert.throws(() => removePaciente(s, p.id));
    // quitado libera
    registrarPagamento(s, c.id, { valor: 300, data: '2026-02-11', forma: 'dinheiro' });
    assert.equal(removePaciente(s, p.id), true);
    assert.equal(getPaciente(s, p.id), null);
  });

  test('removePaciente com id inexistente não deve passar silenciosamente', () => {
    assert.throws(() => removePaciente(createState(), 'nada'));
  });

  test('buscarPacientes ignora acento e maiúscula; por nome, telefone e email', () => {
    const s = createState();
    addPaciente(s, { nome: 'João Pereira', telefone: '11988887777', email: 'joao@mail.com' });
    addPaciente(s, { nome: 'Ângela Maria', email: 'ANGELA@Mail.com' });
    addPaciente(s, { nome: 'Zeca' , telefone: '15 3333-4444' });
    assert.deepEqual(buscarPacientes(s, 'joao').map(p => p.nome), ['João Pereira']);
    assert.deepEqual(buscarPacientes(s, 'JOÃO').map(p => p.nome), ['João Pereira']);
    assert.deepEqual(buscarPacientes(s, 'angela').map(p => p.nome), ['Ângela Maria']);
    assert.deepEqual(buscarPacientes(s, 'ângela').map(p => p.nome), ['Ângela Maria']);
    assert.deepEqual(buscarPacientes(s, '8888').map(p => p.nome), ['João Pereira']);
    assert.deepEqual(buscarPacientes(s, 'mail.com').map(p => p.nome), ['Ângela Maria', 'João Pereira']);
    assert.deepEqual(buscarPacientes(s, '3333').map(p => p.nome), ['Zeca']);
    assert.deepEqual(buscarPacientes(s, 'inexistente'), []);
  });

  test('buscarPacientes com termo vazio retorna todos ordenados por nome', () => {
    const s = createState();
    addPaciente(s, { nome: 'Zélia' });
    addPaciente(s, { nome: 'Álvaro' });
    addPaciente(s, { nome: 'Bruno' });
    const esperado = ['Álvaro', 'Bruno', 'Zélia'];
    assert.deepEqual(buscarPacientes(s, '').map(p => p.nome), esperado);
    assert.deepEqual(buscarPacientes(s, '   ').map(p => p.nome), esperado);
    assert.deepEqual(buscarPacientes(s, undefined).map(p => p.nome), esperado);
  });
});

describe('Agendamento: criação e validações', () => {
  test('addAgendamento cria com padrões', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d);
    assert.equal(typeof a.id, 'string');
    assert.equal(a.pacienteId, p.id);
    assert.equal(a.profissionalId, d.id);
    assert.equal(a.data, '2026-02-10');
    assert.equal(a.hora, '09:00');
    assert.equal(a.duracaoMin, 30);
    assert.equal(a.valor, 0);
    assert.equal(a.status, 'agendado');
    assert.equal(a.falta, null);
    assert.equal(a.procedimento, '');
    assert.equal(a.observacoes, '');
    assert.equal(s.agendamentos.length, 1);
  });

  test('addAgendamento guarda campos informados', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d, { duracaoMin: 45, procedimento: 'Canal', valor: 350.5, observacoes: 'obs' });
    assert.equal(a.duracaoMin, 45);
    assert.equal(a.procedimento, 'Canal');
    assert.equal(a.valor, 350.5);
    assert.equal(a.observacoes, 'obs');
  });

  test('STATUS_AGENDAMENTO', () => {
    assert.deepEqual(STATUS_AGENDAMENTO, ['agendado', 'confirmado', 'concluido', 'falta', 'cancelado']);
  });

  test('paciente e profissional precisam existir', () => {
    const { s, p, d } = base();
    assert.throws(() => addAgendamento(s, { pacienteId: 'x', profissionalId: d.id, data: '2026-02-10', hora: '09:00' }));
    assert.throws(() => addAgendamento(s, { pacienteId: p.id, profissionalId: 'x', data: '2026-02-10', hora: '09:00' }));
    assert.throws(() => addAgendamento(s, { data: '2026-02-10', hora: '09:00' }));
    assert.equal(s.agendamentos.length, 0);
  });

  test('profissional inativo é rejeitado', () => {
    const { s, p, d } = base();
    desativarProfissional(s, d.id);
    assert.throws(() => ag(s, p, d));
    const inativo = addProfissional(s, { nome: 'Rita', funcao: 'auxiliar', ativo: false });
    assert.throws(() => ag(s, p, inativo));
    assert.equal(s.agendamentos.length, 0);
  });

  test('data inválida', () => {
    const { s, p, d } = base();
    for (const data of ['2026-13-01', '2026-02-30', '2026-00-10', '10/02/2026', '2026-2-1', '', undefined, 'abc', '2026-04-31']) {
      assert.throws(() => ag(s, p, d, { data }), `data ${data}`);
    }
    assert.equal(s.agendamentos.length, 0);
  });

  test('data bissexta válida', () => {
    const { s, p, d } = base();
    assert.doesNotThrow(() => ag(s, p, d, { data: '2028-02-29' }));
    assert.throws(() => ag(s, p, d, { data: '2027-02-29' }));
  });

  test('hora inválida', () => {
    const { s, p, d } = base();
    for (const hora of ['25:00', '24:00', '12:60', '9:00', '09:0', '0900', '', undefined, 'ab:cd', '-1:00']) {
      assert.throws(() => ag(s, p, d, { hora }), `hora ${hora}`);
    }
    assert.doesNotThrow(() => ag(s, p, d, { hora: '00:00' }));
    assert.doesNotThrow(() => ag(s, p, d, { hora: '23:59', duracaoMin: 1 }));
  });

  test('duração inválida', () => {
    const { s, p, d } = base();
    for (const duracaoMin of [0, -10, 'abc', NaN]) {
      assert.throws(() => ag(s, p, d, { duracaoMin }), `duracao ${duracaoMin}`);
    }
    assert.equal(s.agendamentos.length, 0);
  });

  test('valor inválido; zero é permitido', () => {
    const { s, p, d } = base();
    assert.throws(() => ag(s, p, d, { valor: -1 }));
    assert.throws(() => ag(s, p, d, { valor: 'abc' }));
    assert.throws(() => ag(s, p, d, { valor: NaN }));
    assert.doesNotThrow(() => ag(s, p, d, { valor: 0 }));
  });
});

describe('Agendamento: conflito de horário', () => {
  test('mesmo horário conflita', () => {
    const { s, p, d } = base();
    ag(s, p, d);
    assert.throws(() => ag(s, p, d));
    assert.equal(s.agendamentos.length, 1);
  });

  test('sobreposição parcial (início e fim) conflita', () => {
    const { s, p, d } = base();
    ag(s, p, d, { hora: '09:00', duracaoMin: 60 });
    assert.throws(() => ag(s, p, d, { hora: '09:30', duracaoMin: 30 }));
    assert.throws(() => ag(s, p, d, { hora: '08:30', duracaoMin: 45 }));
    assert.throws(() => ag(s, p, d, { hora: '08:00', duracaoMin: 180 })); // engloba
    assert.throws(() => ag(s, p, d, { hora: '09:59', duracaoMin: 5 }));
    assert.equal(s.agendamentos.length, 1);
  });

  test('encostar não é conflito (antes e depois)', () => {
    const { s, p, d } = base();
    ag(s, p, d, { hora: '09:00', duracaoMin: 30 });
    assert.doesNotThrow(() => ag(s, p, d, { hora: '09:30', duracaoMin: 30 }));
    assert.doesNotThrow(() => ag(s, p, d, { hora: '08:30', duracaoMin: 30 }));
    assert.equal(s.agendamentos.length, 3);
  });

  test('outro profissional ou outro dia não conflita', () => {
    const { s, p, d } = base();
    const d2 = addProfissional(s, { nome: 'Dr. Beto', funcao: 'dentista' });
    ag(s, p, d);
    assert.doesNotThrow(() => ag(s, p, d2));
    assert.doesNotThrow(() => ag(s, p, d, { data: '2026-02-11' }));
  });

  test('cancelado e falta não bloqueiam o horário', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d);
    alterarStatusAgendamento(s, a.id, 'cancelado');
    assert.doesNotThrow(() => ag(s, p, d));
    const b = s.agendamentos[1];
    alterarStatusAgendamento(s, b.id, 'falta');
    assert.doesNotThrow(() => ag(s, p, d));
    assert.equal(s.agendamentos.length, 3);
  });

  test('confirmado e concluido continuam bloqueando', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d);
    alterarStatusAgendamento(s, a.id, 'confirmado');
    assert.throws(() => ag(s, p, d));
    alterarStatusAgendamento(s, a.id, 'concluido');
    assert.throws(() => ag(s, p, d));
  });

  test('alterarStatusAgendamento valida status e id', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d);
    assert.throws(() => alterarStatusAgendamento(s, a.id, 'xyz'));
    assert.throws(() => alterarStatusAgendamento(s, 'nada', 'confirmado'));
    const r = alterarStatusAgendamento(s, a.id, 'confirmado');
    assert.equal(r.status, 'confirmado');
  });
});

describe('updateAgendamento', () => {
  test('altera campos e retorna o item', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d);
    const r = updateAgendamento(s, a.id, { hora: '10:00', procedimento: 'Limpeza', valor: 120, duracaoMin: 40 });
    assert.equal(r.id, a.id);
    assert.equal(r.hora, '10:00');
    assert.equal(r.procedimento, 'Limpeza');
    assert.equal(r.valor, 120);
    assert.equal(r.duracaoMin, 40);
    assert.equal(s.agendamentos[0].hora, '10:00');
  });

  test('não conflita consigo mesmo', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d);
    assert.doesNotThrow(() => updateAgendamento(s, a.id, { observacoes: 'ok' }));
    assert.doesNotThrow(() => updateAgendamento(s, a.id, { duracaoMin: 45 }));
    assert.doesNotThrow(() => updateAgendamento(s, a.id, { hora: '09:15' }));
  });

  test('revalida conflito ao mudar hora, duração, data ou profissional', () => {
    const { s, p, d } = base();
    const d2 = addProfissional(s, { nome: 'Dr. Beto', funcao: 'dentista' });
    const a = ag(s, p, d, { hora: '09:00' });
    const b = ag(s, p, d, { hora: '10:00' });
    ag(s, p, d2, { hora: '10:00' });
    assert.throws(() => updateAgendamento(s, b.id, { hora: '09:15' }));
    assert.throws(() => updateAgendamento(s, a.id, { duracaoMin: 90 }));
    assert.throws(() => updateAgendamento(s, b.id, { profissionalId: d2.id }));
    assert.equal(s.agendamentos.find(x => x.id === b.id).hora, '10:00');
    assert.equal(s.agendamentos.find(x => x.id === a.id).duracaoMin, 30);
    // mover para outro dia livre
    assert.doesNotThrow(() => updateAgendamento(s, b.id, { data: '2026-02-12', hora: '09:00' }));
    // mover para dia onde conflita
    assert.throws(() => updateAgendamento(s, b.id, { data: '2026-02-10', hora: '09:00' }));
  });

  test('revalida campos', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d);
    assert.throws(() => updateAgendamento(s, a.id, { data: '2026-13-01' }));
    assert.throws(() => updateAgendamento(s, a.id, { hora: '25:00' }));
    assert.throws(() => updateAgendamento(s, a.id, { duracaoMin: 0 }));
    assert.throws(() => updateAgendamento(s, a.id, { valor: -5 }));
    assert.throws(() => updateAgendamento(s, a.id, { pacienteId: 'x' }));
    assert.throws(() => updateAgendamento(s, a.id, { profissionalId: 'x' }));
    assert.throws(() => updateAgendamento(s, 'inexistente', { hora: '10:00' }));
    assert.equal(s.agendamentos[0].hora, '09:00');
    assert.equal(s.agendamentos[0].data, '2026-02-10');
  });

  test('mover para profissional inativo falha', () => {
    const { s, p, d } = base();
    const d2 = addProfissional(s, { nome: 'Dr. Beto', funcao: 'dentista' });
    const a = ag(s, p, d);
    desativarProfissional(s, d2.id);
    assert.throws(() => updateAgendamento(s, a.id, { profissionalId: d2.id }));
  });

  test('ocupar horário de agendamento cancelado é permitido', () => {
    const { s, p, d } = base();
    const a = ag(s, p, d, { hora: '09:00' });
    const b = ag(s, p, d, { hora: '10:00' });
    alterarStatusAgendamento(s, a.id, 'cancelado');
    assert.doesNotThrow(() => updateAgendamento(s, b.id, { hora: '09:00' }));
  });
});

describe('Consultas de agenda', () => {
  function cenario() {
    const s = createState();
    const p1 = addPaciente(s, { nome: 'Paciente Um' });
    const p2 = addPaciente(s, { nome: 'Paciente Dois' });
    const d1 = addProfissional(s, { nome: 'Dra. Ana', funcao: 'dentista' });
    const d2 = addProfissional(s, { nome: 'Dr. Beto', funcao: 'dentista' });
    const mk = (p, d, data, hora) => addAgendamento(s, { pacienteId: p.id, profissionalId: d.id, data, hora });
    const a1 = mk(p1, d1, '2026-02-10', '14:00');
    const a2 = mk(p1, d1, '2026-02-10', '08:00');
    const a3 = mk(p2, d2, '2026-02-10', '09:00');
    const a4 = mk(p2, d1, '2026-02-09', '10:00');
    const a5 = mk(p1, d1, '2026-02-12', '07:30');
    const a6 = mk(p1, d2, '2026-02-20', '08:00');
    return { s, p1, p2, d1, d2, a1, a2, a3, a4, a5, a6 };
  }
  const ids = l => l.map(x => x.id);

  test('agendaDoDia ordena por hora e filtra por profissional', () => {
    const { s, d1, a1, a2, a3 } = cenario();
    assert.deepEqual(ids(agendaDoDia(s, '2026-02-10')), [a2.id, a3.id, a1.id]);
    assert.deepEqual(ids(agendaDoDia(s, '2026-02-10', { profissionalId: d1.id })), [a2.id, a1.id]);
    assert.deepEqual(agendaDoDia(s, '2030-01-01'), []);
  });

  test('agendaDoProfissional: intervalo inclusivo, ordenado por data e hora', () => {
    const { s, d1, a1, a2, a4, a5 } = cenario();
    assert.deepEqual(ids(agendaDoProfissional(s, d1.id, '2026-02-09', '2026-02-12')), [a4.id, a2.id, a1.id, a5.id]);
    assert.deepEqual(ids(agendaDoProfissional(s, d1.id, '2026-02-10', '2026-02-10')), [a2.id, a1.id]);
    assert.deepEqual(ids(agendaDoProfissional(s, d1.id, '2026-02-11', '2026-02-11')), []);
    assert.deepEqual(agendaDoProfissional(s, 'nada', '2026-01-01', '2026-12-31'), []);
  });

  test('agendaDoPaciente ordenada por data e hora', () => {
    const { s, p1, p2, a1, a2, a3, a4, a5, a6 } = cenario();
    assert.deepEqual(ids(agendaDoPaciente(s, p1.id)), [a2.id, a1.id, a5.id, a6.id]);
    assert.deepEqual(ids(agendaDoPaciente(s, p2.id)), [a4.id, a3.id]);
    assert.deepEqual(agendaDoPaciente(s, 'nada'), []);
  });

  test('consultas não alteram a ordem do state', () => {
    const { s } = cenario();
    const antes = s.agendamentos.map(a => a.id);
    agendaDoDia(s, '2026-02-10');
    agendaDoPaciente(s, s.pacientes[0].id);
    assert.deepEqual(s.agendamentos.map(a => a.id), antes);
  });
});
