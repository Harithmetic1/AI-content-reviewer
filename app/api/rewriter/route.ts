import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import { getTransformInstruction, type TransformId } from "@/app/rewriter/utils";

type RewriteRequestBody = {
  actionId?: TransformId;
  selectedText?: string;
  customInstruction?: string;
  contextBefore?: string;
  contextAfter?: string;
};

export async function POST(request: Request) {
  const body = (await request.json()) as RewriteRequestBody;
  const selectedText = body.selectedText?.trim();

  if (!selectedText) {
    return new Response("selectedText is required.", { status: 400 });
  }

  const actionInstruction = body.actionId ? getTransformInstruction(body.actionId) : undefined;
  const customInstruction = body.customInstruction?.trim();
  const instruction = customInstruction || actionInstruction;

  if (!instruction) {
    return new Response("A valid actionId or customInstruction is required.", { status: 400 });
  }

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system: [
      "You are an expert writing assistant.",
      "Rewrite only the provided selected text.",
      "Do not include quotes, labels, explanations, markdown, or extra commentary.",
      "Return plain text only.",
    ].join(" "),
    prompt: [
      `Instruction: ${instruction}`,
      "",
      `Context before selection: ${body.contextBefore ?? ""}`,
      "",
      `Selected text: ${selectedText}`,
      "",
      `Context after selection: ${body.contextAfter ?? ""}`,
    ].join("\n"),
  });

  return result.toTextStreamResponse();
}
