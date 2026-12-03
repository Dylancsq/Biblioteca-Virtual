/* Biblioteca SESC Online — protótipo de demonstração
   Dados salvos no localStorage do navegador (sem servidor). */
'use strict';

const STORE_KEY = 'sesc-biblioteca-v1';
const SESSION_KEY = 'sesc-biblioteca-sessao';
const DIAS_RETIRADA = 3;      // prazo para retirar um livro reservado
const DIAS_EMPRESTIMO = 14;   // prazo do empréstimo
const DIAS_RENOVACAO = 7;     // prazo extra ao renovar
const MAX_ATIVOS = 3;         // limite de livros por usuário

const UNIDADES = ['Unidade Centro', 'Unidade Norte', 'Unidade Sul'];
const CATEGORIAS = ['Romance', 'Clássicos', 'Infantojuvenil', 'História', 'Ciências'];

const USUARIOS = [
  { carteirinha: '1001', nome: 'Maria Silva', validade: '2027-12-31' },
  { carteirinha: '1002', nome: 'João Souza', validade: '2027-06-30' },
  { carteirinha: '1003', nome: 'Ana Lima', validade: '2027-03-31' },
  { carteirinha: '1004', nome: 'Carlos Pereira', validade: '2025-01-31' } // vencida (demonstração)
];
const FUNCIONARIO = { usuario: 'func', senha: 'sesc123', nome: 'Atendente da Biblioteca' };

const LIVROS = [
  { id: 1, titulo: 'Dom Casmurro', autor: 'Machado de Assis', cat: 'Clássicos', unidade: UNIDADES[0], exemplares: 1, cor: '#0b4f8a' },
  { id: 2, titulo: 'Capitães da Areia', autor: 'Jorge Amado', cat: 'Romance', unidade: UNIDADES[0], exemplares: 2, cor: '#c2571a' },
  { id: 3, titulo: 'Vidas Secas', autor: 'Graciliano Ramos', cat: 'Romance', unidade: UNIDADES[1], exemplares: 1, cor: '#a8741a' },
  { id: 4, titulo: 'A Hora da Estrela', autor: 'Clarice Lispector', cat: 'Romance', unidade: UNIDADES[1], exemplares: 1, cor: '#7b3f98' },
  { id: 5, titulo: 'O Cortiço', autor: 'Aluísio Azevedo', cat: 'Clássicos', unidade: UNIDADES[2], exemplares: 2, cor: '#2f7d5b' },
  { id: 6, titulo: 'Grande Sertão: Veredas', autor: 'Guimarães Rosa', cat: 'Clássicos', unidade: UNIDADES[0], exemplares: 1, cor: '#8a4b2a' },
  { id: 7, titulo: 'Memórias Póstumas de Brás Cubas', autor: 'Machado de Assis', cat: 'Clássicos', unidade: UNIDADES[2], exemplares: 2, cor: '#37588a' },
  { id: 8, titulo: 'Quarto de Despejo', autor: 'Carolina Maria de Jesus', cat: 'História', unidade: UNIDADES[1], exemplares: 2, cor: '#b03a48' },
  { id: 9, titulo: 'Casa-Grande & Senzala', autor: 'Gilberto Freyre', cat: 'História', unidade: UNIDADES[0], exemplares: 1, cor: '#5c6b2f' },
  { id: 10, titulo: 'O Pequeno Príncipe', autor: 'Antoine de Saint-Exupéry', cat: 'Infantojuvenil', unidade: UNIDADES[2], exemplares: 3, cor: '#1f8aa8' },
  { id: 11, titulo: 'Reinações de Narizinho', autor: 'Monteiro Lobato', cat: 'Infantojuvenil', unidade: UNIDADES[1], exemplares: 2, cor: '#d0841f' },
  { id: 12, titulo: 'Sapiens: Uma Breve História da Humanidade', autor: 'Yuval Noah Harari', cat: 'História', unidade: UNIDADES[0], exemplares: 2, cor: '#3d4f63' },
  { id: 13, titulo: 'Uma Breve História do Tempo', autor: 'Stephen Hawking', cat: 'Ciências', unidade: UNIDADES[2], exemplares: 1, cor: '#27386b' },
  { id: 14, titulo: 'O Mundo Assombrado pelos Demônios', autor: 'Carl Sagan', cat: 'Ciências', unidade: UNIDADES[1], exemplares: 1, cor: '#5a2f6b' }
];

