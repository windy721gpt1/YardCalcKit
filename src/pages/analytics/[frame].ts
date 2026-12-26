// A form-free document for PVUV. Only generated when PVUV is enabled.
export function getStaticPaths() {
  return import.meta.env.YARD_PVUV ? [{ params: { frame: 'pvuv.html' } }] : []
}

export function GET() {
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Analytics</title></head><body></body></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )
}
