import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, FUNCOES, VINCULOS,
  addProfissional, updateProfissional, desativarProfissional,
  listarProfissionais, getProfissional,
  addPaciente, addAgendamento,
} from '../js/core.js';

const novo = () => createState();

test('constantes FUNCOES e VINCULOS', () => {
  assert.deepEqual(FUNCOES, ['dentista', 'recepcionista', 'auxiliar', 'outro']);
  assert.deepEqual(VINCULOS, ['funcionario', 'prestador']);
});

test('createState tem lista de profissionais vazia', () => {
  assert.deepEqual(novo().profissionais, []);
});

test('addProfissional: padrões vinculo=funcionario e ativo=true, opcionais viram ""', () => {
  const s = novo();
  const p = addProfissional(s, { nome: 'Ana Souza', funcao: 'recepcionista' });
  assert.equal(typeof p.id, 'string');
  assert.ok(p.id.length > 0);
  assert.equal(p.nome, 'Ana Souza');
  assert.equal(p.funcao, 'recepcionista');
  assert.equal(p.vinculo, 'funcionario');
  assert.equal(p.ativo, true);
  for (const c of ['especialidade', 'cro', 'telefone', 'email']) assert.equal(p[c], '');
  assert.ok('criadoEm' in p);
  assert.equal(s.profissionais.length, 1);
  assert.equal(s.profissionais[0], p);
});

test('addProfissional: campos opcionais preenchidos', () => {
  const s = novo();
  const p = addProfissional(s, {
    nome: 'Dr. Carlos', funcao: 'dentista', especialidade: 'Ortodontia',
    cro: 'CRO-SP 12345', telefone: '11999990000', email: 'carlos@x.com',
    vinculo: 'prestador', ativo: false,
  });
  assert.equal(p.especialidade, 'Ortodontia');
  assert.equal(p.cro, 'CRO-SP 12345');
  assert.equal(p.telefone, '11999990000');
  assert.equal(p.email, 'carlos@x.com');
  assert.equal(p.vinculo, 'prestador');
  assert.equal(p.ativo, false);
});

test('addProfissional: aceita todas as funções e vínculos válidos', () => {
  const s = novo();
  for (const f of FUNCOES) for (const v of VINCULOS) {
    const p = addProfissional(s, { nome: 'Fulano', funcao: f, vinculo: v });
    assert.equal(p.funcao, f);
    assert.equal(p.vinculo, v);
  }
  assert.equal(s.profissionais.length, FUNCOES.length * VINCULOS.length);
});

test('addProfissional: ids são únicos', () => {
  const s = novo();
  const a = addProfissional(s, { nome: 'Ana', funcao: 'auxiliar' });
  const b = addProfissional(s, { nome: 'Ana', funcao: 'auxiliar' });
  assert.notEqual(a.id, b.id);
});

test('addProfissional: nome obrigatório e mínimo 2 caracteres', () => {
  const s = novo();
  assert.throws(() => addProfissional(s, { funcao: 'dentista' }));
  assert.throws(() => addProfissional(s, { nome: '', funcao: 'dentista' }));
  assert.throws(() => addProfissional(s, { nome: '   ', funcao: 'dentista' }));
  assert.throws(() => addProfissional(s, { nome: 'A', funcao: 'dentista' }));
  assert.throws(() => addProfissional(s, { nome: ' A ', funcao: 'dentista' }));
  assert.equal(s.profissionais.length, 0);
  assert.doesNotThrow(() => addProfissional(s, { nome: 'Jo', funcao: 'dentista' }));
});

test('addProfissional: funcao inválida ou ausente', () => {
  const s = novo();
  assert.throws(() => addProfissional(s, { nome: 'Ana' }));
  assert.throws(() => addProfissional(s, { nome: 'Ana', funcao: 'medico' }));
  assert.throws(() => addProfissional(s, { nome: 'Ana', funcao: '' }));
  assert.equal(s.profissionais.length, 0);
});

test('addProfissional: vinculo inválido', () => {
  const s = novo();
  assert.throws(() => addProfissional(s, { nome: 'Ana', funcao: 'dentista', vinculo: 'estagiario' }));
  assert.equal(s.profissionais.length, 0);
});

