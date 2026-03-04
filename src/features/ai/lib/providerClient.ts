import type { ProviderSettings } from "../model/providerSettings";

export type ProviderCompletionInput = {
  settings: ProviderSettings;
  userPrompt: string;
  systemPrompt?: string;
};

export async function requestProviderCompletion(input: ProviderCompletionInput): Promise<string> {
  const model = input.settings.model.trim();
  const apiKey = input.settings.apiKey.trim();

  if (!model) {
    throw new Error("AI model is required in settings.");
  }

  if (!apiKey) {
    throw new Error("API key is required in settings.");
  }

  if (input.settings.provider === "openai") {
    return requestOpenAiCompletion({ ...input, model, apiKey });
  }

  return requestAnthropicCompletion({ ...input, model, apiKey });
}

type ProviderRequestPayload = ProviderCompletionInput & {
  model: string;
  apiKey: string;
};

async function requestOpenAiCompletion(input: ProviderRequestPayload): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
    },
    body: JSON.stringify({
      model: input.model,
      temperature: 0.2,
      messages: [
        ...(input.systemPrompt?.trim() ? [{ role: "system", content: input.systemPrompt.trim() }] : []),
        { role: "user", content: input.userPrompt },
      ],
    }),
  });

  const body = (await response.json().catch(() => ({}))) as OpenAiResponseBody;

  if (!response.ok) {
    throw new Error(body.error?.message || `OpenAI request failed (${response.status}).`);
  }

  const textOutput = body.choices?.[0]?.message?.content;

  if (typeof textOutput !== "string" || !textOutput.trim()) {
    throw new Error("OpenAI returned an empty response.");
  }

  return textOutput.trim();
}

async function requestAnthropicCompletion(input: ProviderRequestPayload): Promise<string> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": input.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: input.model,
      max_tokens: 1200,
      temperature: 0.2,
      ...(input.systemPrompt?.trim() ? { system: input.systemPrompt.trim() } : {}),
      messages: [
        {
          role: "user",
          content: input.userPrompt,
        },
      ],
    }),
  });

  const body = (await response.json().catch(() => ({}))) as AnthropicResponseBody;

  if (!response.ok) {
    throw new Error(body.error?.message || `Anthropic request failed (${response.status}).`);
  }

  const textOutput = body.content?.find((block) => block.type === "text")?.text;

  if (typeof textOutput !== "string" || !textOutput.trim()) {
    throw new Error("Anthropic returned an empty response.");
  }

  return textOutput.trim();
}

type OpenAiResponseBody = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
};

type AnthropicResponseBody = {
  content?: Array<{
    type?: string;
    text?: string;
  }>;
  error?: {
    message?: string;
  };
};
