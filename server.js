// ============================================================
//  MarketMind - Express + Groq AI Backend Server
// ============================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const Groq = require('groq-sdk');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Groq client
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── AI Marketing Chat Assistant ──────────────────────────────
app.post('/api/chat', async (req, res) => {
    try {
        const { message, conversationHistory = [] } = req.body;

        const systemPrompt = `You are MarketMind AI, an expert AI-powered Sales & Marketing Intelligence assistant.
You help businesses with:
- Generating compelling marketing copy, email sequences, ad copy, and social media posts
- Analyzing and scoring leads
- Building go-to-market strategies
- Campaign optimization tips
- Sales pipeline intelligence
- Competitor analysis advice
- Personalized outreach recommendations

Be enthusiastic, data-driven, and concise. Use bullet points and emojis where appropriate.
Keep responses under 200 words unless detailed marketing copy is requested.
Always end with an actionable next step or question to engage the user further.`;

        const messages = [
            { role: 'system', content: systemPrompt },
            ...conversationHistory,
            { role: 'user', content: message }
        ];

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages,
            temperature: 0.8,
            max_tokens: 512,
            stream: false
        });

        const reply = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
        res.json({ reply, model: completion.model });
    } catch (err) {
        console.error('Chat error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ── AI Content Generator ─────────────────────────────────────
app.post('/api/generate', async (req, res) => {
    try {
        const { type, company, product, audience, tone = 'professional' } = req.body;

        const prompts = {
            email: `Write a high-converting cold sales email for:
Company: ${company}
Product/Service: ${product}
Target Audience: ${audience}
Tone: ${tone}

Generate a subject line + 3-paragraph email body. Make it personalized, value-focused, and end with a strong CTA. Use proven copywriting formulas.`,

            linkedin: `Write a compelling LinkedIn outreach message for:
Company: ${company}
Product/Service: ${product}
Target: ${audience}
Tone: ${tone}

300 characters max for connection request + a 100-word follow-up message.`,

            adcopy: `Generate 3 variations of Google Ad copy for:
Company: ${company}
Product/Service: ${product}
Target Audience: ${audience}
Tone: ${tone}

Format: Headline 1 | Headline 2 | Headline 3 | Description (180 chars max)`,

            social: `Write 3 engaging social media posts (Twitter/X and LinkedIn) for:
Company: ${company}  
Product/Service: ${product}
Target: ${audience}
Tone: ${tone}

Include relevant hashtags and emojis. Make them shareable and engaging.`
        };

        const prompt = prompts[type] || prompts.email;

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'system',
                    content: 'You are an expert marketing copywriter and growth hacker specializing in B2B SaaS, AI, and tech companies. Your copy always converts.'
                },
                { role: 'user', content: prompt }
            ],
            temperature: 0.9,
            max_tokens: 800,
            stream: false
        });

        const content = completion.choices[0]?.message?.content || '';
        res.json({ content, type, model: completion.model });
    } catch (err) {
        console.error('Generate error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ── Lead Analyzer ────────────────────────────────────────────
app.post('/api/analyze-lead', async (req, res) => {
    try {
        const { name, company, role, industry, companySize, notes } = req.body;

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'system',
                    content: 'You are a B2B sales intelligence AI. Analyze leads and provide actionable insights in JSON format.'
                },
                {
                    role: 'user',
                    content: `Analyze this lead and provide a score + strategy:
Name: ${name}
Company: ${company}
Role: ${role}
Industry: ${industry}
Company Size: ${companySize}
Additional Notes: ${notes || 'None'}

Respond with JSON: { "score": 0-100, "grade": "A/B/C/D", "icp_fit": "High/Medium/Low", "buying_intent": "High/Medium/Low", "key_pain_points": [], "recommended_approach": "", "email_subject": "", "priority": "Hot/Warm/Cold" }`
                }
            ],
            temperature: 0.3,
            max_tokens: 400
        });

        let result;
        try {
            const text = completion.choices[0]?.message?.content || '{}';
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            result = jsonMatch ? JSON.parse(jsonMatch[0]) : { score: 70, grade: 'B', priority: 'Warm' };
        } catch {
            result = { score: 70, grade: 'B', priority: 'Warm', error: 'Parsing failed' };
        }

        res.json(result);
    } catch (err) {
        console.error('Analyze error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ── Serve index.html ─────────────────────────────────────────
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`\n🚀 MarketMind AI Server running at http://localhost:${PORT}`);
    console.log(`   Groq Model: llama-3.3-70b-versatile`);
    console.log(`   API Key: ${process.env.GROQ_API_KEY ? '✅ Configured' : '❌ Missing (add to .env)'}\n`);
});
