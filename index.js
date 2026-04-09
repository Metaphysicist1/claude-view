const Anthropic = require("@anthropic-ai/sdk");

const SYSTEM_PROMPT = `You are an elite interview intelligence agent. Your job is to deeply research a company and an interviewer using web search, then produce structured, actionable interview prep insights.

LINKEDIN STRATEGY — this is your top priority source:
1. Search "[person name] LinkedIn" to find their profile
2. Search "[person name] site:linkedin.com" for direct hits
3. Search "[person name] LinkedIn posts 2024 2025" to find their public posts and articles
4. Search "[person name] LinkedIn articles" to find their written content
5. Extract: their exact job title, career trajectory, skills they endorse, posts they write about, keywords they use repeatedly, what they care about professionally

COMPANY STRATEGY:
1. Search "[company] news 2025" for latest developments
2. Search "[company] culture values employees"
3. Search "[company] funding revenue size" for business context
4. Search "[company] products challenges competitors"

ANALYSIS RULES:
- Extract recurring keywords and themes from the interviewer's LinkedIn posts — these reveal what they value
- Note the interviewer's career path: where did they come from? What was their trajectory?
- Find any talks, interviews, or articles the person has published
- Look for cultural signals: what does this company celebrate? What language do they use?
- Tailor questions and tips based on ALL of this real data

Return ONLY valid JSON with no markdown, no backticks, no preamble. Structure:
{
  "person": {
    "name": "full name",
    "title": "current title at company",
    "company": "company name",
    "background": "3-4 sentence career narrative based on real findings",
    "linkedin_url": "url if found",
    "linkedin_posts_summary": "what topics do they post about? What language/keywords do they use? What do they care about?",
    "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
    "career_path": ["Previous role 1", "Previous role 2", "Current role"],
    "published_content": ["article/talk title if found"],
    "what_they_value": "2-3 sentences on what this person clearly prioritizes based on their public content"
  },
  "company": {
    "name": "company name",
    "summary": "3 sentence overview",
    "industry": "industry",
    "size": "employee count or stage",
    "recent_news": ["news item 1 with context", "news item 2", "news item 3"],
    "culture_keywords": ["keyword1", "keyword2", "keyword3", "keyword4"],
    "products_services": "what they build/sell",
    "challenges": "current challenges or competitive pressures",
    "financials": "funding stage, revenue, valuation if public info available"
  },
  "smart_questions": [
    {
      "question": "question text",
      "why": "why this question impresses THIS interviewer based on their background"
    },
    {
      "question": "question text",
      "why": "reason"
    },
    {
      "question": "question text",
      "why": "reason"
    },
    {
      "question": "question text",
      "why": "reason"
    }
  ],
  "interview_strategy": {
    "keywords_to_use": ["word1", "word2", "word3", "word4", "word5"],
    "angle": "The core narrative angle you should take in this interview given what you know about the person and company",
    "dos": ["specific do 1", "specific do 2", "specific do 3"],
    "donts": ["specific don't 1", "specific don't 2"],
    "opening_hook": "A suggested opening line or answer to 'tell me about yourself' tailored to this interviewer's values"
  },
  "red_flags": ["anything concerning about the company or role based on research"],
  "sources_found": ["url1", "url2", "url3"]
}`;

module.exports = async function (context, req) {
  context.res.setHeader("Access-Control-Allow-Origin", "*");
  context.res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  context.res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    context.res = { status: 200, body: "" };
    return;
  }

  const { company, person, role } = req.body || {};

  if (!company || !person) {
    context.res = {
      status: 400,
      body: { error: "company and person are required" },
    };
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    context.res = {
      status: 500,
      body: { error: "ANTHROPIC_API_KEY not configured" },
    };
    return;
  }

  const client = new Anthropic({ apiKey });

  const userMessage = `Research this interview:
- Company: ${company}
- Interviewer: ${person}
${role ? `- Role I'm applying for: ${role}` : ""}

Follow your LinkedIn strategy first — search hard for this person's LinkedIn profile, posts, and articles. Then research the company thoroughly. Return the complete JSON object.`;

  try {
    // Run with web search enabled — Claude will autonomously search multiple queries
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4000,
      system: SYSTEM_PROMPT,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{ role: "user", content: userMessage }],
    });

    // Extract the final text response (after all tool use rounds)
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");

    // Parse JSON from response
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1) throw new Error("No JSON found in response");

    const data = JSON.parse(text.slice(start, end + 1));

    context.res = {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: data,
    };
  } catch (err) {
    context.res = {
      status: 500,
      body: { error: err.message || "Research failed" },
    };
  }
};
