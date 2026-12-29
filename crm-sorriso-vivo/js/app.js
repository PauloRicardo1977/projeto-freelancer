// Interface do CRM da Clínica Sorriso Vivo.
import * as C from './core.js?v=2';
import { carregar, salvar, limpar, gerarExemplo, hojeISO } from './storage.js?v=2';

let S = carregar();
salvar(S);
const HOJE = hojeISO();

const ui = {
  view: 'painel',
  pacienteSel: null,
  agendaData: HOJE,
  agendaModo: 'dia',
  agendaProf: '',
  periodoFat: 'diario',
  finAba: 'situacao',
  finFiltro: 'todas',
  faltasPeriodo: 'mes',
  equipeFiltro: { funcao: '', vinculo: '', ativo: 'true' },
};

// ---------- utilidades de exibição ----------
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (v) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const brlCurto = (v) => (v >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : brl(v));
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const dow = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();
const dm = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '');
const dmy = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '');
const dataLonga = (d) => `${['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][dow(d)]}, ${Number(d.slice(8, 10))} de ${MESES_LONGO[Number(d.slice(5, 7)) - 1]} de ${d.slice(0, 4)}`;
const iniciais = (n) => n.replace(/^(Dra?\.)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const fimHora = (h, min) => { const t = Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) + min; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const nomePac = (id) => C.getPaciente(S, id)?.nome ?? '(removido)';
const nomePro = (id) => C.getProfissional(S, id)?.nome ?? '(removido)';
const FUNCAO_LABEL = { dentista: 'Dentista', recepcionista: 'Recepcionista', auxiliar: 'Auxiliar', outro: 'Outro' };
const VINCULO_LABEL = { funcionario: 'Funcionário', prestador: 'Prestador de serviço' };
const FORMA_LABEL = { pix: 'Pix', dinheiro: 'Dinheiro', cartao_credito: 'Cartão de crédito', cartao_debito: 'Cartão de débito', boleto: 'Boleto', transferencia: 'Transferência' };
const STATUS_AG = {
  agendado: ['Agendado', 'b-info'], confirmado: ['Confirmado', 'b-ok'], concluido: ['Concluído', 'b-gold'],
  falta: ['Faltou', 'b-bad'], cancelado: ['Cancelado', 'b-mute'],
};
const badgeAg = (st) => `<span class="badge ${STATUS_AG[st][1]}">${STATUS_AG[st][0]}</span>`;
const badgeCob = (st) => ({ pago: '<span class="badge b-ok">Pago</span>', aberto: '<span class="badge b-info">A vencer</span>', atrasado: '<span class="badge b-bad">Atrasado</span>' }[st]);
const badgeSit = (st) => (st === 'em_dia' ? '<span class="badge b-ok">Em dia</span>' : '<span class="badge b-bad">Pendente</span>');

const I = {
  painel: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
  pacientes: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  faltas: '<circle cx="12" cy="12" r="9"/><path d="M8 8l8 8M16 8l-8 8"/>',
  equipe: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M16 14.6c2.6.2 4.6 2 5.5 5"/>',
  financeiro: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h4"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  dente: '<path d="M12 5.5c-1.6-1.3-3.4-2-5-1.6C4.6 4.5 3.5 7 4 10c.4 2.3 1.2 4 1.7 6.5.4 2 .8 4 2 4 1.4 0 1.5-2.6 2-4.4.3-1.1.8-1.6 2.3-1.6s2 .5 2.3 1.6c.5 1.8.6 4.4 2 4.4 1.2 0 1.6-2 2-4 .5-2.5 1.3-4.2 1.7-6.5.5-3-.6-5.5-3-6.1-1.6-.4-3.4.3-5 1.6z"/>',
  grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  bolo: '<path d="M4 21h16v-8H4zM4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 4 0M12 13V9M12 6v.01"/>',
  seta: '<path d="m9 6 6 6-6 6"/>',
  voltar: '<path d="m15 6-6 6 6 6"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

function persistir() { salvar(S); }
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('ver');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('ver'), 2600);
}

// ---------- navegação ----------
const VIEWS = [
  ['painel', 'Painel'], ['pacientes', 'Pacientes'], ['agenda', 'Agenda'],
  ['faltas', 'Faltas'], ['equipe', 'Equipe e prestadores'], ['financeiro', 'Financeiro'],
];
function renderNav() {
  const pend = C.painelPagamentos(S, HOJE).pendentes.length;
  $('#nav').innerHTML = VIEWS.map(([id, label]) => `
    <button data-nav="${id}" class="${ui.view === id ? 'ativo' : ''}">${ic(id)}<span>${label}</span>
      ${id === 'financeiro' && pend ? `<span class="badge b-bad">${pend}</span>` : ''}</button>`).join('');
}
function ir(view) {
  ui.view = view;
  $('#sidebar').classList.remove('aberta');
  render();
  window.scrollTo({ top: 0 });
}
function render() {
  renderNav();
  $('#view').innerHTML = { painel, pacientes, agenda, faltas, equipe, financeiro }[ui.view]();
}

