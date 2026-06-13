import OpenAI from "openai";

export const nimClient = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_NIM_API_KEY,
});

export const MODELS = {
  roleProfiler: "nvidia/nemotron-3-ultra-550b-a55b",
  layoutPlanner: "deepseek-ai/deepseek-v4-0324",
} as const;