test('updateProfissional: altera campos e retorna o item atualizado', () => {
  const s = novo();
  const p = addProfissional(s, { nome: 'Ana', funcao: 'auxiliar' });
  const r = updateProfissional(s, p.id, { nome: 'Ana Maria', funcao: 'recepcionista', vinculo: 'prestador', telefone: '1133334444' });
  assert.equal(r.nome, 'Ana Maria');
  assert.equal(r.funcao, 'recepcionista');
  assert.equal(r.vinculo, 'prestador');
  assert.equal(r.telefone, '1133334444');
  assert.equal(r.ativo, true);
  assert.equal(getProfissional(s, p.id).nome, 'Ana Maria');
  assert.equal(s.profissionais.length, 1);
});

test('updateProfissional: id não muda mesmo com id no patch', () => {
  const s = novo();
  const p = addProfissional(s, { nome: 'Ana', funcao: 'auxiliar' });
  const idOriginal = p.id;
  const r = updateProfissional(s, idOriginal, { id: 'outro', nome: 'Ana B' });
  assert.equal(r.id, idOriginal);
  assert.equal(getProfissional(s, idOriginal).nome, 'Ana B');
  assert.equal(getProfissional(s, 'outro'), null);
});

test('updateProfissional: validações (nome, funcao, vinculo) e item preservado', () => {
  const s = novo();
  const p = addProfissional(s, { nome: 'Ana', funcao: 'auxiliar' });
  assert.throws(() => updateProfissional(s, p.id, { nome: 'A' }));
  assert.throws(() => updateProfissional(s, p.id, { nome: '  ' }));
  assert.throws(() => updateProfissional(s, p.id, { funcao: 'medico' }));
  assert.throws(() => updateProfissional(s, p.id, { vinculo: 'socio' }));
  const atual = getProfissional(s, p.id);
  assert.equal(atual.nome, 'Ana');
  assert.equal(atual.funcao, 'auxiliar');
  assert.equal(atual.vinculo, 'funcionario');
});

test('updateProfissional: id inexistente gera erro', () => {
  const s = novo();
  assert.throws(() => updateProfissional(s, 'nao-existe', { nome: 'Fulano' }));
});

test('updateProfissional: patch parcial mantém os demais campos', () => {
  const s = novo();
  const p = addProfissional(s, { nome: 'Dr. X', funcao: 'dentista', cro: '111', especialidade: 'Implante' });
  const r = updateProfissional(s, p.id, { telefone: '123' });
  assert.equal(r.nome, 'Dr. X');
  assert.equal(r.cro, '111');
  assert.equal(r.especialidade, 'Implante');
  assert.equal(r.telefone, '123');
});

test('desativarProfissional: marca ativo=false e retorna o profissional', () => {
  const s = novo();
  const p = addProfissional(s, { nome: 'Dr. X', funcao: 'dentista' });
  const r = desativarProfissional(s, p.id);
  assert.equal(r.ativo, false);
  assert.equal(r.id, p.id);
  assert.equal(getProfissional(s, p.id).ativo, false);
  assert.equal(s.profissionais.length, 1);
});

test('desativarProfissional: idempotente e id inexistente gera erro', () => {
  const s = novo();
  const p = addProfissional(s, { nome: 'Dr. X', funcao: 'dentista' });
  desativarProfissional(s, p.id);
  assert.equal(desativarProfissional(s, p.id).ativo, false);
  assert.throws(() => desativarProfissional(s, 'nao-existe'));
});

test('profissional desativado não pode receber novo agendamento', () => {
  const s = novo();
  const pac = addPaciente(s, { nome: 'Maria Silva' });
  const dr = addProfissional(s, { nome: 'Dr. X', funcao: 'dentista' });
  const ag = addAgendamento(s, { pacienteId: pac.id, profissionalId: dr.id, data: '2026-12-30', hora: '10:00' });
  assert.equal(ag.profissionalId, dr.id);
  desativarProfissional(s, dr.id);
  assert.throws(() => addAgendamento(s, { pacienteId: pac.id, profissionalId: dr.id, data: '2026-12-31', hora: '10:00' }));
  assert.equal(s.agendamentos.length, 1);
});

test('profissional criado com ativo=false não recebe agendamento', () => {
  const s = novo();
  const pac = addPaciente(s, { nome: 'Maria Silva' });
  const dr = addProfissional(s, { nome: 'Dr. Y', funcao: 'dentista', ativo: false });
  assert.throws(() => addAgendamento(s, { pacienteId: pac.id, profissionalId: dr.id, data: '2026-12-30', hora: '10:00' }));
});

