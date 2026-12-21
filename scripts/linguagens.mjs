// Soma o código por linguagem dos meus repositórios públicos e desenha o gráfico do README.
// Roda toda semana pelo GitHub Actions (.github/workflows/linguagens.yml).
import { writeFile } from 'node:fs/promises';

const USUARIO = 'juancerqueiramiranda';
const CORES = { JavaScript: '#f1e05a', TypeScript: '#3178c6', CSS: '#8a5cc2', HTML: '#e34c26', Rust: '#dea584', Python: '#4b8bbe', Java: '#b07219', PHP: '#7a86b8', 'C++': '#f34b7d', C: '#8a8a8a', 'C#': '#2f9e44' };
const TEMAS = { claro: { texto: '#1f2328', fraco: '#59636e' }, escuro: { texto: '#f0f6fc', fraco: '#9198a1' } };

async function api(caminho) {
  const headers = { accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com${caminho}`, { headers });
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status} em ${caminho}`);
  return r.json();
}

async function somar() {
  // Para testar sem internet: LINGUAGENS='{"JavaScript":100}'
  if (process.env.LINGUAGENS) return JSON.parse(process.env.LINGUAGENS);
  const repos = await api(`/users/${USUARIO}/repos?type=owner&per_page=100`);
  const total = {};
  // Fica de fora o que é cópia de outra pessoa e o próprio repositório do perfil
  for (const repo of repos.filter((r) => !r.fork && r.name !== USUARIO)) {
    for (const [nome, bytes] of Object.entries(await api(`/repos/${repo.full_name}/languages`))) total[nome] = (total[nome] || 0) + bytes;
  }
  return total;
}

function desenhar(itens, tema) {
  const L = 480, porLinha = 3, altura = 34 + Math.ceil(itens.length / porLinha) * 28;
  let x = 0;
  const barra = itens.map(({ nome, parte }) => {
    const r = `<rect x="${x.toFixed(2)}" width="${(parte * L).toFixed(2)}" height="14" fill="${CORES[nome] || '#8b949e'}"/>`;
    x += parte * L;
    return r;
  }).join('');
  const legenda = itens.map(({ nome, parte }, i) => {
    const cx = (i % porLinha) * (L / porLinha), cy = 44 + Math.floor(i / porLinha) * 28;
    const pct = (parte * 100).toFixed(1).replace('.', ',');
    return `<circle cx="${cx + 6}" cy="${cy - 5}" r="5.5" fill="${CORES[nome] || '#8b949e'}"/><text x="${cx + 19}" y="${cy}" fill="${tema.texto}">${nome} <tspan fill="${tema.fraco}">${pct}%</tspan></text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${altura}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif" font-size="15"><clipPath id="b"><rect width="${L}" height="14" rx="7"/></clipPath><g clip-path="url(#b)">${barra}</g>${legenda}</svg>\n`;
}

const total = await somar();
const soma = Object.values(total).reduce((a, b) => a + b, 0);
if (!soma) throw new Error('Nenhuma linguagem encontrada');
const itens = Object.entries(total).map(([nome, bytes]) => ({ nome, parte: bytes / soma })).sort((a, b) => b.parte - a.parte).slice(0, 6);
for (const [nome, tema] of Object.entries(TEMAS)) await writeFile(new URL(`../img/linguagens-${nome}.svg`, import.meta.url), desenhar(itens, tema));
console.log(itens.map((i) => `${i.nome} ${(i.parte * 100).toFixed(1)}%`).join(', '));