// ---------- gráficos SVG ----------
function graficoBarras(serie) {
  const W = 640; const H = 240; const pl = 52; const pb = 30; const pt = 18;
  const max = Math.max(...serie.map((s) => s.valor), 1);
  const passo = (() => { const bruto = max / 4; const mag = 10 ** Math.floor(Math.log10(bruto)); return Math.ceil(bruto / mag) * mag; })();
  const topo = passo * 4;
  const bw = (W - pl) / serie.length;
  const y = (v) => pt + (H - pt - pb) * (1 - v / topo);
  let g = '';
  for (let i = 0; i <= 4; i += 1) {
    const v = passo * i;
    g += `<line class="grid-line" x1="${pl}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end">${v >= 1000 ? `${(v / 1000).toLocaleString('pt-BR')}k` : v}</text>`;
  }
  const mostrarVal = serie.length <= 12;
  serie.forEach((s, i) => {
    const x = pl + i * bw + bw * 0.18;
    const w = bw * 0.64;
    const h = Math.max(H - pb - y(s.valor), s.valor > 0 ? 2 : 0);
    g += `<rect class="bar" x="${x}" y="${H - pb - h}" width="${w}" height="${h}" rx="5"><title>${esc(s.titulo)}: ${brl(s.valor)}</title></rect>`;
    if (mostrarVal && s.valor > 0) g += `<text class="val" x="${x + w / 2}" y="${H - pb - h - 5}" text-anchor="middle">${brlCurto(s.valor).replace('R$ ', '')}</text>`;
    if (serie.length <= 16 || i % 2 === 0) g += `<text x="${x + w / 2}" y="${H - 10}" text-anchor="middle">${esc(s.label)}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de faturamento">
    <defs><linearGradient id="gradBar" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f3d39b"/><stop offset="1" stop-color="#c9963f"/></linearGradient></defs>${g}</svg>`;
}
function serieFaturamento() {
  if (ui.periodoFat === 'diario') {
    return C.serieDiaria(S, C.addDias(HOJE, -13), HOJE).map((d) => ({ label: `${DIAS[dow(d.data)]} ${d.data.slice(8)}`, titulo: dmy(d.data), valor: d.total }));
  }
  if (ui.periodoFat === 'semanal') {
    return C.serieSemanal(S, HOJE, 8).map((w) => ({ label: dm(w.inicio), titulo: `Semana ${dm(w.inicio)} a ${dm(w.fim)}`, valor: w.total }));
  }
  return C.serieMensal(S, HOJE, 6).map((m) => ({ label: `${MESES[m.mes - 1]}/${String(m.ano).slice(2)}`, titulo: `${MESES_LONGO[m.mes - 1]} de ${m.ano}`, valor: m.total }));
}
function donut(pct, centro, sub) {
  const r = 46; const c = 2 * Math.PI * r;
  return `<svg class="donut" viewBox="0 0 112 112"><circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(154,166,186,.15)" stroke-width="10"/>
    <circle cx="56" cy="56" r="${r}" fill="none" stroke="#e8b765" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * pct} ${c}" transform="rotate(-90 56 56)"/>
    <text class="donut-txt" x="56" y="60" text-anchor="middle">${centro}</text><text class="donut-sub" x="56" y="76" text-anchor="middle">${sub}</text></svg>`;
}
function cardFaturamento(titulo = 'Faturamento') {
  const serie = serieFaturamento();
  const total = serie.reduce((s, x) => s + x.valor, 0);
  const rotulo = { diario: 'últimos 14 dias', semanal: 'últimas 8 semanas', mensal: 'últimos 6 meses' }[ui.periodoFat];
  return `<div class="card">
    <div class="card-head"><h2>${ic('grafico')}${titulo}</h2>
      <div class="tabs">${[['diario', 'Diário'], ['semanal', 'Semanal'], ['mensal', 'Mensal']].map(([k, l]) => `<button data-acao="periodo-fat" data-v="${k}" class="${ui.periodoFat === k ? 'ativo' : ''}">${l}</button>`).join('')}</div>
    </div>
    <div class="muted" style="margin-bottom:6px">Total recebido nos ${rotulo}: <strong class="gold">${brl(total)}</strong></div>
    ${graficoBarras(serie)}
  </div>`;
}

// ---------- linhas reutilizáveis ----------
function linhaAgendamento(a, { mostrarData = false, mostrarProf = true, acoes = true } = {}) {
  const pac = C.getPaciente(S, a.pacienteId);
  const podeAgir = a.status === 'agendado' || a.status === 'confirmado';
  return `<div class="linha ${a.status === 'confirmado' && a.data === HOJE ? 'destaque' : ''}">
    <div class="hora"><strong>${a.hora}</strong><small>${mostrarData ? dm(a.data) : `${a.duracaoMin} min`}</small></div>
    <span class="avatar">${esc(iniciais(pac?.nome ?? '?'))}</span>
    <div class="info"><strong class="click" data-acao="ver-paciente" data-id="${a.pacienteId}" style="cursor:pointer">${esc(pac?.nome ?? '(removido)')}</strong>
      <small>${esc(a.procedimento || 'Consulta')}${mostrarProf ? ` · ${esc(nomePro(a.profissionalId))}` : ''}${a.valor ? ` · ${brl(a.valor)}` : ''}${a.falta?.motivo ? ` · “${esc(a.falta.motivo)}”` : ''}</small></div>
    <div class="acoes">${badgeAg(a.status)}${a.status === 'falta' ? (a.falta?.justificada ? '<span class="badge b-mute">Justificada</span>' : '') : ''}
      ${acoes && podeAgir ? `
        ${a.status === 'agendado' ? `<button class="btn peq" data-acao="status" data-id="${a.id}" data-v="confirmado">Confirmar</button>` : ''}
        <button class="btn peq" data-acao="concluir" data-id="${a.id}">Concluir</button>
        <button class="btn peq perigo" data-acao="falta" data-id="${a.id}">Falta</button>
        <button class="btn peq" data-acao="editar-ag" data-id="${a.id}" title="Editar ou cancelar">Editar</button>` : ''}
    </div></div>`;
}
const vazio = (t) => `<div class="vazio">${t}</div>`;

// ================= PAINEL =================
function painel() {
  const hojeAg = C.agendaDoDia(S, HOJE).filter((a) => a.status !== 'cancelado');
  const [ano, mes] = HOJE.split('-').map(Number);
  const fatMes = C.faturamentoMes(S, ano, mes);
  const fatMesAnt = C.faturamentoMes(S, mes === 1 ? ano - 1 : ano, mes === 1 ? 12 : mes - 1);
  const pp = C.painelPagamentos(S, HOJE);
  const atrasado = pp.pendentes.reduce((s, p) => s + p.totalAtrasado, 0);
  const comCob = S.pacientes.length || 1;
  const pctEmDia = pp.emDia.length / comCob;
  const proximos = S.agendamentos.filter((a) => a.data > HOJE && a.data <= C.addDias(HOJE, 7) && a.status !== 'cancelado')
    .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)).slice(0, 5);
  const dentistas = C.listarProfissionais(S, { funcao: 'dentista', ativo: true });
  const rf = C.resumoFaltas(S, { inicio: `${HOJE.slice(0, 7)}-01`, fim: HOJE });
  const variacao = fatMesAnt ? Math.round(((fatMes - fatMesAnt) / fatMesAnt) * 100) : null;

  return `
  <div class="page-head"><div><div class="eyebrow">Clínica Sorriso Vivo</div><h1>Bom dia, <em>equipe</em></h1>
    <div class="muted">${dataLonga(HOJE)}</div></div>
    <div class="btn-group"><button class="btn" data-acao="novo-paciente">${ic('mais')}Novo paciente</button>
    <button class="btn primario" data-acao="novo-ag">${ic('agenda')}Agendar consulta</button></div></div>

  <div class="grid g-4" style="margin-bottom:18px">
    <div class="card kpi"><span class="label">Recebido hoje</span><span class="valor">${brl(C.faturamentoDia(S, HOJE))}</span><span class="det">${hojeAg.length} atendimento(s) na agenda</span></div>
    <div class="card kpi"><span class="label">Nesta semana</span><span class="valor">${brl(C.faturamentoSemana(S, HOJE))}</span><span class="det">de ${dm(C.inicioSemana(HOJE))} a ${dm(C.addDias(C.inicioSemana(HOJE), 6))}</span></div>
    <div class="card kpi"><span class="label">Em ${MESES_LONGO[mes - 1]}</span><span class="valor">${brl(fatMes)}</span><span class="det">${variacao === null ? 'sem base no mês anterior' : `${variacao >= 0 ? '▲' : '▼'} ${Math.abs(variacao)}% vs. mês anterior (até agora)`}</span></div>
    <div class="card kpi"><span class="label">Em atraso</span><span class="valor" style="color:var(--bad)">${brl(atrasado)}</span><span class="det">${pp.pendentes.length} paciente(s) com pendência</span></div>
  </div>

  <div class="grid g-2" style="margin-bottom:18px">
    <div class="card"><div class="card-head"><h2>${ic('agenda')}Agenda de hoje</h2><button class="btn peq" data-nav="agenda">Ver agenda</button></div>
      <div class="lista">${hojeAg.length ? hojeAg.map((a) => linhaAgendamento(a)).join('') : vazio('Nenhum atendimento hoje.')}</div></div>
    ${cardFaturamento()}
  </div>

  <div class="grid g-3">
    <div class="card"><div class="card-head"><h2>${ic('financeiro')}Pagamentos</h2><button class="btn peq" data-nav="financeiro">Detalhes</button></div>
      <div class="donut-wrap">${donut(pctEmDia, `${Math.round(pctEmDia * 100)}%`, 'em dia')}
        <div class="legenda"><div><span>Em dia</span><strong class="gold">${pp.emDia.length}</strong></div>
          <div><span>Com pendência</span><strong style="color:var(--bad)">${pp.pendentes.length}</strong></div>
          <div><span>Valor em atraso</span><strong>${brl(atrasado)}</strong></div></div></div>
      <div class="lista" style="margin-top:14px">${pp.pendentes.slice(0, 3).map((p) => `
        <div class="linha click" data-acao="ver-paciente" data-id="${p.paciente.id}"><span class="avatar">${esc(iniciais(p.paciente.nome))}</span>
          <div class="info"><strong>${esc(p.paciente.nome)}</strong><small>${p.cobrancasAtrasadas} cobrança(s) atrasada(s)</small></div><strong style="color:var(--bad)">${brl(p.totalAtrasado)}</strong></div>`).join('')}</div>
    </div>
    <div class="card"><div class="card-head"><h2>${ic('agenda')}Próximos 7 dias</h2></div>
      <div class="lista">${proximos.length ? proximos.map((a) => `
        <div class="linha click" data-acao="ver-paciente" data-id="${a.pacienteId}"><div class="hora"><strong>${dm(a.data)}</strong><small>${a.hora}</small></div>
          <div class="info"><strong>${esc(nomePac(a.pacienteId))}</strong><small>${esc(a.procedimento)} · ${esc(nomePro(a.profissionalId))}</small></div>${ic('seta').replace('<svg', '<svg width="16"')}</div>`).join('') : vazio('Nada agendado.')}</div></div>
    <div class="card"><div class="card-head"><h2>${ic('equipe')}Dentistas hoje</h2><span class="sub">Faltas no mês: <strong class="gold">${rf.total}</strong></span></div>
      <div class="lista">${dentistas.map((d) => {
        const ags = C.agendaDoDia(S, HOJE, { profissionalId: d.id }).filter((a) => a.status !== 'cancelado');
        const ausente = S.faltasFuncionarios.some((f) => f.profissionalId === d.id && f.data === HOJE);
        return `<div class="linha"><span class="avatar">${esc(iniciais(d.nome))}</span><div class="info"><strong>${esc(d.nome)}</strong><small>${esc(d.especialidade)}</small></div>
          ${ausente ? '<span class="badge b-bad">Ausente</span>' : ags.length ? `<span class="badge b-gold">${ags.length} atend. · ${ags[0].hora}–${fimHora(ags[ags.length - 1].hora, ags[ags.length - 1].duracaoMin)}</span>` : '<span class="badge b-ok">Livre</span>'}</div>`;
      }).join('') || vazio('Nenhum dentista ativo.')}</div></div>
  </div>
  <div class="banner"><div><h2>Cuidado completo, <em>do agendamento ao pagamento</em></h2><p>Pacientes · Agenda · Faltas · Equipe · Financeiro</p></div>
    <button class="btn primario" data-acao="novo-ag">Agendar agora</button></div>`;
}

