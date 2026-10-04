import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function forwardRequest(request: Request, context: RouteContext) {
  const apiKey = process.env.API_KEY;
  const configuredApiHost = process.env.API_HOST;
  const configuredApiBase = process.env.API_BASE ?? '/api';

  if (!apiKey || !configuredApiHost) {
    console.error('Backend API proxy requires API_KEY and API_HOST.');
    return NextResponse.json(
      { message: 'API service is not configured.' },
      { status: 500 },
    );
  }

  let upstreamUrl: URL;
  try {
    const host = configuredApiHost.includes('://')
      ? configuredApiHost
      : `https://${configuredApiHost}`;
    const basePath = `/${configuredApiBase.split('/').filter(Boolean).join('/')}`;
    const { path } = await context.params;
    const endpoint = path.map((segment) => encodeURIComponent(segment)).join('/');
    const requestUrl = new URL(request.url);

    upstreamUrl = new URL(`${basePath}/${endpoint}${requestUrl.search}`, host);
  } catch {
    console.error('API_HOST or API_BASE is not a valid API URL configuration.');
    return NextResponse.json(
      { message: 'API service is not configured correctly.' },
      { status: 500 },
    );
  }

  if (upstreamUrl.protocol !== 'http:' && upstreamUrl.protocol !== 'https:') {
    console.error('API_HOST must use HTTP or HTTPS.');
    return NextResponse.json(
      { message: 'API_HOST must use HTTP or HTTPS.' },
      { status: 500 },
    );
  }

  const headers = new Headers({ 'x-api-key': apiKey });
  const contentType = request.headers.get('content-type');
  const authToken = request.headers.get('x-auth-token');

  if (contentType) headers.set('content-type', contentType);
  if (authToken) headers.set('x-auth-token', authToken);

  const method = request.method.toUpperCase();
  const body =
    method === 'GET' || method === 'HEAD' ? undefined : await request.arrayBuffer();

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method,
      headers,
      body,
      cache: 'no-store',
    });
    const responseBody = await upstreamResponse.arrayBuffer();
    const responseHeaders = new Headers({ 'cache-control': 'no-store' });
    const responseContentType = upstreamResponse.headers.get('content-type');

    if (responseContentType) {
      responseHeaders.set('content-type', responseContentType);
    }

    return new Response(responseBody, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('Unable to reach the configured backend API.', error);
    return NextResponse.json(
      { message: 'Unable to reach the API service.' },
      { status: 502 },
    );
  }
}

export const GET = forwardRequest;
export const POST = forwardRequest;
export const PUT = forwardRequest;
export const PATCH = forwardRequest;
export const DELETE = forwardRequest;
