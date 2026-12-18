import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const q=JSON.parse(await fs.readFile('src/content/offairReplayQuestions.json','utf8'));const html=await fs.readFile('src/staging/off-air-survey/index.html','utf8');
for(const key of ['values','topics','formats']){assert.equal(q[key].length,8);assert.deepEqual(JSON.parse(html.match(new RegExp('const '+key+'=(\\[[^\\n]+\\]);'))[1]),q[key]);}
assert.equal(q.topics.at(-1),'Other');assert.equal(q.formats.at(-1),'Other');
console.log('PASS eight choices per question; preview and saved questionnaire agree');
