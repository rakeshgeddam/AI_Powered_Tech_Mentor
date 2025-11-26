import { useState } from 'react';
import { searchKnowledge } from '@/lib/searchKnowledge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

/**
 * Component placed at the bottom of the Learning Hub page.
 * Allows the user to type a topic, looks it up in the local knowledge graph,
 * and if not found falls back to the Brave Search API (handled server‑side).
 */
export default function LearningHubSearch() {
    const [query, setQuery] = useState('');
    const [result, setResult] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        setError('');
        // First try local knowledge graph
        const local = searchKnowledge(query);
        if (local) {
            setResult({ source: 'local', data: local });
            setLoading(false);
            return;
        }
        // Fallback to server API that proxies Brave Search
        try {
            const res = await fetch('/api/search-topic?topic=' + encodeURIComponent(query));
            if (!res.ok) throw new Error('Search failed');
            const data = await res.json();
            setResult({ source: 'brave', data });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mt-8 p-4 border rounded-lg bg-background">
            <h3 className="text-lg font-semibold mb-2">Search Topics</h3>
            <div className="flex gap-2 mb-4">
                <Input
                    placeholder="Enter a topic…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button onClick={handleSearch} disabled={loading}>
                    {loading ? 'Searching…' : 'Search'}
                </Button>
            </div>
            {error && <p className="text-red-500">{error}</p>}
            {result && (
                <Card className="mt-4">
                    <CardContent className="p-4">
                        {result.source === 'local' ? (
                            <div>
                                <h4 className="font-medium">{result.data.topic}</h4>
                                <p className="text-sm mb-2">Mastery: {result.data.mastery}</p>
                                <Badge variant="secondary">Prerequisites</Badge>
                                <ul className="list-disc pl-5 mt-2">
                                    {result.data.prerequisites.map((p: string) => (
                                        <li key={p}>{p}</li>
                                    ))}
                                </ul>
                            </div>
                        ) : (
                            <div>
                                <h4 className="font-medium">Results from Brave Search</h4>
                                <p className="text-sm">{result.data.snippet || 'No snippet available'}</p>
                                <a href={result.data.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                                    View full result
                                </a>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
