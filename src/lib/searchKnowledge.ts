import knowledgeData from '@/lib/knowledgeGraph.json';

type KnowledgeEntry = {
    topic: string;
    mastery: string;
    prerequisites: string[];
};

/**
 * Search the local knowledge graph for a topic (case‑insensitive).
 * Returns the matching entry or null if not found.
 */
export function searchKnowledge(topic: string): KnowledgeEntry | null {
    const normalized = topic.trim().toLowerCase();
    const found = knowledgeData.find((entry) => entry.topic.toLowerCase() === normalized);
    return found ?? null;
}
