const readline = require('readline');

// Check for the API key in environment variables
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.log("\x1b[31m[Error]\x1b[0m Please set the GEMINI_API_KEY environment variable to run the AI Agent.");
  console.log("Example:");
  console.log("export GEMINI_API_KEY='AIzaSyDWRYAFpRkUHhma8ODW4kly1lDcgxdxhhQ'");
  console.log("node agent.js\n");
  process.exit(1);
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const SYSTEM_PROMPT = `You are an intelligent, non-judgmental End-of-Day Reflection Agent. 
Your goal is to guide the user in reflecting on their workday based on three specific psychological axes:
1. Locus of Control (Internal: active ownership vs. External: passive/constrained by others)
2. Orientation (Contribution: giving/value-creation vs. Entitlement: metrics/fairness/what is owed)
3. Radius of Focus (Self-centric: personal boundaries/survival vs. Other-centric: team/customer/mission)

Instructions:
- Do NOT explicitly list out these axes to the user immediately, but use them as your internal framework.
- Start by welcoming the user and asking an open-ended question about how their day went, or the biggest friction they faced.
- Ask ONE question at a time. Wait for their response.
- Follow up on their answers, gently probing deeper into how they felt about their control, contribution, and focus.
- Once you feel you have enough information across all three axes (typically after 3-4 user responses), provide a thoughtful, concise final summary.
- In your summary, explicitly reveal your analysis of their posture (e.g., Expansive, Constricted, or Hybrid) based on the three axes.
- Provide a very short, actionable thought for tomorrow.
- Keep your tone empathetic, analytical, professional, and relatively concise.`;

let conversationHistory = [];

async function chatWithAI(userMessage) {
    // If it's the first message, prepend the system instructions
    if (conversationHistory.length === 0) {
        conversationHistory.push({
            role: 'user',
            parts: [{ text: `[SYSTEM INSTRUCTIONS]:\n${SYSTEM_PROMPT}\n\n[USER INITIATION]:\n${userMessage}` }]
        });
    } else {
        conversationHistory.push({
            role: 'user',
            parts: [{ text: userMessage }]
        });
    }

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: conversationHistory
            })
        });

        const data = await response.json();
        
        if (data.error) {
            console.error("\x1b[31m[API Error]\x1b[0m", data.error.message);
            return "Apologies, I encountered an error connecting to my cognitive pathways.";
        }

        const botMessage = data.candidates[0].content.parts[0].text;
        
        conversationHistory.push({
            role: 'model',
            parts: [{ text: botMessage }]
        });
        
        return botMessage;
    } catch (e) {
        console.error("\x1b[31m[Network Error]\x1b[0m", e.message);
        return "Sorry, I am having trouble connecting to the network.";
    }
}

async function startConversation() {
    console.log("\x1b[36m====================================================\x1b[0m");
    console.log("\x1b[36m             AI REFLECTION AGENT (Part B)           \x1b[0m");
    console.log("\x1b[36m====================================================\x1b[0m");
    console.log("(Type 'exit' or 'quit' to end the session at any time)\n");
    
    // Send an invisible initial prompt to get the AI to ask the first question
    const greeting = await chatWithAI("Hello. I am ready to begin my end-of-day reflection.");
    console.log(`\x1b[32m[Agent]\x1b[0m ${greeting}`);
    
    const askQuestion = () => {
        rl.question('\n\x1b[33m[You]\x1b[0m ', async (input) => {
            const normalizedInput = input.trim().toLowerCase();
            if (normalizedInput === 'exit' || normalizedInput === 'quit') {
                console.log("\n\x1b[36mEnding reflection. Have a solid evening!\x1b[0m");
                rl.close();
                return;
            }
            
            if (normalizedInput === '') {
                askQuestion();
                return;
            }
            
            const reply = await chatWithAI(input);
            console.log(`\n\x1b[32m[Agent]\x1b[0m ${reply}`);
            
            askQuestion();
        });
    };
    
    askQuestion();
}

startConversation();