/* ---------- datas ---------- */
const pad = n => String(n).padStart(2, '0');
const isoDe = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hojeISO = () => isoDe(new Date());
const somaDias = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return isoDe(d); };
const somaDiasA = (iso, n) => { const [a, m, d] = iso.split('-').map(Number); const x = new Date(a, m - 1, d, 12); x.setDate(x.getDate() + n); return isoDe(x); };
const br = iso => iso.split('-').reverse().join('/');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- estado ---------- */
let S;

function dadosIniciais() {
  return {
    proximoId: 5,
    notifs: [],
    reservas: [
      { id: 1, livroId: 1, carteirinha: '1003', status: 'emprestado', criadoEm: somaDias(-9), vence: somaDias(5), renovacoes: 0 },
      { id: 2, livroId: 1, carteirinha: '1002', status: 'fila', criadoEm: somaDias(-2) },
      { id: 3, livroId: 4, carteirinha: '1001', status: 'emprestado', criadoEm: somaDias(-12), vence: somaDias(2), renovacoes: 0 },
      { id: 4, livroId: 2, carteirinha: '1003', status: 'emprestado', criadoEm: somaDias(-18), vence: somaDias(-2), renovacoes: 0 }
    ]
  };
}

function salvar() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* ignora */ } }
function carregar() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) { S = JSON.parse(raw); return; } } catch (e) { /* usa padrão */ }
  S = dadosIniciais();
  salvar();
}

/* ---------- regras de negócio ---------- */
const livro = id => LIVROS.find(l => l.id === id);
const usuario = c => USUARIOS.find(u => u.carteirinha === c);
const ATIVOS = ['fila', 'pronta', 'emprestado'];

const ocupados = id => S.reservas.filter(r => r.livroId === id && (r.status === 'pronta' || r.status === 'emprestado')).length;
const livres = l => l.exemplares - ocupados(l.id);
const filaDe = id => S.reservas.filter(r => r.livroId === id && r.status === 'fila').sort((a, b) => a.id - b.id);
const posicao = r => filaDe(r.livroId).findIndex(x => x.id === r.id) + 1;
const ativosDe = c => S.reservas.filter(r => r.carteirinha === c && ATIVOS.includes(r.status));
const atrasado = r => r.status === 'emprestado' && r.vence < hojeISO();

function notificar(carteirinha, msg) {
  S.notifs.unshift({ id: Date.now() + Math.random(), carteirinha, msg, data: hojeISO(), lida: false });
}

/* Quando sobra exemplar, o primeiro da fila passa a "pronta" (retirada reservada). */
function promoverFila(livroId) {
  const l = livro(livroId);
  while (livres(l) > 0 && filaDe(livroId).length > 0) {
    const r = filaDe(livroId)[0];
    r.status = 'pronta';
    r.retirarAte = somaDias(DIAS_RETIRADA);
    notificar(r.carteirinha, `Sua vez chegou! "${l.titulo}" está reservado para você na ${l.unidade}. Retire até ${br(r.retirarAte)}.`);
  }
}

/* Reservas prontas que passaram do prazo de retirada voltam para a fila do próximo. */
function expirarReservas() {
  let mudou = false;
  S.reservas.filter(r => r.status === 'pronta' && r.retirarAte < hojeISO()).forEach(r => {
    r.status = 'cancelado';
    notificar(r.carteirinha, `Sua reserva de "${livro(r.livroId).titulo}" expirou por falta de retirada.`);
    promoverFila(r.livroId);
    mudou = true;
  });
  if (mudou) salvar();
}

function solicitar(carteirinha, livroId) {
  const u = usuario(carteirinha), l = livro(livroId);
  if (!u || !l) return { ok: false, msg: 'Dados inválidos.' };
  if (u.validade < hojeISO()) return { ok: false, msg: 'Sua carteirinha está vencida. Procure o atendimento para renová-la.' };
  if (ativosDe(carteirinha).some(r => r.livroId === livroId)) return { ok: false, msg: 'Você já tem uma solicitação ativa para este livro.' };
  if (ativosDe(carteirinha).length >= MAX_ATIVOS) return { ok: false, msg: `Limite de ${MAX_ATIVOS} livros simultâneos atingido.` };
  const r = { id: S.proximoId++, livroId, carteirinha, status: 'fila', criadoEm: hojeISO() };
  S.reservas.push(r);
  promoverFila(livroId);
  salvar();
  if (r.status === 'pronta') return { ok: true, msg: `Reservado! Retire "${l.titulo}" na ${l.unidade} até ${br(r.retirarAte)}.` };
  return { ok: true, msg: `Você entrou na fila de "${l.titulo}": posição ${posicao(r)}.` };
}

