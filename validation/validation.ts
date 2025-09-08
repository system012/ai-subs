import {
  type SubtitleCallbackArguments,
  iterateSubtitles,
  type SubtitleResult,
} from "../utils/subtitles";
import { type SubtitleT } from "../entities/subtitle";

type ValidationResult = {
  type: "error" | "success";
  value: string;
};

type ValidationFunctionParams = SubtitleCallbackArguments<string> & {
  subtitle: SubtitleT;
  prevSubtitle?: SubtitleT;
  originalSub?: SubtitleT;
};

type LengthRangeParams = ValidationFunctionParams & {
  tooLongMultiplier?: number;
  tooShortMultiplier?: number;
};

export function validate(
  translatedSubs: SubtitleResult,
  originalSubs: SubtitleResult,
  logger?: ReturnType<typeof import("../utils/logger").createLogger>,
): ValidationResult {
  if (translatedSubs.type === "error") {
    console.error(
      "There was a problem with subtitles. Sequence is not valid. Error: \n",
      translatedSubs.message,
      "\n",
      [translatedSubs.value],
    );
    return {
      type: "error",
      value: "Be EXTRA careful with respecting the SRT structure.",
    };
  }
  if (originalSubs.type === "error") {
    console.error(
      "No lines found in original subtitle. Sequence is not valid. Error: \n",
      originalSubs.message,
    );
    console.log("Content:", [originalSubs]);
    return { type: "error", value: "" };
  }

  const { value: subtitles } = translatedSubs;
  const { value: originalSubtitles } = originalSubs;

  if (originalSubtitles.length !== subtitles.length) {
    console.error(
      "Number of lines do not match original subtitle. Sequence is not valid.",
      { originalLength: originalSubtitles.length, newLength: subtitles.length },
    );
    const { lineNumber: firstDialogue } = originalSubtitles.at(0) ?? {
      lineNumber: 0,
    };
    const { lineNumber: lastDialogue } = originalSubtitles.at(-1) ?? {
      lineNumber: 0,
    };
    return {
      type: "error",
      value: `There are ${originalSubtitles.length} lines in the original subtitle: from ${firstDialogue} to ${lastDialogue}. Make sure to include ALL of them.`,
    };
  }

  return iterateSubtitles(
    subtitles,
    originalSubtitles,
    [isLineNumberSequential, isWithinLengthRange],
    logger,
  );
}

export function isLineNumberSequential({
  subtitle,
  prevSubtitle,
  logger,
}: ValidationFunctionParams): ValidationResult {
  const { lineNumber } = subtitle;
  const { lineNumber: prevLineNumber } = prevSubtitle;
  if (prevLineNumber === 0) return { type: "success", value: "" };

  const ok = lineNumber === prevLineNumber + 1;
  if (!ok) {
    logger?.error("Line number is not sequential. Sequence is not valid.", {
      currentNumber: lineNumber,
      prevNumber: prevLineNumber,
    });
    return {
      type: "error",
      value: "Make sure to be ACCURATE and NOT MISS ANY line number",
    };
  }
  return { type: "success", value: "" };
}

export function isWithinLengthRange({
  subtitle,
  originalSub,
  logger,
  tooLongMultiplier = 3.0,
  tooShortMultiplier = 0.2,
}: LengthRangeParams): ValidationResult {
  const { text: currentText } = subtitle;
  const currentTextWordsArray =
    currentText
      ?.reduce((acc: string[], sub) => {
        acc.push(...sub.split(" "));
        return acc;
      }, [])
      .filter((word) => word !== "") ?? [];
  const currentTextWordsLength = currentTextWordsArray?.length ?? 0;

  const { text: originalText } = originalSub;
  const originalTextString =
    originalText?.reduce((acc: string, sub) => {
      acc += sub;
      return acc;
    }, "") ?? "";
  const originalTextWordsArray = originalTextString.split(" ");
  const originalTextWordsLength = originalTextWordsArray?.length ?? 0;

  const exceptions = ["♪"];
  if (exceptions.includes(originalTextString)) {
    logger?.debug(
      "[WithinRange check] Skipping line with exception:",
      originalTextString,
    );
    return { type: "success", value: "" };
  }
  if (originalTextWordsLength < 4) {
    logger?.debug(
      "[WithinRange check] Skipping line with less than 4 words:",
      originalTextString,
    );
    return { type: "success", value: "" };
  }

  const isTooLong = currentTextWordsLength > originalTextWordsLength * tooLongMultiplier;
  const isTooShort = currentTextWordsLength < originalTextWordsLength * tooShortMultiplier;

  const isWithinRange = !(isTooLong || isTooShort);

  if (!isWithinRange) {
    logger?.error("Line length is not within range. Sequence is not valid.", {
      originalTextLength: originalTextWordsLength,
      textLength: currentTextWordsLength,
      originalSub: originalTextWordsArray,
      newSub: currentTextWordsArray,
      isTooLong,
      isTooShort,
    });
    return {
      type: "error",
      value: `Translate the dialogue number ${subtitle.lineNumber} FAITHFULLY to the original language, without adding or removing anything.`,
    };
  }

  return { type: "success", value: "" };
}
