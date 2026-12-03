import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modes = process.argv.includes('--all') ? ['original', 'integration'] : [process.argv.includes('--integration') ? 'integration' : 'original'];
const dist = path.join(root, 'web/manager/dist');
try { await fs.access(path.join(dist, 'index.html')); }
catch { throw new Error('请先在本工作区运行 npm run build:preview -- --stage03。'); }
const escapeHtml = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function inline(value) {
  const tokens = [];
  const hold = html => '\u0000' + (tokens.push(html) - 1) + '\u0000';
  let text = escapeHtml(value);
  text = text.replace(/`([^`]+)`/g, (_, code) => hold('<code>' + code + '</code>'));
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => hold('<a href="' + href + '">' + label + '</a>'));
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return text.replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)]);
}

// The maintained checklist uses headings, paragraphs, tables, lists, fenced code and inline links.
// Rendering these locally keeps publication independent of PowerShell and added dependencies.
function renderChecklist(input) {
  const lines = input.split(/\r?\n/);
  const output = [];
  const tableCells = line => line.trim().slice(1, -1).split('|').map(cell => cell.trim());
  const startsBlock = line => /^(#{1,6} |```|\||\d+\. |[-*] )/.test(line);
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index++; continue; }
    if (line.startsWith('```')) {
      const code = [];
      index++;
      while (index < lines.length && !lines[index].startsWith('```')) code.push(lines[index++]);
      if (index === lines.length) throw new Error('清单代码块未闭合。');
      output.push('<pre><code>' + escapeHtml(code.join('\n')) + '</code></pre>');
      index++;
      continue;
    }
    const heading = /^(#{1,6}) (.+)$/.exec(line);
    if (heading) { const depth = heading[1].length; output.push('<h' + depth + '>' + inline(heading[2]) + '</h' + depth + '>'); index++; continue; }
    if (line.startsWith('|') && /^\|\s*:?-+/.test(lines[index + 1] || '')) {
      const headers = tableCells(line);
      const rows = [];
      index += 2;
      while (index < lines.length && lines[index].startsWith('|')) {
        const cells = tableCells(lines[index++]);
        if (cells.length !== headers.length) throw new Error('清单表格列数不一致：' + cells[0]);
        rows.push('<tr>' + cells.map(cell => '<td>' + inline(cell) + '</td>').join('') + '</tr>');
      }
      output.push('<table><thead><tr>' + headers.map(cell => '<th>' + inline(cell) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>');
      continue;
    }
    const list = /^(\d+\.|[-*]) (.+)$/.exec(line);
    if (list) {
      const ordered = /^\d/.test(list[1]);
      const pattern = ordered ? /^\d+\. (.+)$/ : /^[-*] (.+)$/;
      const items = [];
      while (index < lines.length) {
        const item = pattern.exec(lines[index]);
        if (!item) break;
        items.push('<li>' + inline(item[1]) + '</li>');
        index++;
      }
      const tag = ordered ? 'ol' : 'ul';
      output.push('<' + tag + '>' + items.join('') + '</' + tag + '>');
      continue;
    }
    if (line.startsWith('|')) throw new Error('清单存在没有表头的表格行：' + line.slice(0, 60));
    const paragraph = [line];
    index++;
    while (index < lines.length && lines[index].trim() && !startsBlock(lines[index])) paragraph.push(lines[index++]);
    output.push('<p>' + inline(paragraph.join('\n')) + '</p>');
  }
  return output.join('\n');
}

const template = await fs.readFile(path.join(root, 'scripts/publish-stage03-checklist.html'), 'utf8');

for (const mode of modes) {
  const integration = mode === 'integration';
  const source = path.join(root, 'docs/stages/stage-03', integration ? '集成人工验收清单.md' : '人工验收清单.md');
  const markdown = await fs.readFile(source, 'utf8');
  const ids = [...markdown.matchAll(/^\| (AC03-[ABC]\d{2}|样式 \d{2}) \|/gm)].map(match => match[1]);
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error('请至少列出一项本轮复验场景，且编号不得重复。');
  if (integration && JSON.stringify([...ids].sort()) !== JSON.stringify(['AC03-B09', 'AC03-B10', 'AC03-B12', 'AC03-B13', 'AC03-B14'])) {
    throw new Error('集成复验清单仅包含 B09、B10、B12、B13、B14 五项。');
  }
  let pageTemplate = template;
  if (integration) {
    const replacements = [
      ['Stage03 人工验收清单 V1.7 · 大光路智慧社区', 'Stage03 集成人工复验清单 · 大光路智慧社区'],
      ['V1.7 复验结果保存在当前浏览器，V1.6 结果仍存于原保存键。下载已填清单，即可把结果和修改建议一起交回。', '本页仅记录集成版本的五项人工复验，结果保存在当前浏览器的独立保存键。原 Stage03 V1.7 结果保持不变。下载已填清单，即可把结果和修改建议一起交回。'],
      ['stage03-acceptance-v1.7-20261203', 'stage03-integration-acceptance-20261203'],
      ['Stage03-空白验收清单.md', 'Stage03-集成空白验收清单.md'],
      ['Stage03-人工验收结果.md', 'Stage03-集成人工验收结果.md'],
    ];
    for (const [from, to] of replacements) {
      if (!pageTemplate.includes(from)) throw new Error('清单模板参数已变化，请核对集成发布配置：' + from);
      pageTemplate = pageTemplate.replace(from, to);
    }
  }
  const folderName = integration ? 'stage03-integration-acceptance' : 'stage03-acceptance';
  const folder = path.join(dist, folderName);
  const html = pageTemplate.replace('<!--CHECKLIST-->', renderChecklist(markdown))
    .replace('<!--MARKDOWN-SOURCE-->', JSON.stringify(markdown).replace(/</g, '\u003c'));
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, 'index.html'), html, 'utf8');
  await fs.copyFile(source, path.join(folder, 'source.md'));
  console.log((integration ? 'Stage03 集成复验' : 'Stage03 V1.7') + ' 填写页已生成（' + ids.length + ' 项）：/web/' + folderName + '/index.html');
}
