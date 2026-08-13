import OpenAI from "openai";
import { getServerEnv } from "@/lib/env";

let client: OpenAI | null = null;

export function getOpenAI() {
  if (!client) {
    client = new OpenAI({ apiKey: getServerEnv().OPENAI_API_KEY });
  }
  return client;
}

export function getModel() {
  return getServerEnv().OPENAI_MODEL;
}

export async function completeJson<T>(params: {
  system: string;
  user: string;
}): Promise<T> {
  const openai = getOpenAI();
  const response = await openai.chat.completions.create({
    model: getModel(),
    max_tokens: 2048,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: params.system },
      { role: "user", content: params.user },
    ],
  });

  const text = response.choices[0]?.message?.content ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("OpenAI response did not contain JSON");
  }
  return JSON.parse(jsonMatch[0]) as T;
}
