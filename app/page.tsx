"use client";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import Link from "next/link";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { ScanIcon } from "@hugeicons/core-free-icons";
import { Input } from "@/components/ui/input";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useState, useEffect } from "react";

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md p-4 border-b border-slate-200 dark:border-slate-700 flex flex-row justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3">
            <HugeiconsIcon icon={ScanIcon} size={32} />
          </div>
          <h1 className="font-semibold text-slate-800 dark:text-slate-200">
            Tran-CR
          </h1>
        </div>
        <SignOutButton />
      </header>
      <main className="p-8 flex flex-col gap-8">
        <Content />
      </main>
    </>
  );
}

function SignOutButton() {
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const router = useRouter();
  return (
    <>
      {isAuthenticated && (
        <button
          className="bg-slate-600 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer"
          onClick={() =>
            void signOut().then(() => {
              router.push("/signin");
            })
          }
        >
          Sign out
        </button>
      )}
    </>
  );
}

function Content() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<"docx" | "odt" | "none">("none");
  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrText, setOcrText] = useState("");
  const [processed, setProcessed] = useState(false);
  const [stats, setStats] = useState<{
    num_words: number;
    num_sentences: number;
    num_characters: number;
    avg_word_length: number;
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const processImage = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    setProcessed(false);
    setOcrText("");
    setStats(null);

    // Fake progress for UX
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return 90;
        return prev + 10;
      });
    }, 500);

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (format !== "none") {
        formData.append("format", format);
      }

      const response = await fetch("https://urffsamhunt-tran-cr.hf.space/ocr", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("OCR failed");
      }

      const contentType = response.headers.get("content-type");

      if (contentType && contentType.includes("application/json")) {
        // Handle Text Response
        const data = await response.json();
        setOcrText(data.recognized_text || "No text recognized.");
        if (data.stats) {
          setStats(data.stats);
        }
        setProcessed(true);
      } else {
        // Handle File Response (Blob)
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ocr_result.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        setOcrText("File downloaded successfully.");
        setProcessed(true);
      }
    } catch (error) {
      console.error(error);
      alert("An error occurred during OCR processing.");
    } finally {
      clearInterval(progressInterval);
      setProgress(100);
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full">
      <div className="flex flex-col gap-4 p-6 bg-card rounded-xl border shadow-sm">
        <h2 className="font-semibold text-lg">Upload Image for OCR (Hindi or Devanagiri Script)</h2>

        <div className="grid w-full items-center gap-1.5">
          <Field>
            <FieldLabel htmlFor="picture">Image</FieldLabel>
            <Input id="picture" type="file" onChange={handleFileChange} accept="image/*" />
            <FieldDescription>Select an image to extract text from.</FieldDescription>
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Output Format
          </label>
          <Select
            value={format}
            onValueChange={(val: "docx" | "odt" | "none") => setFormat(val)}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None (Text only)</SelectItem>
              <SelectItem value="docx">DOCX</SelectItem>
              <SelectItem value="odt">ODT</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={processImage}
          disabled={!file || isProcessing}
          className="w-full sm:w-auto self-start"
        >
          {isProcessing ? "Processing..." : "Extract Text"}
        </Button>

        {isProcessing && (
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Processing...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        )}
      </div>

      {processed && (
        <div className="flex flex-col gap-4 p-6 bg-card rounded-xl border shadow-sm animate-in fade-in-50 slide-in-from-bottom-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Results</h3>
            {format !== "none" && (
              <Button variant="outline" size="sm">
                Download .{format}
              </Button>
            )}
          </div>

          <Textarea
            value={ocrText}
            readOnly
            className="min-h-[200px] font-mono text-sm"
          />

          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
              <div className="flex flex-col gap-1 p-3 bg-muted/50 rounded-lg text-center">
                <span className="text-2xl font-bold text-primary">{stats.num_words}</span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider">Words</span>
              </div>
              <div className="flex flex-col gap-1 p-3 bg-muted/50 rounded-lg text-center">
                <span className="text-2xl font-bold text-primary">{stats.num_sentences}</span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider">Sentences</span>
              </div>
              <div className="flex flex-col gap-1 p-3 bg-muted/50 rounded-lg text-center">
                <span className="text-2xl font-bold text-primary">{stats.num_characters}</span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider">Characters</span>
              </div>
              <div className="flex flex-col gap-1 p-3 bg-muted/50 rounded-lg text-center">
                <span className="text-2xl font-bold text-primary">{stats.avg_word_length}</span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider">Avg Length</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResourceCard({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: string;
}) {
  return (
    <a
      href={href}
      className="flex flex-col gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 p-5 rounded-xl h-36 overflow-auto border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 shadow-sm hover:shadow-md transition-all duration-200 hover:scale-[1.02] group cursor-pointer"
      target="_blank"
    >
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100 transition-colors">
        {title} →
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-400">
        {description}
      </p>
    </a>
  );
}
