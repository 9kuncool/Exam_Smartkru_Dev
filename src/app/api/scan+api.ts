// ส่งรูปต่อไปยังตัวอ่านกระดาษคำตอบ (model/green/serve.py) ที่รันบนเครื่องเดียวกับ Expo server
const SCANNER_URL = process.env.SCANNER_URL ?? 'http://127.0.0.1:8765';

export async function POST(request: Request) {
  try {
    const response = await fetch(SCANNER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await request.text(),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  } catch {
    return Response.json({ error: 'scanner is not running' }, { status: 503 });
  }
}