function cancelar(id) {
  const r = S.reservas.find(x => x.id === id);
  if (!r || !['fila', 'pronta'].includes(r.status)) return { ok: false, msg: 'Não é possível cancelar.' };
  r.status = 'cancelado';
  promoverFila(r.livroId);
  salvar();
  return { ok: true, msg: 'Solicitação cancelada.' };
}

function confirmarRetirada(id) {
  const r = S.reservas.find(x => x.id === id);
  if (!r || r.status !== 'pronta') return { ok: false, msg: 'Reserva não está pronta para retirada.' };
  r.status = 'emprestado';
  r.vence = somaDias(DIAS_EMPRESTIMO);
  r.renovacoes = 0;
  notificar(r.carteirinha, `Empréstimo de "${livro(r.livroId).titulo}" confirmado. Devolva até ${br(r.vence)}.`);
  salvar();
  return { ok: true, msg: `Retirada confirmada. Devolução em ${br(r.vence)}.` };
}

function devolver(id) {
  const r = S.reservas.find(x => x.id === id);
  if (!r || r.status !== 'emprestado') return { ok: false, msg: 'Empréstimo não encontrado.' };
  const antes = new Set(S.reservas.filter(x => x.status === 'pronta').map(x => x.id));
  r.status = 'devolvido';
  r.devolvidoEm = hojeISO();
  promoverFila(r.livroId);
  salvar();
  const prox = S.reservas.find(x => x.status === 'pronta' && !antes.has(x.id));
  return { ok: true, msg: prox ? `Devolução registrada. ${usuario(prox.carteirinha).nome} foi avisado(a) para retirar.` : 'Devolução registrada.' };
}

function renovar(id) {
  const r = S.reservas.find(x => x.id === id);
  if (!r || r.status !== 'emprestado') return { ok: false, msg: 'Empréstimo não encontrado.' };
  if (atrasado(r)) return { ok: false, msg: 'Empréstimo em atraso não pode ser renovado. Devolva o livro.' };
  if ((r.renovacoes || 0) >= 1) return { ok: false, msg: 'Este empréstimo já foi renovado uma vez.' };
  if (filaDe(r.livroId).length > 0) return { ok: false, msg: 'Há pessoas na fila deste livro, então não é possível renovar.' };
  r.vence = somaDiasA(r.vence, DIAS_RENOVACAO);
  r.renovacoes = 1;
  salvar();
  return { ok: true, msg: `Renovado! Nova data de devolução: ${br(r.vence)}.` };
}

/* ---------- interface ---------- */
let sessao = null;       // { papel: 'usuario'|'func', carteirinha?, nome }
let aba = 'catalogo';
let abaLogin = 'usuario';
const ui = { q: '', cat: '', unidade: '', livres: false };

const $ = s => document.querySelector(s);

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.remove('show'), 3400);
}

function statusBadge(r) {
  if (r.status === 'fila') return `<span class="badge b-wait">Na fila · ${posicao(r)}º lugar</span>`;
  if (r.status === 'pronta') return `<span class="badge b-info">Pronto para retirar até ${br(r.retirarAte)}</span>`;
  if (r.status === 'emprestado') return atrasado(r)
    ? `<span class="badge b-no">Em atraso desde ${br(r.vence)}</span>`
    : `<span class="badge b-ok">Emprestado · devolver até ${br(r.vence)}</span>`;
  if (r.status === 'devolvido') return `<span class="badge b-gray">Devolvido em ${br(r.devolvidoEm)}</span>`;
  return '<span class="badge b-gray">Cancelado</span>';
}

function naoLidas() { return S.notifs.filter(n => n.carteirinha === sessao.carteirinha && !n.lida).length; }