// ================= PACIENTES =================
function pacientes() {
  const termo = ui.buscaPac ?? '';
  const lista = C.buscarPacientes(S, termo);
  if (!ui.pacienteSel || !C.getPaciente(S, ui.pacienteSel)) ui.pacienteSel = lista[0]?.id ?? null;
  return `
  <div class="page-head"><div><div class="eyebrow">Cadastro</div><h1>Pacientes</h1><div class="muted">${S.pacientes.length} paciente(s) cadastrados</div></div>
    <button class="btn primario" data-acao="novo-paciente">${ic('mais')}Novo paciente</button></div>
  <div class="grid g-2" style="grid-template-columns: 1fr 1.25fr">
    <div class="card"><div class="filtros"><input id="filtro-pac" type="search" placeholder="Filtrar por nome, telefone ou e-mail" value="${esc(termo)}" style="flex:1"></div>
      <div class="lista" id="lista-pac">${listaPacientes(lista)}</div></div>
    <div id="perfil-pac">${perfilPaciente(ui.pacienteSel)}</div>
  </div>`;
}
function listaPacientes(lista) {
  if (!lista.length) return vazio('Nenhum paciente encontrado.');
  return lista.map((p) => {
    const sit = C.situacaoPaciente(S, p.id, HOJE);
    return `<div class="linha click ${p.id === ui.pacienteSel ? 'destaque' : ''}" data-acao="sel-paciente" data-id="${p.id}">
      <span class="avatar">${esc(iniciais(p.nome))}</span><div class="info"><strong>${esc(p.nome)}</strong><small>${esc(p.telefone || p.email || 'sem contato')}</small></div>${badgeSit(sit.status)}</div>`;
  }).join('');
}
function perfilPaciente(id) {
  const p = C.getPaciente(S, id);
  if (!p) return `<div class="card">${vazio('Cadastre o primeiro paciente.')}</div>`;
  const sit = C.situacaoPaciente(S, p.id, HOJE);
  const ags = C.agendaDoPaciente(S, p.id);
  const passadas = ags.filter((a) => a.data < HOJE || a.status === 'concluido').filter((a) => a.status === 'concluido');
  const ultima = passadas[passadas.length - 1];
  const proxima = ags.find((a) => a.data >= HOJE && (a.status === 'agendado' || a.status === 'confirmado'));
  const faltasP = C.faltasDoPaciente(S, p.id);
  const cobs = S.cobrancas.filter((c) => c.pacienteId === p.id).sort((a, b) => b.vencimento.localeCompare(a.vencimento));
  const idade = p.dataNascimento ? Math.floor((Number(HOJE.replace(/-/g, '')) - Number(p.dataNascimento.replace(/-/g, ''))) / 10000) : null;
  return `<div class="card">
    <div class="perfil-head"><span class="avatar lg">${esc(iniciais(p.nome))}</span>
      <div style="flex:1;min-width:0"><h3>${esc(p.nome)}</h3><div class="muted" style="font-size:12px">${idade !== null ? `${idade} anos · ` : ''}cliente desde ${dmy(p.criadoEm.slice(0, 10))}</div></div>
      <div class="btn-group"><button class="btn peq" data-acao="editar-paciente" data-id="${p.id}">Editar</button><button class="btn peq perigo" data-acao="remover-paciente" data-id="${p.id}">Remover</button></div></div>
    <div class="perfil-dados"><span>${ic('tel').replace('<svg', '<svg width="15"')}${esc(p.telefone || '—')}</span><span>${ic('mail').replace('<svg', '<svg width="15"')}${esc(p.email || '—')}</span>
      <span>${ic('bolo').replace('<svg', '<svg width="15"')}${p.dataNascimento ? dmy(p.dataNascimento) : '—'}</span>
      <span>${badgeSit(sit.status)} ${faltasP.length ? `<span class="badge b-warn">${faltasP.length} falta(s)</span>` : '<span class="badge b-mute">Sem faltas</span>'}</span></div>
    ${p.observacoes ? `<div class="mini" style="margin-bottom:12px"><small>Observações</small>${esc(p.observacoes)}</div>` : ''}
    <div class="mini-cards" style="margin-bottom:16px">
      <div class="mini"><small>Última consulta</small><strong>${ultima ? `${dmy(ultima.data)}` : '—'}</strong><small>${esc(ultima?.procedimento ?? '')}</small></div>
      <div class="mini"><small>Próxima consulta</small><strong>${proxima ? `${dmy(proxima.data)} às ${proxima.hora}` : '—'}</strong><small>${esc(proxima?.procedimento ?? '')}</small></div>
      <div class="mini"><small>Em aberto</small><strong>${brl(sit.totalAberto)}</strong></div>
      <div class="mini"><small>Em atraso</small><strong style="color:${sit.totalAtrasado ? 'var(--bad)' : 'inherit'}">${brl(sit.totalAtrasado)}</strong></div>
    </div>
    <div class="btn-group" style="margin-bottom:14px"><button class="btn peq primario" data-acao="novo-ag" data-pac="${p.id}">Agendar</button>
      <button class="btn peq" data-acao="nova-cobranca" data-pac="${p.id}">Nova cobrança</button></div>
    <div class="card-head"><h2 style="font-size:19px">Histórico de consultas</h2><span class="sub">${ags.length} no total</span></div>
    <div class="lista" style="max-height:320px;overflow:auto;margin-bottom:16px">${ags.length ? [...ags].reverse().map((a) => linhaAgendamento(a, { mostrarData: true })).join('') : vazio('Sem consultas.')}</div>
    <div class="card-head"><h2 style="font-size:19px">Cobranças</h2></div>
    ${tabelaCobrancas(cobs, { mostrarPaciente: false })}
  </div>`;
}

