const REPO = 'ruciless/gunpla-inventory';
const PATH = 'inventory.json';
const API = `https://api.github.com/repos/${REPO}/contents/${PATH}`;

exports.handler = async (event) => {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return json(500, { error: 'Netlify 환경변수 GITHUB_TOKEN이 설정되지 않았습니다.' });
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28'
  };
  try {
    if (event.httpMethod === 'GET') {
      const upstream = await fetch(API, { headers });
      if (!upstream.ok) return json(upstream.status, { error: `GitHub 읽기 실패: ${upstream.status}` });
      const file = await upstream.json();
      const decoded = Buffer.from(file.content.replace(/\n/g, ''), 'base64').toString('utf8');
      return json(200, JSON.parse(decoded), { 'Cache-Control': 'no-store' });
    }
    if (event.httpMethod === 'PUT') {
      let payload;
      try { payload = JSON.parse(event.body || '{}'); }
      catch { return json(400, { error: '요청 JSON 형식이 올바르지 않습니다.' }); }
      if (!payload || payload.format !== 'pramodel-manager-backup' || !Array.isArray(payload.items) || !Array.isArray(payload.grades)) {
        return json(400, { error: '목록 데이터 형식이 올바르지 않습니다.' });
      }
      const current = await fetch(API, { headers });
      if (!current.ok) return json(current.status, { error: `GitHub 파일 확인 실패: ${current.status}` });
      const currentFile = await current.json();
      const content = Buffer.from(JSON.stringify(payload, null, 2), 'utf8').toString('base64');
      const update = await fetch(API, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Auto-save Gunpla inventory', content, sha: currentFile.sha, branch: 'main' })
      });
      const result = await update.json();
      if (!update.ok) return json(update.status, { error: result.message || 'GitHub 저장에 실패했습니다.' });
      return json(200, { ok: true, commit: result.commit && result.commit.sha });
    }
    return json(405, { error: '허용되지 않은 요청입니다.' }, { Allow: 'GET, PUT' });
  } catch (error) {
    return json(500, { error: error.message || '서버 오류' });
  }
};

function json(statusCode, body, extraHeaders = {}) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders },
    body: JSON.stringify(body)
  };
}
