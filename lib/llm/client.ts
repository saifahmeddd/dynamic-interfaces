import { ChatOpenAI } from "@langchain/openai";

export const nimClient = new ChatOpenAI({
  apiKey: process.env.NVIDIA_NIM_API_KEY,
  configuration: {
    baseURL: "https://integrate.api.nvidia.com/v1",
  },
  model: process.env.NVIDIA_NIM_MODEL ?? "meta/llama-3.3-70b-instruct",
  temperature: 0.1,
  maxTokens: 1024,
});

export const MODELS = {
  roleProfiler: "nvidia/nemotron-3-ultra-550b-a55b",  // already using this
  layoutPlanner: "deepseek-ai/deepseek-v4-pro",        // already using this
} as const;