function renderTopo() {
  const box = $('#userbox'), nav = $('#nav');
  if (!sessao) { box.innerHTML = ''; nav.innerHTML = ''; return; }
  box.innerHTML = `<span>Olá, <b>${esc(sessao.nome)}</b>${sessao.papel === 'usuario' ? ` · carteirinha ${esc(sessao.carteirinha)}` : ' (funcionário)'}</span>
    <button class="btn sec" data-act="sair">Sair</button>`;
  const abas = sessao.papel === 'usuario'
    ? [['catalogo', 'Catálogo'], ['minhas', 'Minhas reservas'], ['avisos', 'Avisos' + (naoLidas() ? `<span class="badge-n">${naoLidas()}</span>` : '')]]
    : [['painel', 'Painel de atendimento'], ['catalogo', 'Acervo']];
  nav.innerHTML = abas.map(([id, nome]) => `<button class="${aba === id ? 'on' : ''}" data-aba="${id}">${nome}</button>`).join('');
}

function renderLogin() {
  const u = abaLogin === 'usuario';
  $('#app').innerHTML = `
  <div class="login">
    <div class="seg">
      <button class="btn ${u ? '' : 'sec'}" data-login-aba="usuario">Sou usuário</button>
      <button class="btn ${u ? 'sec' : ''}" data-login-aba="func">Sou funcionário</button>
    </div>
    <form id="form-login">
      ${u ? `<label for="f1">Número da carteirinha SESC</label><input id="f1" inputmode="numeric" placeholder="Ex.: 1001" autocomplete="off" required>`
          : `<label for="f1">Usuário</label><input id="f1" autocomplete="off" required>
             <label for="f2">Senha</label><input id="f2" type="password" required>`}
      <p><button class="btn full" type="submit">Entrar</button></p>
    </form>
    <div class="hint"><b>Contas de demonstração</b><br>
      ${u ? USUARIOS.map(x => `<button class="btn sec" data-fill="${x.carteirinha}">${esc(x.nome.split(' ')[0])} (${x.carteirinha})${x.validade < hojeISO() ? ' · vencida' : ''}</button>`).join('')
          : `<button class="btn sec" data-fill-func="1">Preencher: func / sesc123</button>`}
    </div>
  </div>`;
}

function filtrarLivros() {
  const q = ui.q.trim().toLowerCase();
  return LIVROS.filter(l =>
    (!q || l.titulo.toLowerCase().includes(q) || l.autor.toLowerCase().includes(q)) &&
    (!ui.cat || l.cat === ui.cat) && (!ui.unidade || l.unidade === ui.unidade) &&
    (!ui.livres || livres(l) > 0));
}

function cardLivro(l) {
  const lv = livres(l), fila = filaDe(l.id).length;
  const meu = sessao.papel === 'usuario' ? ativosDe(sessao.carteirinha).find(r => r.livroId === l.id) : null;
  const disp = lv > 0
    ? `<span class="badge b-ok">Disponível · ${lv} de ${l.exemplares}</span>`
    : `<span class="badge b-no">Indisponível${fila ? ` · ${fila} na fila` : ''}</span>`;
  let acao = '';
  if (sessao.papel === 'usuario') {
    if (meu) acao = `<button class="btn sec full" disabled>${meu.status === 'fila' ? 'Você está na fila' : meu.status === 'pronta' ? 'Reservado para você' : 'Está com você'}</button>`;
    else if (lv > 0 && fila === 0) acao = `<button class="btn full" data-act="solicitar" data-id="${l.id}">Reservar</button>`;
    else acao = `<button class="btn sec full" data-act="solicitar" data-id="${l.id}">Entrar na fila</button>`;
  }
  return `<article class="book">
    <div class="cover" style="background:linear-gradient(145deg,${l.cor},${l.cor}aa)">${esc(l.titulo)}</div>
    <div class="info"><strong>${esc(l.titulo)}</strong><small>${esc(l.autor)}</small>
      <small>${esc(l.cat)} · ${esc(l.unidade)}</small>${disp}
      <div class="actions">${acao}</div></div></article>`;
}

function renderLista() {
  const el = $('#lista');
  if (!el) return;
  const arr = filtrarLivros();
  el.innerHTML = arr.length ? arr.map(cardLivro).join('') : '<div class="empty" style="grid-column:1/-1">Nenhum livro encontrado com esses filtros.</div>';
}

