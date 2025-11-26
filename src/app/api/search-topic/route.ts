import { NextResponse } from 'next/server';

/**
 * GET /api/search-topic?topic=your+query
 * Proxies a request to the Brave Search API using the API key from env.
 */
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic');
    if (!topic) {
        return NextResponse.json({ error: 'Missing topic query parameter' }, { status: 400 });
    }

    const apiKey = process.env.NEXT_PUBLIC_BRAVE_API_KEY;
    if (!apiKey) {
        return NextResponse.json({ error: 'Brave API key not configured' }, { status: 500 });
    }

    const braveUrl = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(topic)}`;
    try {
        const res = await fetch(braveUrl, {
            headers: {
                Accept: 'application/json',
                'X-Subscription-Token': apiKey,
            },
        });
        if (!res.ok) {
            const err = await res.text();
            return NextResponse.json({ error: 'Brave API error', details: err }, { status: res.status });
        }
        const data = await res.json();
        // Extract first result (if any)
        const first = data.web?.results?.[0] ?? {};
        return NextResponse.json({
            title: first.title || '',
            url: first.url || '',
            snippet: first.description || first.snippet || '',
        });
    } catch (e) {
        return NextResponse.json({ error: 'Failed to fetch Brave results', details: (e as Error).message }, { status: 500 });
    }
}
