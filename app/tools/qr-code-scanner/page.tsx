import { QrCodeScanner } from "@/components/qr-code-scanner";
import { ToolPage } from "@/components/tool-page";
import { getToolBySlug, getToolMetadata } from "@/lib/tools";

const tool = getToolBySlug("qr-code-scanner");

export const metadata = getToolMetadata(tool);

export default function QrCodeScannerPage() {
  return (
    <ToolPage
      category={tool.category}
      description={tool.description}
      faqs={[
        {
          question: "Are my camera feed or images uploaded?",
          answer:
            "No. Camera frames and selected images are scanned locally in your browser.",
        },
        {
          question: "Why does camera scanning ask for permission?",
          answer:
            "Your browser must grant camera access. Camera scanning also requires HTTPS, or localhost during development.",
        },
      ]}
      howTo={[
        "Choose Use camera or Upload image.",
        "Allow camera access, or select an image containing a QR code.",
        "Copy the decoded contents from the result panel.",
      ]}
      title={tool.name}
      toolArea={<QrCodeScanner />}
    />
  );
}
