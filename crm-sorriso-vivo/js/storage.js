// Persistência no navegador (localStorage) e dados de DEMONSTRAÇÃO.
// Os nomes abaixo são fictícios, só para mostrar o sistema funcionando.
import * as C from './core.js?v=2';

const CHAVE = 'sorrisoVivoCRM.v1';

export function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function carregar() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) {
      const s = JSON.parse(bruto);
      const base = C.createState();
      for (const k of Object.keys(base)) if (!Array.isArray(s[k])) s[k] = [];
      return s;
    }
  } catch (e) { /* armazenamento indisponível: segue com exemplo */ }
  return gerarExemplo(hojeISO());
}

export function salvar(state) {
  try { localStorage.setItem(CHAVE, JSON.stringify(state)); return true; } catch (e) { return false; }
}

export function limpar() {
  try { localStorage.removeItem(CHAVE); } catch (e) { /* ignora */ }
}

// Gerador pseudo-aleatório com semente fixa: o exemplo sai sempre igual.
function rng(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

export function gerarExemplo(hoje) {
  const s = C.createState();
  const r = rng(42);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];

  const dentistas = [
    C.addProfissional(s, { nome: 'Dra. Helena Prado', funcao: 'dentista', especialidade: 'Implantodontia', cro: 'CRO-SP 00001 (exemplo)', vinculo: 'funcionario' }),
    C.addProfissional(s, { nome: 'Dr. Rafael Moreira', funcao: 'dentista', especialidade: 'Ortodontia', cro: 'CRO-SP 00002 (exemplo)', vinculo: 'prestador' }),
    C.addProfissional(s, { nome: 'Dra. Camila Duarte', funcao: 'dentista', especialidade: 'Estética e clareamento', cro: 'CRO-SP 00003 (exemplo)', vinculo: 'prestador' }),
  ];
  const recep = C.addProfissional(s, { nome: 'Juliana Alves', funcao: 'recepcionista', vinculo: 'funcionario' });
  C.addProfissional(s, { nome: 'Marcos Lima', funcao: 'auxiliar', especialidade: 'Auxiliar de saúde bucal', vinculo: 'funcionario' });

  const nomes = ['Ana Beatriz Souza', 'Bruno Carvalho', 'Carla Mendes', 'Diego Ferreira', 'Elisa Rocha', 'Fábio Nunes',
    'Gabriela Teixeira', 'Henrique Barros', 'Isabela Martins', 'João Pedro Ribeiro', 'Larissa Gomes', 'Mateus Oliveira',
    'Natália Castro', 'Otávio Pires'];
  const pacientes = nomes.map((nome, i) => C.addPaciente(s, {
    nome,
    telefone: `(11) 9${String(8000 + i * 37).padStart(4, '0')}-${String(1000 + i * 113).slice(0, 4)}`,
    email: `${nome.split(' ').filter((_, j, a) => j === 0 || j === a.length - 1).join('.').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}@exemplo.com`,
    dataNascimento: `${1965 + i * 3}-${String((i % 12) + 1).padStart(2, '0')}-${String((i * 7) % 27 + 1).padStart(2, '0')}`,
  }));

  const procs = [
    ['Avaliação', 30, 0], ['Limpeza e profilaxia', 45, 180], ['Clareamento em consultório', 60, 900],
    ['Restauração em resina', 45, 280], ['Canal (endodontia)', 90, 1200], ['Manutenção de aparelho', 30, 200],
    ['Implante – etapa cirúrgica', 90, 2800], ['Extração', 45, 350],
  ];
  const horas = ['08:00', '09:00', '10:00', '11:00', '13:30', '14:30', '15:30', '16:30', '17:30'];

  // Agendamentos: 70 dias para trás e 14 para frente, dias úteis.
  for (let d = -70; d <= 14; d += 1) {
    const data = C.addDias(hoje, d);
    const dow = new Date(`${data}T12:00:00Z`).getUTCDay();
    if (dow === 0) continue;
    const qtd = dow === 6 ? 2 : 3 + Math.floor(r() * 3);
    for (let k = 0; k < qtd; k += 1) {
      const prof = pick(dentistas);
      const pac = pick(pacientes);
      const [proc, dur, valor] = pick(procs);
      try {
        const a = C.addAgendamento(s, { pacienteId: pac.id, profissionalId: prof.id, data, hora: pick(horas), duracaoMin: dur, procedimento: proc, valor });
        if (d < 0) {
          const x = r();
          if (x < 0.1) C.registrarFalta(s, a.id, { justificada: r() < 0.4, motivo: r() < 0.4 ? 'Avisou por WhatsApp' : '' });
          else if (x < 0.14) C.alterarStatusAgendamento(s, a.id, 'cancelado');
          else {
            C.alterarStatusAgendamento(s, a.id, 'concluido');
            if (valor > 0) {
              const venc = C.addDias(data, 7);
              const cob = C.addCobranca(s, { pacienteId: pac.id, descricao: proc, valor, vencimento: venc, agendamentoId: a.id });
              const y = r();
              const forma = pick(['pix', 'pix', 'cartao_credito', 'cartao_debito', 'dinheiro']);
              if (y < 0.975) C.registrarPagamento(s, cob.id, { valor, data, forma });
              else if (y < 0.985) C.registrarPagamento(s, cob.id, { valor: Math.round(valor * 0.5), data, forma });
              // o resto fica em aberto (algumas já vencidas → pendência)
            }
          }
        } else if (d === 0 && k === 0) {
          C.alterarStatusAgendamento(s, a.id, 'confirmado');
        } else if (d > 0 && r() < 0.35) {
          C.alterarStatusAgendamento(s, a.id, 'confirmado');
        }
      } catch (e) { /* conflito de horário no sorteio: ignora */ }
    }
  }
  C.registrarFaltaFuncionario(s, { profissionalId: recep.id, data: C.addDias(hoje, -12), justificada: true, motivo: 'Atestado médico' });
  C.registrarFaltaFuncionario(s, { profissionalId: dentistas[1].id, data: C.addDias(hoje, -30), justificada: false, motivo: '' });
  return s;
}
