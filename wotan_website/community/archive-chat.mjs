import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const apiFile = new URL('../js/events.js', import.meta.url);
const source = await readFile(apiFile, 'utf8');
const match = source.match(/APPS_SCRIPT_URL\s*:\s*['"]([^'"]+)['"]/);
if (!match) throw new Error('Apps Script URL was not found in website config.');
const endpoint = match[1];
const archiveUrl = new URL('./archive/chat-history.json', import.meta.url);
let archive = { version:1, messages:[] };
try { archive = JSON.parse(await readFile(archiveUrl,'utf8')); } catch {}
const messages = Array.isArray(archive.messages) ? archive.messages : [];
let after = messages.length ? String(messages.at(-1).createdAt || '') : '';
let afterId = messages.length ? String(messages.at(-1).id || '') : '';
let added = 0;
for (let page=0; page<100; page++) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ action:'communityChatArchive', after, afterId, limit:'500' });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Chat archive API returned HTTP ${response.status}.`);
  const result = await response.json();
  if (!result.ok || !Array.isArray(result.messages)) throw new Error(result.error || 'Chat archive API returned invalid data.');
  messages.push(...result.messages);
  added += result.messages.length;
  if (!result.hasMore || !result.messages.length) break;
  after = result.nextAfter;
  afterId = result.nextAfterId;
}
if (!added) { console.log('No new messages.'); process.exit(0); }
const unique = new Map();
for (const message of messages) if (message && message.id) unique.set(String(message.id),message);
archive = { version:1, updatedAt:new Date().toISOString(), messages:[...unique.values()].sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)) || String(a.id).localeCompare(String(b.id))) };
await mkdir(new URL('./archive/',import.meta.url),{recursive:true});
await writeFile(archiveUrl,JSON.stringify(archive,null,2)+'\n','utf8');
execFileSync('git',['config','user.name','github-actions[bot]']);
execFileSync('git',['config','user.email','41898282+github-actions[bot]@users.noreply.github.com']);
execFileSync('git',['add','wotan_website/community/archive/chat-history.json']);
try { execFileSync('git',['commit','-m','Archive community chat history'],{stdio:'inherit'}); }
catch (error) { if (error.status !== 1) throw error; }
execFileSync('git',['push'],{stdio:'inherit'});
console.log(`Archived ${added} new messages.`);