function viewCatalogo() {
  $('#app').innerHTML = `<section><h2>Catálogo de livros</h2>
    <div class="filters">
      <input id="q" type="search" placeholder="Buscar por título ou autor" value="${esc(ui.q)}">
      <select id="cat"><option value="">Todas as categorias</option>${CATEGORIAS.map(c => `<option ${ui.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <select id="unidade"><option value="">Todas as unidades</option>${UNIDADES.map(c => `<option ${ui.unidade === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <label class="chk"><input type="checkbox" id="livres" ${ui.livres ? 'checked' : ''}> Só disponíveis</label>
    </div><div id="lista" class="grid"></div></section>`;
  renderLista();
  $('#q').oninput = e => { ui.q = e.target.value; renderLista(); };
  $('#cat').onchange = e => { ui.cat = e.target.value; renderLista(); };
  $('#unidade').onchange = e => { ui.unidade = e.target.value; renderLista(); };
  $('#livres').onchange = e => { ui.livres = e.target.checked; renderLista(); };
}

function linhaReserva(r, comAcoes) {
  const l = livro(r.livroId);
  let btns = '';
  if (comAcoes) {
    if (r.status === 'emprestado') btns += `<button class="btn sec" data-act="renovar" data-id="${r.id}">Renovar</button>`;
    if (r.status === 'fila' || r.status === 'pronta') btns += `<button class="btn warn" data-act="cancelar" data-id="${r.id}">Cancelar</button>`;
  }
  return `<div class="row"><div class="meta"><strong>${esc(l.titulo)}</strong><small>${esc(l.autor)} · ${esc(l.unidade)}</small>${statusBadge(r)}</div><div class="btns">${btns}</div></div>`;
}

function viewMinhas() {
  const minhas = S.reservas.filter(r => r.carteirinha === sessao.carteirinha).sort((a, b) => b.id - a.id);
  const ativas = minhas.filter(r => ATIVOS.includes(r.status)), hist = minhas.filter(r => !ATIVOS.includes(r.status));
  $('#app').innerHTML = `<section><h2>Minhas reservas e empréstimos</h2>
    <div class="list">${ativas.length ? ativas.map(r => linhaReserva(r, true)).join('') : '<div class="empty">Você não tem solicitações ativas. Que tal escolher um livro no catálogo?</div>'}</div>
    ${hist.length ? `<h3>Histórico</h3><div class="list">${hist.map(r => linhaReserva(r, false)).join('')}</div>` : ''}</section>`;
}

function viewAvisos() {
  const ns = S.notifs.filter(n => n.carteirinha === sessao.carteirinha);
  $('#app').innerHTML = `<section><h2>Avisos</h2><div class="list">${ns.length ? ns.map(n => `<div class="notif ${n.lida ? '' : 'new'}">${esc(n.msg)}<br><small>${br(n.data)}</small></div>`).join('') : '<div class="empty">Nenhum aviso por enquanto.</div>'}</div></section>`;
  ns.forEach(n => { n.lida = true; });
  salvar();
  renderTopo();
}

function viewPainel() {
  const prontas = S.reservas.filter(r => r.status === 'pronta');
  const emp = S.reservas.filter(r => r.status === 'emprestado').sort((a, b) => a.vence.localeCompare(b.vence));
  const fila = S.reservas.filter(r => r.status === 'fila');
  const atr = emp.filter(atrasado);
  const nome = r => esc(usuario(r.carteirinha).nome);
  const livrosComFila = LIVROS.filter(l => filaDe(l.id).length);
  $('#app').innerHTML = `<section><h2>Painel de atendimento</h2>
    <div class="stats">
      <div class="stat"><b>${LIVROS.length}</b><span>títulos no acervo</span></div>
      <div class="stat"><b>${emp.length}</b><span>empréstimos ativos</span></div>
      <div class="stat"><b>${prontas.length}</b><span>aguardando retirada</span></div>
      <div class="stat"><b>${fila.length}</b><span>pessoas em fila</span></div>
      <div class="stat ${atr.length ? 'alert' : ''}"><b>${atr.length}</b><span>em atraso</span></div>
    </div>
    <h3>Aguardando retirada</h3>
    <div class="list">${prontas.length ? prontas.map(r => `<div class="row"><div class="meta"><strong>${esc(livro(r.livroId).titulo)}</strong><small>${nome(r)} · carteirinha ${r.carteirinha}</small>${statusBadge(r)}</div>
      <div class="btns"><button class="btn ok" data-act="retirar" data-id="${r.id}">Confirmar retirada</button><button class="btn warn" data-act="cancelar" data-id="${r.id}">Cancelar</button></div></div>`).join('') : '<div class="empty">Nenhuma reserva aguardando retirada.</div>'}</div>
    <h3>Empréstimos em andamento</h3>
    ${emp.length ? `<div class="scroll"><table><thead><tr><th>Livro</th><th>Usuário</th><th>Devolução</th><th></th></tr></thead><tbody>${emp.map(r => `<tr><td>${esc(livro(r.livroId).titulo)}</td><td>${nome(r)} (${r.carteirinha})</td><td>${statusBadge(r)}</td><td><button class="btn" data-act="devolver" data-id="${r.id}">Registrar devolução</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhum empréstimo ativo.</div>'}
    <h3>Filas de espera</h3>
    <div class="list">${livrosComFila.length ? livrosComFila.map(l => `<div class="row"><div class="meta"><strong>${esc(l.titulo)}</strong><small>${filaDe(l.id).map((r, i) => `${i + 1}º ${esc(usuario(r.carteirinha).nome)}`).join(' · ')}</small></div></div>`).join('') : '<div class="empty">Nenhuma fila no momento.</div>'}</div>
  </section>`;
}

function render() {
  if (!sessao) { renderTopo(); renderLogin(); return; }
  if (sessao.papel === 'func' && !['painel', 'catalogo'].includes(aba)) aba = 'painel';
  if (sessao.papel === 'usuario' && !['catalogo', 'minhas', 'avisos'].includes(aba)) aba = 'catalogo';
  renderTopo();
  if (aba === 'catalogo') viewCatalogo();
  else if (aba === 'minhas') viewMinhas();
  else if (aba === 'avisos') viewAvisos();
  else viewPainel();
}

function executar(res) { toast(res.msg); render(); }

function aoClicar(e) {
  const t = e.target.closest('button');
  if (!t) return;
  const id = Number(t.dataset.id);
  if (t.dataset.aba) { aba = t.dataset.aba; render(); }
  else if (t.dataset.loginAba) { abaLogin = t.dataset.loginAba; renderLogin(); }
  else if (t.dataset.fill) { $('#f1').value = t.dataset.fill; }
  else if (t.dataset.fillFunc) { $('#f1').value = FUNCIONARIO.usuario; $('#f2').value = FUNCIONARIO.senha; }
  else if (t.dataset.act === 'sair') { sessao = null; sessionStorage.removeItem(SESSION_KEY); aba = 'catalogo'; render(); }
  else if (t.dataset.act === 'solicitar') executar(solicitar(sessao.carteirinha, id));
  else if (t.dataset.act === 'cancelar') executar(cancelar(id));
  else if (t.dataset.act === 'renovar') executar(renovar(id));
  else if (t.dataset.act === 'retirar') executar(confirmarRetirada(id));
  else if (t.dataset.act === 'devolver') executar(devolver(id));
  else if (t.dataset.act === 'reset') {
    if (confirm('Restaurar os dados de demonstração? Todas as alterações serão perdidas.')) {
      S = dadosIniciais(); salvar(); toast('Dados de demonstração restaurados.'); render();
    }
  }
}

function aoEnviarLogin(e) {
  e.preventDefault();
  const f1 = $('#f1').value.trim();
  if (abaLogin === 'usuario') {
    const u = usuario(f1);
    if (!u) return toast('Carteirinha não encontrada.');
    sessao = { papel: 'usuario', carteirinha: u.carteirinha, nome: u.nome };
    aba = 'catalogo';
    if (u.validade < hojeISO()) toast('Atenção: sua carteirinha está vencida. Você poderá consultar, mas não reservar.');
  } else {
    if (f1 !== FUNCIONARIO.usuario || $('#f2').value !== FUNCIONARIO.senha) return toast('Usuário ou senha incorretos.');
    sessao = { papel: 'func', nome: FUNCIONARIO.nome };
    aba = 'painel';
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessao));
  render();
}

function iniciar() {
  carregar();
  expirarReservas();
  try { sessao = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { sessao = null; }
  if (sessao) aba = sessao.papel === 'func' ? 'painel' : 'catalogo';
  document.addEventListener('click', aoClicar);
  document.addEventListener('submit', e => { if (e.target.id === 'form-login') aoEnviarLogin(e); });
  render();
}

if (typeof document !== 'undefined') iniciar();
if (typeof module !== 'undefined') {
  module.exports = {
    setState: s => { S = s; }, getState: () => S, dadosIniciais,
    solicitar, cancelar, confirmarRetirada, devolver, renovar, posicao, filaDe, livres, livro
  };
}
