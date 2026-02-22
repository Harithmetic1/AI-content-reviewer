export type TransformId =
  | "improve"
  | "paraphrase"
  | "shorten"
  | "lengthen"
  | "fixGrammar"
  | "simplify"
  | "enhanceReadability";

export type TransformAction = {
  id: TransformId;
  label: string;
};

export const TRANSFORM_ACTIONS: TransformAction[] = [
  { id: "improve", label: "Improve" },
  { id: "paraphrase", label: "Paraphrase" },
  { id: "shorten", label: "Shorten" },
  { id: "lengthen", label: "Lengthen" },
  { id: "fixGrammar", label: "Fix grammar" },
  { id: "simplify", label: "Simplify language" },
  { id: "enhanceReadability", label: "Enhance readability" },
];

export const INITIAL_TEXT = `Nigeria is home to some of West Africa's most vibrant cities, landscapes, and cultural traditions. Each region offers a distinct rhythm of life and a story worth exploring.

Lagos has its own unique energy and appeal for visitors and locals alike. During the workweek, the city moves fast with commerce, tech, and creativity. From Victoria Island to Yaba, people build bold ideas and shape modern African innovation.

Beyond the city, Nigeria opens into a rich mix of history and nature. Travelers can experience the ancient walls of Kano, the rolling hills of Obudu, and the warm hospitality found in communities across the country. Local markets, music, and cuisine bring everyday life to life in unforgettable ways.`;

export function getTransformInstruction(id: TransformId): string {
  switch (id) {
    case "improve":
      return "Improve the writing quality while preserving meaning and tone.";
    case "paraphrase":
      return "Paraphrase the text using different wording while preserving the exact meaning.";
    case "shorten":
      return "Make the text shorter and more concise while keeping core meaning.";
    case "lengthen":
      return "Expand the text with relevant detail while keeping the original intent.";
    case "fixGrammar":
      return "Fix grammar, spelling, and punctuation only. Keep wording as close as possible.";
    case "simplify":
      return "Rewrite in simpler, clearer language suitable for a broad audience.";
    case "enhanceReadability":
      return "Improve readability with clearer sentence flow and structure.";
    default:
      return "Rewrite the text to improve quality while preserving meaning.";
  }
}