test('getProfissional: retorna item ou null', () => {
  const s = novo();
  const p = addProfissional(s, { nome: 'Ana', funcao: 'auxiliar' });
  assert.equal(getProfissional(s, p.id), p);
  assert.equal(getProfissional(s, 'nao-existe'), null);
  assert.equal(getProfissional(novo(), 'x'), null);
});

function popular() {
  const s = novo();
  addProfissional(s, { nome: 'Zélia', funcao: 'dentista', vinculo: 'prestador' });
  addProfissional(s, { nome: 'Álvaro', funcao: 'dentista', vinculo: 'funcionario' });
  addProfissional(s, { nome: 'Bruna', funcao: 'recepcionista', vinculo: 'funcionario' });
  addProfissional(s, { nome: 'Carlos', funcao: 'auxiliar', vinculo: 'prestador', ativo: false });
  addProfissional(s, { nome: 'Daniel', funcao: 'dentista', vinculo: 'funcionario', ativo: false });
  return s;
}
const nomes = (l) => l.map((p) => p.nome);

test('listarProfissionais: sem filtro retorna todos ordenados por nome (pt-BR)', () => {
  const s = popular();
  assert.deepEqual(nomes(listarProfissionais(s)), ['Álvaro', 'Bruna', 'Carlos', 'Daniel', 'Zélia']);
  assert.deepEqual(nomes(listarProfissionais(s, {})), ['Álvaro', 'Bruna', 'Carlos', 'Daniel', 'Zélia']);
});

test('listarProfissionais: não altera a ordem do state', () => {
  const s = popular();
  const antes = nomes(s.profissionais);
  listarProfissionais(s);
  assert.deepEqual(nomes(s.profissionais), antes);
});

test('listarProfissionais: filtro por funcao', () => {
  const s = popular();
  assert.deepEqual(nomes(listarProfissionais(s, { funcao: 'dentista' })), ['Álvaro', 'Daniel', 'Zélia']);
  assert.deepEqual(nomes(listarProfissionais(s, { funcao: 'recepcionista' })), ['Bruna']);
  assert.deepEqual(listarProfissionais(s, { funcao: 'outro' }), []);
});

test('listarProfissionais: filtro por ativo (true e false)', () => {
  const s = popular();
  assert.deepEqual(nomes(listarProfissionais(s, { ativo: true })), ['Álvaro', 'Bruna', 'Zélia']);
  assert.deepEqual(nomes(listarProfissionais(s, { ativo: false })), ['Carlos', 'Daniel']);
});

test('listarProfissionais: filtro por vinculo', () => {
  const s = popular();
  assert.deepEqual(nomes(listarProfissionais(s, { vinculo: 'prestador' })), ['Carlos', 'Zélia']);
  assert.deepEqual(nomes(listarProfissionais(s, { vinculo: 'funcionario' })), ['Álvaro', 'Bruna', 'Daniel']);
});

test('listarProfissionais: filtros combinados', () => {
  const s = popular();
  assert.deepEqual(nomes(listarProfissionais(s, { funcao: 'dentista', ativo: true })), ['Álvaro', 'Zélia']);
  assert.deepEqual(nomes(listarProfissionais(s, { funcao: 'dentista', vinculo: 'funcionario' })), ['Álvaro', 'Daniel']);
  assert.deepEqual(nomes(listarProfissionais(s, { ativo: false, vinculo: 'prestador' })), ['Carlos']);
  assert.deepEqual(nomes(listarProfissionais(s, { funcao: 'dentista', ativo: true, vinculo: 'prestador' })), ['Zélia']);
  assert.deepEqual(listarProfissionais(s, { funcao: 'recepcionista', ativo: false }), []);
});

test('listarProfissionais: reflete desativação', () => {
  const s = popular();
  const bruna = listarProfissionais(s, { funcao: 'recepcionista' })[0];
  desativarProfissional(s, bruna.id);
  assert.deepEqual(nomes(listarProfissionais(s, { ativo: true })), ['Álvaro', 'Zélia']);
  assert.deepEqual(nomes(listarProfissionais(s, { ativo: false })), ['Bruna', 'Carlos', 'Daniel']);
});

test('listarProfissionais: state vazio retorna lista vazia', () => {
  assert.deepEqual(listarProfissionais(novo()), []);
});
