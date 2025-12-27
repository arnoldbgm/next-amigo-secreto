// components/ui/copy-button.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ClipboardCopy, Check } from "lucide-react";

interface CopyButtonProps {
  textToCopy: string;
}

export function CopyButton({ textToCopy }: CopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <Button
      variant="outline"
      className="w-full flex items-center justify-center gap-2"
      onClick={handleCopy}
    >
      {isCopied ? (
        <>
          <Check className="h-4 w-4 text-green-500" />
          <span>¡Copiado!</span>
        </>
      ) : (
        <>
          <ClipboardCopy className="h-4 w-4" />
          <span>Copiar Código</span>
        </>
      )}
    </Button>
  );
}
