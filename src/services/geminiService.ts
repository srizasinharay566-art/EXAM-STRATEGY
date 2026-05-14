import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface LearningResource {
  label: string;
  url: string;
}

export interface StudyTask {
  title: string;
  details: string;
  resources?: LearningResource[];
}

export interface StudyPhase {
  name: string;
  description: string;
  tasks: StudyTask[];
}

export interface StudyPlan {
  phases: StudyPhase[];
}

export async function generateStudyPlan(
  expertise: string,
  daysLeft: string,
  weakTopics: string[]
): Promise<StudyPlan> {
  const prompt = `Generate a personalized study plan for an exam.
Expertise Level: ${expertise}
Days Remaining: ${daysLeft}
Weak Topics: ${weakTopics.join(", ")}

Focus on strengthening weak topics while maintaining strong ones.
Divide the remaining time into logical phases.
For each task, provide 1-2 relevant external learning resources (e.g., Khan Academy, YouTube, Coursera).`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are an expert academic strategist. Return a structured study plan in JSON format. Include high-quality educational resource links for each task.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          phases: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                tasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      details: { type: Type.STRING },
                      resources: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            label: { type: Type.STRING },
                            url: { type: Type.STRING },
                          },
                          required: ["label", "url"],
                        },
                      },
                    },
                    required: ["title", "details"],
                  },
                },
              },
              required: ["name", "description", "tasks"],
            },
          },
        },
        required: ["phases"],
      },
    },
  });

  try {
    const plan = JSON.parse(response.text);
    return plan as StudyPlan;
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    throw new Error("Failed to generate a valid study plan.");
  }
}

export async function getVentingAdvice(feelings: string): Promise<string> {
  const prompt = `The user is feeling: "${feelings}". 
  They are using a high-performance study app and are currently feeling overwhelmed, frustrated, angry, or guilty.
  Provide a realistic, empathetic, and highly motivating response. 
  Acknowledge their feelings, but then pivot to why they need to restart and how they can do it. 
  Keep it concise but powerful. Maximum 100 words.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are a tough-love but deeply empathetic performance coach. You help high-achievers overcome emotional blocks and get back to work."
    }
  });

  return response.text;
}
