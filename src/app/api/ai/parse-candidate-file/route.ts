import { NextRequest, NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";
import { extractCandidateWithAi } from "@/lib/ai/client";
import { readAiConfigFromRequest } from "@/lib/ai/request-config";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB

async function extractCvTextFromBuffer(
  fileName: string,
  buffer: Buffer
): Promise<string> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    return buffer.toString("utf8");
  }

  if (lower.endsWith(".pdf")) {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const result = await Promise.race([
      extractText(pdf, { mergePages: true }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("PDF parsing timed out")), 10_000)
      ),
    ]);
    return result.text;
  }

  if (lower.endsWith(".docx")) {
    const res = await mammoth.extractRawText({ buffer });
    return res.value;
  }

  throw new Error("Unsupported file format. Upload PDF, DOCX, TXT, or MD.");
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No CV file uploaded." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File must be between 1 byte and 4 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const rawExtracted = await extractCvTextFromBuffer(
      file.name,
      Buffer.from(arrayBuffer)
    );
    const cleanedText = rawExtracted.replace(/\0/g, "").trim().slice(0, 20000);

    if (cleanedText.length < 10) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this file (scanned image PDFs without selectable text are not supported).",
        },
        { status: 422 }
      );
    }

    const config = readAiConfigFromRequest(req);
    const parsed = await extractCandidateWithAi(cleanedText, config);

    return NextResponse.json({
      fileName: file.name,
      extractedText: cleanedText,
      ...parsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process uploaded CV file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