// ================= AGENDA =================
function agenda() {
  const profs = C.listarProfissionais(S, { funcao: 'dentista' }).filter((p) => p.ativo || S.agendamentos.some((a) => a.profissionalId === p.id && a.data === ui.agendaData));
  const sel = ui.agendaProf;
  let corpo;
  if (ui.agendaModo === 'dia') {
    const cols = sel ? profs.filter((p) => p.id === sel) : profs;
    corpo = `<div class="agenda-grade" style="grid-template-columns:repeat(${Math.min(cols.length, 3) || 1}, minmax(0,1fr))">${cols.map((p) => {
      const ags = C.agendaDoDia(S, ui.agendaData, { profissionalId: p.id });
      const ausente = S.faltasFuncionarios.find((f) => f.profissionalId === p.id && f.data === ui.agendaData);
      return `<div class="card agenda-col"><h3><span class="avatar">${esc(iniciais(p.nome))}</span><span>${esc(p.nome)}<br><small class="muted" style="font-family:var(--sans);font-size:12px">${esc(p.especialidade)}</small></span></h3>
        ${ausente ? '<div class="badge b-bad" style="margin-bottom:8px">Ausente neste dia</div>' : ''}
        <div class="lista">${ags.length ? ags.map((a) => linhaAgendamento(a, { mostrarProf: false })).join('') : vazio('Agenda livre.')}</div></div>`;
    }).join('') || vazio('Cadastre um dentista na aba Equipe.')}</div>`;
  } else {
    const ini = C.inicioSemana(ui.agendaData);
    const dias = Array.from({ length: 7 }, (_, i) => C.addDias(ini, i));
    corpo = `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${dias.map((d) => {
      const ags = C.agendaDoDia(S, d, sel ? { profissionalId: sel } : {});
      return `<div class="card agenda-col" ${d === HOJE ? 'style="border-color:var(--line)"' : ''}><h3>${DIAS[dow(d)]} ${dm(d)} ${d === HOJE ? '<span class="badge b-gold">hoje</span>' : ''}</h3>
        <div class="lista">${ags.length ? ags.map((a) => linhaAgendamento(a, { mostrarProf: !sel, acoes: false })).join('') : vazio('—')}</div></div>`;
    }).join('')}</div>`;
  }
  return `
  <div class="page-head"><div><div class="eyebrow">Agenda</div><h1>${ui.agendaModo === 'dia' ? dataLonga(ui.agendaData) : `Semana de ${dm(C.inicioSemana(ui.agendaData))}`}</h1></div>
    <button class="btn primario" data-acao="novo-ag">${ic('mais')}Novo agendamento</button></div>
  <div class="filtros">
    <div class="agenda-nav"><button class="btn peq" data-acao="ag-mover" data-v="-1" aria-label="Anterior">${ic('voltar')}</button>
      <input type="date" id="ag-data" value="${ui.agendaData}"><button class="btn peq" data-acao="ag-mover" data-v="1" aria-label="Próximo">${ic('seta')}</button>
      <button class="btn peq" data-acao="ag-hoje">Hoje</button></div>
    <div class="tabs"><button data-acao="ag-modo" data-v="dia" class="${ui.agendaModo === 'dia' ? 'ativo' : ''}">Dia</button><button data-acao="ag-modo" data-v="semana" class="${ui.agendaModo === 'semana' ? 'ativo' : ''}">Semana</button></div>
    <select id="ag-prof"><option value="">Todos os dentistas</option>${profs.map((p) => `<option value="${p.id}" ${sel === p.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>
  </div>
  ${corpo}`;
}

// ================= FALTAS =================
function periodoFaltas() {
  if (ui.faltasPeriodo === 'mes') return { inicio: `${HOJE.slice(0, 7)}-01`, fim: HOJE, label: 'neste mês' };
  if (ui.faltasPeriodo === '30') return { inicio: C.addDias(HOJE, -29), fim: HOJE, label: 'nos últimos 30 dias' };
  return { inicio: C.addDias(HOJE, -89), fim: HOJE, label: 'nos últimos 90 dias' };
}
function faltas() {
  const per = periodoFaltas();
  const rf = C.resumoFaltas(S, per);
  const lista = S.agendamentos.filter((a) => a.status === 'falta' && a.data >= per.inicio && a.data <= per.fim)
    .sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
  const ff = C.listarFaltasFuncionarios(S);
  return `
  <div class="page-head"><div><div class="eyebrow">Controle</div><h1>Faltas</h1><div class="muted">Faltas de pacientes ${per.label} e ausências da equipe</div></div>
    <div class="btn-group"><div class="tabs">${[['mes', 'Este mês'], ['30', '30 dias'], ['90', '90 dias']].map(([k, l]) => `<button data-acao="faltas-per" data-v="${k}" class="${ui.faltasPeriodo === k ? 'ativo' : ''}">${l}</button>`).join('')}</div>
    <button class="btn primario" data-acao="falta-func">${ic('mais')}Registrar ausência da equipe</button></div></div>
  <div class="grid g-4" style="margin-bottom:18px">
    <div class="card kpi"><span class="label">Faltas</span><span class="valor">${rf.total}</span><span class="det">${per.label}</span></div>
    <div class="card kpi"><span class="label">Taxa de faltas</span><span class="valor">${(rf.taxa * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</span><span class="det">sobre consultas realizadas + faltas</span></div>
    <div class="card kpi"><span class="label">Justificadas</span><span class="valor">${rf.justificadas}</span><span class="det">avisaram antes ou depois</span></div>
    <div class="card kpi"><span class="label">Sem justificativa</span><span class="valor" style="color:var(--bad)">${rf.injustificadas}</span><span class="det">vale um contato</span></div>
  </div>
  <div class="grid g-2">
    <div class="card"><div class="card-head"><h2>${ic('faltas')}Faltas de pacientes</h2><span class="sub">Para marcar uma falta, use o botão “Falta” na agenda</span></div>
      <div class="lista">${lista.length ? lista.map((a) => linhaAgendamento(a, { mostrarData: true })).join('') : vazio('Nenhuma falta no período.')}</div></div>
    <div class="grid" style="align-content:start">
      <div class="card"><div class="card-head"><h2>Quem mais faltou</h2></div>
        <div class="lista">${rf.porPaciente.length ? rf.porPaciente.slice(0, 6).map((p) => `<div class="linha click" data-acao="ver-paciente" data-id="${p.pacienteId}"><span class="avatar">${esc(iniciais(p.nome))}</span><div class="info"><strong>${esc(p.nome)}</strong></div><span class="badge b-warn">${p.total} falta(s)</span></div>`).join('') : vazio('Ninguém faltou no período.')}</div></div>
      <div class="card"><div class="card-head"><h2>Ausências da equipe</h2></div>
        <div class="lista">${ff.length ? ff.map((f) => `<div class="linha"><div class="hora"><strong>${dm(f.data)}</strong><small>${f.data.slice(0, 4)}</small></div><div class="info"><strong>${esc(nomePro(f.profissionalId))}</strong><small>${esc(f.motivo || 'sem motivo informado')}</small></div>
          ${f.justificada ? '<span class="badge b-ok">Justificada</span>' : '<span class="badge b-bad">Não justificada</span>'}<button class="btn peq perigo" data-acao="rm-falta-func" data-id="${f.id}">Excluir</button></div>`).join('') : vazio('Nenhuma ausência registrada.')}</div></div>
    </div>
  </div>`;
}

// ================= EQUIPE =================
function equipe() {
  const f = ui.equipeFiltro;
  const lista = C.listarProfissionais(S, {
    funcao: f.funcao || undefined, vinculo: f.vinculo || undefined, ativo: f.ativo === '' ? undefined : f.ativo === 'true',
  });
  const mesIni = `${HOJE.slice(0, 7)}-01`;
  return `
  <div class="page-head"><div><div class="eyebrow">Cadastro</div><h1>Equipe e prestadores</h1><div class="muted">Dentistas, recepcionistas e auxiliares, funcionários ou prestadores de serviço</div></div>
    <button class="btn primario" data-acao="novo-prof">${ic('mais')}Cadastrar profissional</button></div>
  <div class="grid g-4" style="margin-bottom:18px">
    ${['dentista', 'recepcionista', 'auxiliar'].map((fn) => `<div class="card kpi"><span class="label">${FUNCAO_LABEL[fn]}s</span><span class="valor">${C.listarProfissionais(S, { funcao: fn, ativo: true }).length}</span><span class="det">ativos</span></div>`).join('')}
    <div class="card kpi"><span class="label">Prestadores</span><span class="valor">${C.listarProfissionais(S, { vinculo: 'prestador', ativo: true }).length}</span><span class="det">ativos, sem vínculo CLT</span></div>
  </div>
  <div class="card">
    <div class="filtros">
      <select data-filtro="funcao"><option value="">Todas as funções</option>${C.FUNCOES.map((x) => `<option value="${x}" ${f.funcao === x ? 'selected' : ''}>${FUNCAO_LABEL[x]}</option>`).join('')}</select>
      <select data-filtro="vinculo"><option value="">Todos os vínculos</option>${C.VINCULOS.map((x) => `<option value="${x}" ${f.vinculo === x ? 'selected' : ''}>${VINCULO_LABEL[x]}</option>`).join('')}</select>
      <select data-filtro="ativo"><option value="true" ${f.ativo === 'true' ? 'selected' : ''}>Ativos</option><option value="false" ${f.ativo === 'false' ? 'selected' : ''}>Inativos</option><option value="" ${f.ativo === '' ? 'selected' : ''}>Todos</option></select>
    </div>
    <div class="tabela-wrap"><table><thead><tr><th>Profissional</th><th>Função</th><th>Vínculo</th><th>Contato</th><th class="num">Hoje</th><th class="num">Atend. no mês</th><th class="num">Ausências</th><th></th></tr></thead><tbody>
    ${lista.map((p) => {
      const hoje = C.agendaDoDia(S, HOJE, { profissionalId: p.id }).filter((a) => a.status !== 'cancelado').length;
      const mes = C.agendaDoProfissional(S, p.id, mesIni, HOJE).filter((a) => a.status === 'concluido').length;
      const aus = C.listarFaltasFuncionarios(S, { profissionalId: p.id }).length;
      return `<tr><td><div style="display:flex;gap:10px;align-items:center"><span class="avatar">${esc(iniciais(p.nome))}</span><div><strong>${esc(p.nome)}</strong><div class="muted" style="font-size:12px">${esc([p.especialidade, p.cro].filter(Boolean).join(' · ') || '—')}</div></div></div></td>
        <td>${FUNCAO_LABEL[p.funcao]}</td><td><span class="badge ${p.vinculo === 'prestador' ? 'b-gold' : 'b-info'}">${VINCULO_LABEL[p.vinculo]}</span>${p.ativo ? '' : ' <span class="badge b-mute">Inativo</span>'}</td>
        <td class="muted" style="font-size:12px">${esc(p.telefone || '')}${p.telefone && p.email ? '<br>' : ''}${esc(p.email || '')}${!p.telefone && !p.email ? '—' : ''}</td>
        <td class="num">${p.funcao === 'dentista' ? hoje : '—'}</td><td class="num">${p.funcao === 'dentista' ? mes : '—'}</td><td class="num">${aus}</td>
        <td><div class="btn-group" style="justify-content:end;flex-wrap:nowrap"><button class="btn peq" data-acao="editar-prof" data-id="${p.id}">Editar</button>
        ${p.funcao === 'dentista' && p.ativo ? `<button class="btn peq" data-acao="agenda-prof" data-id="${p.id}">Agenda</button>` : ''}
        <button class="btn peq ${p.ativo ? 'perigo' : ''}" data-acao="${p.ativo ? 'desativar-prof' : 'reativar-prof'}" data-id="${p.id}">${p.ativo ? 'Desativar' : 'Reativar'}</button></div></td></tr>`;
    }).join('') || `<tr><td colspan="8">${vazio('Nenhum profissional com esses filtros.')}</td></tr>`}
    </tbody></table></div>
  </div>`;
}

// ================= FINANCEIRO =================
function tabelaCobrancas(cobs, { mostrarPaciente = true } = {}) {
  if (!cobs.length) return vazio('Nenhuma cobrança.');
  return `<div class="tabela-wrap"><table><thead><tr>${mostrarPaciente ? '<th>Paciente</th>' : ''}<th>Descrição</th><th>Vencimento</th><th class="num">Valor</th><th class="num">Saldo</th><th>Status</th><th></th></tr></thead><tbody>
  ${cobs.map((c) => {
    const st = C.statusCobranca(c, HOJE);
    return `<tr>${mostrarPaciente ? `<td><a href="#" data-acao="ver-paciente" data-id="${c.pacienteId}">${esc(nomePac(c.pacienteId))}</a></td>` : ''}
      <td>${esc(c.descricao)}${c.pagamentos.length ? `<div class="muted" style="font-size:11px">${c.pagamentos.map((p) => `${dm(p.data)} ${FORMA_LABEL[p.forma]} ${brl(p.valor)}`).join(' · ')}</div>` : ''}</td>
      <td>${dmy(c.vencimento)}</td><td class="num">${brl(c.valor)}</td><td class="num">${brl(C.saldoCobranca(c))}</td><td>${badgeCob(st)}</td>
      <td>${st !== 'pago' ? `<button class="btn peq primario" data-acao="pagar" data-id="${c.id}">Receber</button>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function financeiro() {
  const pp = C.painelPagamentos(S, HOJE);
  const [ano, mes] = HOJE.split('-').map(Number);
  const aReceber = S.cobrancas.reduce((s, c) => s + (C.statusCobranca(c, HOJE) === 'aberto' ? C.saldoCobranca(c) : 0), 0);
  const atrasado = pp.pendentes.reduce((s, p) => s + p.totalAtrasado, 0);
  let conteudo;
  if (ui.finAba === 'situacao') {
    const bloco = (titulo, itens, cor) => `<div class="card"><div class="card-head"><h2>${titulo}</h2><span class="badge ${cor}">${itens.length}</span></div>
      <div class="lista">${itens.length ? itens.map((p) => `<div class="linha click" data-acao="ver-paciente" data-id="${p.paciente.id}"><span class="avatar">${esc(iniciais(p.paciente.nome))}</span>
        <div class="info"><strong>${esc(p.paciente.nome)}</strong><small>${p.status === 'pendente' ? `${p.cobrancasAtrasadas} atrasada(s) · ${brl(p.totalAtrasado)} vencido` : p.totalAberto ? `${brl(p.totalAberto)} a vencer` : 'nada em aberto'}</small></div>
        ${p.status === 'pendente' ? `<strong style="color:var(--bad)">${brl(p.totalAtrasado)}</strong>` : badgeSit('em_dia')}</div>`).join('') : vazio('Ninguém aqui.')}</div></div>`;
    conteudo = `<div class="grid g-2" style="grid-template-columns:1fr 1fr">${bloco('Com pendência', pp.pendentes, 'b-bad')}${bloco('Em dia', pp.emDia, 'b-ok')}</div>`;
  } else if (ui.finAba === 'cobrancas') {
    const cobs = S.cobrancas.filter((c) => ui.finFiltro === 'todas' || C.statusCobranca(c, HOJE) === ui.finFiltro)
      .sort((a, b) => b.vencimento.localeCompare(a.vencimento));
    conteudo = `<div class="card"><div class="filtros"><div class="tabs">${[['todas', 'Todas'], ['atrasado', 'Atrasadas'], ['aberto', 'A vencer'], ['pago', 'Pagas']].map(([k, l]) => `<button data-acao="fin-filtro" data-v="${k}" class="${ui.finFiltro === k ? 'ativo' : ''}">${l}</button>`).join('')}</div>
      <span class="muted">${cobs.length} cobrança(s)</span></div>${tabelaCobrancas(cobs)}</div>`;
  } else {
    conteudo = cardFaturamento('Faturamento recebido');
  }
  return `
  <div class="page-head"><div><div class="eyebrow">Financeiro</div><h1>Pagamentos e faturamento</h1><div class="muted">Faturamento por data de recebimento (regime de caixa)</div></div>
    <button class="btn primario" data-acao="nova-cobranca">${ic('mais')}Nova cobrança</button></div>
  <div class="grid g-4" style="margin-bottom:18px">
    <div class="card kpi"><span class="label">Hoje</span><span class="valor">${brl(C.faturamentoDia(S, HOJE))}</span></div>
    <div class="card kpi"><span class="label">Semana</span><span class="valor">${brl(C.faturamentoSemana(S, HOJE))}</span></div>
    <div class="card kpi"><span class="label">${MESES_LONGO[mes - 1]}</span><span class="valor">${brl(C.faturamentoMes(S, ano, mes))}</span></div>
    <div class="card kpi"><span class="label">A receber / em atraso</span><span class="valor" style="font-size:24px">${brl(aReceber)}</span><span class="det" style="color:var(--bad)">${brl(atrasado)} em atraso</span></div>
  </div>
  <div class="filtros"><div class="tabs">${[['situacao', 'Em dia × pendentes'], ['cobrancas', 'Cobranças'], ['faturamento', 'Faturamento']].map(([k, l]) => `<button data-acao="fin-aba" data-v="${k}" class="${ui.finAba === k ? 'ativo' : ''}">${l}</button>`).join('')}</div></div>
  ${conteudo}`;
}

// ---------- formulários (modal) ----------
function abrirForm({ titulo, campos, valores = {}, botao = 'Salvar', extra = '', onSalvar }) {
  const campo = (c) => {
    const v = valores[c.nome] ?? c.padrao ?? '';
    const req = c.req ? ' required' : '';
    let input;
    if (c.tipo === 'select') input = `<select name="${c.nome}"${req}>${c.opcoes.map(([val, l]) => `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    else if (c.tipo === 'textarea') input = `<textarea name="${c.nome}" rows="3">${esc(v)}</textarea>`;
    else if (c.tipo === 'checkbox') return `<label class="check ${c.full ? 'full' : ''}"><input type="checkbox" name="${c.nome}" ${v ? 'checked' : ''}> ${esc(c.label)}</label>`;
    else input = `<input name="${c.nome}" type="${c.tipo || 'text'}" value="${esc(v)}"${c.step ? ` step="${c.step}"` : ''}${c.min !== undefined ? ` min="${c.min}"` : ''}${req}>`;
    return `<label class="${c.full ? 'full' : ''}">${esc(c.label)}${c.req ? ' *' : ''}${input}</label>`;
  };
  $('#modal').innerHTML = `<h2>${esc(titulo)}</h2><form id="form-modal" novalidate><div class="form-grid">${campos.map(campo).join('')}</div>${extra}
    <div class="erro-form" id="erro-form"></div>
    <div class="modal-acoes"><button type="button" class="btn" data-fechar>Fechar</button><button type="submit" class="btn primario">${esc(botao)}</button></div></form>`;
  $('#modal-fundo').classList.add('aberto');
  const form = $('#form-modal');
  form.querySelector('input,select,textarea')?.focus();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const vals = {};
    for (const c of campos) {
      const el = form.elements[c.nome];
      vals[c.nome] = c.tipo === 'checkbox' ? el.checked : c.tipo === 'number' ? (el.value === '' ? undefined : Number(el.value)) : el.value;
    }
    try {
      const msg = onSalvar(vals, form);
      persistir();
      fecharModal();
      render();
      if (msg) toast(msg);
    } catch (err) {
      $('#erro-form').textContent = err.message;
    }
  });
}
function fecharModal() { $('#modal-fundo').classList.remove('aberto'); $('#modal').innerHTML = ''; }
function confirmar(titulo, texto, botao, onOk) {
  $('#modal').innerHTML = `<h2>${esc(titulo)}</h2><p class="muted">${texto}</p><div class="erro-form" id="erro-form"></div>
    <div class="modal-acoes"><button class="btn" data-fechar>Voltar</button><button class="btn primario" id="btn-ok">${esc(botao)}</button></div>`;
  $('#modal-fundo').classList.add('aberto');
  $('#btn-ok').onclick = () => {
    try { const msg = onOk(); persistir(); fecharModal(); render(); if (msg) toast(msg); } catch (err) { $('#erro-form').textContent = err.message; }
  };
}

const camposPaciente = [
  { nome: 'nome', label: 'Nome completo', req: true, full: true },
  { nome: 'telefone', label: 'Telefone / WhatsApp' }, { nome: 'email', label: 'E-mail', tipo: 'email' },
  { nome: 'dataNascimento', label: 'Data de nascimento', tipo: 'date' },
  { nome: 'observacoes', label: 'Observações (alergias, preferências…)', tipo: 'textarea', full: true },
];
function formPaciente(id) {
  const p = id ? C.getPaciente(S, id) : null;
  abrirForm({
    titulo: p ? 'Editar paciente' : 'Novo paciente', campos: camposPaciente, valores: p || {},
    onSalvar: (v) => {
      if (p) { C.updatePaciente(S, p.id, v); return 'Paciente atualizado.'; }
      const novo = C.addPaciente(S, v); ui.pacienteSel = novo.id; ui.view = 'pacientes'; return 'Paciente cadastrado.';
    },
  });
}
function formProfissional(id) {
  const p = id ? C.getProfissional(S, id) : null;
  abrirForm({
    titulo: p ? 'Editar profissional' : 'Cadastrar profissional',
    valores: p || {},
    campos: [
      { nome: 'nome', label: 'Nome', req: true, full: true },
      { nome: 'funcao', label: 'Função', tipo: 'select', opcoes: C.FUNCOES.map((f) => [f, FUNCAO_LABEL[f]]), padrao: 'dentista' },
      { nome: 'vinculo', label: 'Vínculo', tipo: 'select', opcoes: C.VINCULOS.map((f) => [f, VINCULO_LABEL[f]]), padrao: 'funcionario' },
      { nome: 'especialidade', label: 'Especialidade / cargo' }, { nome: 'cro', label: 'CRO (dentistas)' },
      { nome: 'telefone', label: 'Telefone' }, { nome: 'email', label: 'E-mail', tipo: 'email' },
    ],
    onSalvar: (v) => {
      if (p) { C.updateProfissional(S, p.id, v); return 'Cadastro atualizado.'; }
      C.addProfissional(S, v); return 'Profissional cadastrado.';
    },
  });
}
function formAgendamento({ id, pacienteId } = {}) {
  const a = id ? S.agendamentos.find((x) => x.id === id) : null;
  const dentistas = C.listarProfissionais(S, { funcao: 'dentista', ativo: true });
  if (!S.pacientes.length || !dentistas.length) { toast('Cadastre ao menos um paciente e um dentista ativo antes.'); return; }
  const profsOpc = a && !dentistas.some((d) => d.id === a.profissionalId) ? [...dentistas, C.getProfissional(S, a.profissionalId)] : dentistas;
  abrirForm({
    titulo: a ? 'Editar agendamento' : 'Novo agendamento',
    botao: a ? 'Salvar' : 'Agendar',
    valores: a || { pacienteId, data: ui.agendaData >= HOJE ? ui.agendaData : HOJE, profissionalId: ui.agendaProf || undefined },
    campos: [
      { nome: 'pacienteId', label: 'Paciente', tipo: 'select', full: true, opcoes: C.buscarPacientes(S, '').map((p) => [p.id, p.nome]) },
      { nome: 'profissionalId', label: 'Dentista', tipo: 'select', opcoes: profsOpc.map((p) => [p.id, `${p.nome}${p.especialidade ? ` (${p.especialidade})` : ''}`]) },
      { nome: 'procedimento', label: 'Procedimento', padrao: 'Avaliação' },
      { nome: 'data', label: 'Data', tipo: 'date', req: true }, { nome: 'hora', label: 'Hora', tipo: 'time', req: true, padrao: '09:00' },
      { nome: 'duracaoMin', label: 'Duração (min)', tipo: 'number', min: 5, step: 5, padrao: 30 },
      { nome: 'valor', label: 'Valor (R$)', tipo: 'number', min: 0, step: '0.01', padrao: 0 },
      { nome: 'observacoes', label: 'Observações', tipo: 'textarea', full: true },
    ],
    extra: a ? `<div class="btn-group" style="margin-top:14px"><button type="button" class="btn peq perigo" data-acao="cancelar-ag" data-id="${a.id}">Cancelar consulta</button></div>` : '',
    onSalvar: (v) => {
      if (a) { C.updateAgendamento(S, a.id, v); return 'Agendamento atualizado.'; }
      C.addAgendamento(S, v); ui.agendaData = v.data; return `Consulta marcada para ${dmy(v.data)} às ${v.hora}.`;
    },
  });
}
function formCobranca({ pacienteId, agendamento } = {}) {
  if (!S.pacientes.length) { toast('Cadastre um paciente antes.'); return; }
  abrirForm({
    titulo: 'Nova cobrança', botao: 'Lançar cobrança',
    valores: { pacienteId, descricao: agendamento?.procedimento, valor: agendamento?.valor || undefined, vencimento: HOJE },
    campos: [
      { nome: 'pacienteId', label: 'Paciente', tipo: 'select', full: true, opcoes: C.buscarPacientes(S, '').map((p) => [p.id, p.nome]) },
      { nome: 'descricao', label: 'Descrição', req: true, full: true },
      { nome: 'valor', label: 'Valor (R$)', tipo: 'number', min: 0, step: '0.01', req: true },
      { nome: 'vencimento', label: 'Vencimento', tipo: 'date', req: true },
      { nome: 'pagoAgora', label: 'Já foi pago agora', tipo: 'checkbox' },
      { nome: 'forma', label: 'Forma (se já pago)', tipo: 'select', opcoes: C.FORMAS_PAGAMENTO.map((f) => [f, FORMA_LABEL[f]]) },
    ],
    onSalvar: (v) => {
      const c = C.addCobranca(S, { ...v, agendamentoId: agendamento?.id });
      if (v.pagoAgora) C.registrarPagamento(S, c.id, { valor: c.valor, data: HOJE, forma: v.forma });
      return v.pagoAgora ? 'Cobrança lançada e recebida.' : 'Cobrança lançada.';
    },
  });
}
function formPagamento(id) {
  const c = S.cobrancas.find((x) => x.id === id);
  const saldo = C.saldoCobranca(c);
  abrirForm({
    titulo: 'Registrar recebimento', botao: 'Confirmar recebimento',
    valores: { valor: saldo, data: HOJE, forma: 'pix' },
    extra: `<p class="muted" style="margin-top:14px">${esc(nomePac(c.pacienteId))} · ${esc(c.descricao)} · saldo de <strong class="gold">${brl(saldo)}</strong>. Pode receber só uma parte.</p>`,
    campos: [
      { nome: 'valor', label: 'Valor recebido (R$)', tipo: 'number', step: '0.01', min: 0, req: true },
      { nome: 'data', label: 'Data do recebimento', tipo: 'date', req: true },
      { nome: 'forma', label: 'Forma de pagamento', tipo: 'select', full: true, opcoes: C.FORMAS_PAGAMENTO.map((f) => [f, FORMA_LABEL[f]]) },
    ],
    onSalvar: (v) => { C.registrarPagamento(S, c.id, v); return `Recebido ${brl(v.valor)}.`; },
  });
}
function formFalta(id) {
  const a = S.agendamentos.find((x) => x.id === id);
  abrirForm({
    titulo: 'Registrar falta', botao: 'Registrar falta',
    extra: `<p class="muted" style="margin-top:14px">${esc(nomePac(a.pacienteId))} · ${dmy(a.data)} às ${a.hora} · ${esc(a.procedimento)}. O horário fica livre para outro paciente.</p>`,
    campos: [
      { nome: 'justificada', label: 'Falta justificada (o paciente avisou)', tipo: 'checkbox', full: true },
      { nome: 'motivo', label: 'Motivo / observação', full: true },
    ],
    onSalvar: (v) => { C.registrarFalta(S, a.id, v); return 'Falta registrada.'; },
  });
}
function formFaltaFuncionario() {
  abrirForm({
    titulo: 'Ausência da equipe', botao: 'Registrar',
    valores: { data: HOJE },
    campos: [
      { nome: 'profissionalId', label: 'Profissional', tipo: 'select', full: true, opcoes: C.listarProfissionais(S, { ativo: true }).map((p) => [p.id, `${p.nome} (${FUNCAO_LABEL[p.funcao]})`]) },
      { nome: 'data', label: 'Data', tipo: 'date', req: true },
      { nome: 'justificada', label: 'Justificada (atestado, folga combinada…)', tipo: 'checkbox' },
      { nome: 'motivo', label: 'Motivo', full: true },
    ],
    onSalvar: (v) => { C.registrarFaltaFuncionario(S, v); return 'Ausência registrada.'; },
  });
}
function concluir(id) {
  const a = S.agendamentos.find((x) => x.id === id);
  C.alterarStatusAgendamento(S, id, 'concluido');
  persistir();
  render();
  if (a.valor > 0 && !S.cobrancas.some((c) => c.agendamentoId === a.id)) formCobranca({ pacienteId: a.pacienteId, agendamento: a });
  else toast('Atendimento concluído.');
}

// ---------- eventos ----------
const ACOES = {
  'novo-paciente': () => formPaciente(),
  'editar-paciente': (d) => formPaciente(d.id),
  'remover-paciente': (d) => confirmar('Remover paciente', `Remover <strong>${esc(nomePac(d.id))}</strong> e todo o histórico de consultas e cobranças? Não dá para desfazer.`, 'Remover', () => { C.removePaciente(S, d.id); ui.pacienteSel = null; return 'Paciente removido.'; }),
  'sel-paciente': (d) => { ui.pacienteSel = d.id; render(); },
  'ver-paciente': (d) => { ui.pacienteSel = d.id; ui.buscaPac = ''; ir('pacientes'); },
  'novo-ag': (d) => formAgendamento({ pacienteId: d.pac }),
  'editar-ag': (d) => formAgendamento({ id: d.id }),
  'cancelar-ag': (d) => { fecharModal(); confirmar('Cancelar consulta', 'A consulta fica marcada como cancelada e o horário é liberado.', 'Cancelar consulta', () => { C.alterarStatusAgendamento(S, d.id, 'cancelado'); return 'Consulta cancelada.'; }); },
  status: (d) => { C.alterarStatusAgendamento(S, d.id, d.v); persistir(); render(); toast('Consulta confirmada.'); },
  concluir: (d) => concluir(d.id),
  falta: (d) => formFalta(d.id),
  'falta-func': () => formFaltaFuncionario(),
  'rm-falta-func': (d) => confirmar('Excluir ausência', 'Excluir este registro de ausência?', 'Excluir', () => { S.faltasFuncionarios = S.faltasFuncionarios.filter((f) => f.id !== d.id); return 'Registro excluído.'; }),
  'novo-prof': () => formProfissional(),
  'editar-prof': (d) => formProfissional(d.id),
  'desativar-prof': (d) => confirmar('Desativar profissional', `${esc(nomePro(d.id))} deixa de aparecer para novos agendamentos. O histórico continua salvo.`, 'Desativar', () => { C.desativarProfissional(S, d.id); return 'Profissional desativado.'; }),
  'reativar-prof': (d) => { C.updateProfissional(S, d.id, { ativo: true }); persistir(); render(); toast('Profissional reativado.'); },
  'agenda-prof': (d) => { ui.agendaProf = d.id; ui.agendaModo = 'semana'; ir('agenda'); },
  'nova-cobranca': (d) => formCobranca({ pacienteId: d.pac }),
  pagar: (d) => formPagamento(d.id),
  'periodo-fat': (d) => { ui.periodoFat = d.v; render(); },
  'fin-aba': (d) => { ui.finAba = d.v; render(); },
  'fin-filtro': (d) => { ui.finFiltro = d.v; render(); },
  'faltas-per': (d) => { ui.faltasPeriodo = d.v; render(); },
  'ag-mover': (d) => { ui.agendaData = C.addDias(ui.agendaData, Number(d.v) * (ui.agendaModo === 'semana' ? 7 : 1)); render(); },
  'ag-hoje': () => { ui.agendaData = HOJE; render(); },
  'ag-modo': (d) => { ui.agendaModo = d.v; render(); },
};

document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-nav]');
  if (nav) { ir(nav.dataset.nav); return; }
  if (e.target.closest('[data-fechar]') || e.target === $('#modal-fundo')) { fecharModal(); return; }
  const el = e.target.closest('[data-acao]');
  if (el && ACOES[el.dataset.acao]) {
    e.preventDefault();
    try { ACOES[el.dataset.acao](el.dataset); } catch (err) { toast(err.message); }
  }
  if (!e.target.closest('.search')) $('#busca-res').classList.remove('aberto');
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharModal(); });
document.addEventListener('change', (e) => {
  if (e.target.id === 'ag-data' && e.target.value) { ui.agendaData = e.target.value; render(); }
  if (e.target.id === 'ag-prof') { ui.agendaProf = e.target.value; render(); }
  if (e.target.dataset.filtro) { ui.equipeFiltro[e.target.dataset.filtro] = e.target.value; render(); }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'filtro-pac') {
    ui.buscaPac = e.target.value;
    $('#lista-pac').innerHTML = listaPacientes(C.buscarPacientes(S, ui.buscaPac));
  }
  if (e.target.id === 'busca') {
    const box = $('#busca-res');
    const t = e.target.value.trim();
    if (!t) { box.classList.remove('aberto'); return; }
    const r = C.buscarPacientes(S, t).slice(0, 6);
    box.innerHTML = r.length ? r.map((p) => `<button data-acao="ver-paciente" data-id="${p.id}"><span>${esc(p.nome)}</span><span class="muted">${esc(p.telefone)}</span></button>`).join('') : '<div class="muted" style="padding:10px">Nenhum paciente encontrado.</div>';
    box.classList.add('aberto');
  }
});
$('#btn-menu').addEventListener('click', () => $('#sidebar').classList.toggle('aberta'));
$('#btn-reset').addEventListener('click', () => confirmar('Restaurar dados de exemplo', 'Isso apaga tudo o que foi cadastrado neste navegador e volta aos dados de demonstração.', 'Restaurar', () => {
  limpar(); S = gerarExemplo(HOJE); ui.pacienteSel = null; return 'Dados de exemplo restaurados.';
}));
$('#hoje-chip').textContent = dataLonga(HOJE);

render();
