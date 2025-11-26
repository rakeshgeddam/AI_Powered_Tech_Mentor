import { NextResponse } from 'next/server';

const HF_API_URL = 'https://router.huggingface.co/models/Qwen/Qwen2.5-Coder-32B-Instruct';

export async function POST(request: Request) {
    try {
        const { code, taskDescription, language } = await request.json();

        if (!code) {
            return NextResponse.json({ error: 'Code is required' }, { status: 400 });
        }

        const token = process.env.HF_API_TOKEN;
        if (!token) {
            // Return mock response if no token is configured (for dev/demo purposes)
            console.warn('HF_API_TOKEN not found, returning mock response');
            return NextResponse.json({
                teamLeadFeedback: "I noticed you're missing the API token. Once configured, I'll provide architectural insights here. For now: ensure your functions are pure and handle edge cases.",
                managerFeedback: "Without the API token, I can't estimate the business impact. Generally, keep an eye on performance and maintainability."
            });
        }

        const prompt = `You are an expert software engineering team. Analyze the following ${language} code for the task: "${taskDescription}".
    
    Provide feedback from two personas:
    1. Team Leader: Focus on code quality, patterns, potential bugs, and clean code principles.
    2. Manager: Focus on maintainability, scalability, and business value.

    Return ONLY a JSON object with exactly these keys: "teamLeadFeedback" and "managerFeedback". Do not include markdown formatting.
    
    Code to analyze:
    ${code}`;

        const response = await fetch(HF_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                inputs: prompt,
                parameters: {
                    max_new_tokens: 512,
                    temperature: 0.7,
                    return_full_text: false,
                },
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HuggingFace API error: ${response.status} ${errorText}`);
        }

        const result = await response.json();
        let generatedText = '';

        if (Array.isArray(result) && result.length > 0) {
            generatedText = result[0].generated_text;
        } else if (typeof result === 'object' && result.generated_text) {
            generatedText = result.generated_text;
        } else {
            throw new Error('Unexpected response format from HuggingFace');
        }

        // Attempt to parse JSON from the generated text
        try {
            // Clean up potential markdown code blocks if the model adds them
            const jsonString = generatedText.replace(/```json/g, '').replace(/```/g, '').trim();
            const feedback = JSON.parse(jsonString);
            return NextResponse.json({
                teamLeadFeedback: feedback.teamLeadFeedback || 'No feedback generated.',
                managerFeedback: feedback.managerFeedback || 'No feedback generated.',
            });
        } catch (e) {
            console.error('Failed to parse model output as JSON:', generatedText);
            // Fallback if JSON parsing fails
            return NextResponse.json({
                teamLeadFeedback: "The model analyzed your code but returned unstructured text. Please try again.",
                managerFeedback: "Raw output: " + generatedText.substring(0, 200) + "..."
            });
        }

    } catch (error) {
        console.error('Analysis failed:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal Server Error' },
            { status: 500 }
        );
    }
}
