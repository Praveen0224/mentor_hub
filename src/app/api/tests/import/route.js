import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { requireApiRole } from "@/lib/auth/session";
import { parseDocumentToQuestions } from "@/lib/utils/quizDocumentParser";

const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * POST /api/tests/import
 * Mentor-only: extracts text from a .pdf, .docx, or .txt/.md file and
 * automatically generates structured quiz questions and options.
 */
export async function POST(request) {
  const { errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file.size !== "number" || !file.name) {
      return NextResponse.json(
        { error: "Please select a PDF, DOCX, or TXT file." },
        { status: 400 }
      );
    }

    if (file.size > MAX_DOC_BYTES) {
      return NextResponse.json(
        { error: "File size must not exceed 10 MB." },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());
    let extractedText = "";

    if (fileName.endsWith(".pdf") || file.type === "application/pdf") {
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        extractedText = result?.text || "";
      } finally {
        await parser.destroy().catch(() => {});
      }
    } else if (
      fileName.endsWith(".docx") ||
      file.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result?.value || "";
    } else if (
      fileName.endsWith(".txt") ||
      fileName.endsWith(".md") ||
      file.type === "text/plain"
    ) {
      extractedText = buffer.toString("utf-8");
    } else if (fileName.endsWith(".doc")) {
      return NextResponse.json(
        {
          error:
            "Legacy .doc binary format is not supported. Please save the file as .docx or .pdf and try again.",
        },
        { status: 400 }
      );
    } else {
      return NextResponse.json(
        { error: "Unsupported file type. Upload a .pdf, .docx, or .txt file." },
        { status: 400 }
      );
    }

    const questions = parseDocumentToQuestions(extractedText);
    if (questions.length === 0) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text or quiz questions from this document. If it is a scanned image PDF, upload a text-based PDF or DOCX.",
        },
        { status: 400 }
      );
    }

    const titleSuggestion = file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .trim();

    return NextResponse.json(
      {
        titleSuggestion,
        questions,
        count: questions.length,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to parse uploaded document." },
      { status: 500 }
    );
  }
}
