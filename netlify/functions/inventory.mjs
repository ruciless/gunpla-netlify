import { getStore } from '@netlify/blobs';

const STORE_NAME = 'gunpla-inventory';
const DATA_KEY = 'collection-v1';

export default async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const configuredKey = process.env.INVENTORY_ACCESS_KEY;
  if (!configuredKey) {
    return json({ error: 'Netlify 환경변수 INVENTORY_ACCESS_KEY가 설정되지 않았습니다.' }, 500);
  }

  const suppliedKey = request.headers.get('x-inventory-key') || '';
  if (!safeEqual(suppliedKey, configuredKey)) {
    return json({ error: '접속 키가 올바르지 않습니다.' }, 401);
  }

  try {
    const store = getStore({ name: STORE_NAME, consistency: 'strong' });

    if (request.method === 'GET') {
      const data = await store.get(DATA_KEY, { type: 'json', consistency: 'strong' });
      return json(data === null ? { found: false } : { found: true, data }, 200);
    }

    if (request.method === 'PUT') {
      let payload;
      try {
        payload = await request.json();
      } catch {
        return json({ error: '요청 본문이 올바른 JSON이 아닙니다.' }, 400);
      }

      if (
        !payload ||
        payload.format !== 'pramodel-manager-backup' ||
        !Array.isArray(payload.items) ||
        !Array.isArray(payload.grades)
      ) {
        return json({ error: '목록 데이터 형식이 올바르지 않습니다.' }, 400);
      }
      if (payload.items.length > 10000 || payload.grades.length > 200) {
        return json({ error: '저장 가능한 데이터 범위를 초과했습니다.' }, 413);
      }

      await store.setJSON(DATA_KEY, {
        format: 'pramodel-manager-backup',
        version: 1,
        updatedAt: new Date().toISOString(),
        items: payload.items,
        grades: payload.grades,
      });
      return json({ ok: true, itemCount: payload.items.length, savedAt: new Date().toISOString() }, 200);
    }

    return json({ error: '지원하지 않는 요청 방식입니다.' }, 405, { Allow: 'GET, PUT, OPTIONS' });
  } catch (error) {
    console.error('Inventory function error:', error);
    return json({ error: '클라우드 저장소 처리 중 오류가 발생했습니다.' }, 500);
  }
};

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Inventory-Key',
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Cache-Control': 'no-store',
  };
}

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(),
      ...extraHeaders,
    },
  });
}
