/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/admin-logout
 * - Clears HttpOnly Admin Session Cookie cleanly
 * ============================================================================
 */

export async function onRequestPost() {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  headers.append(
    'Set-Cookie',
    'bg_admin_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'
  );
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}
