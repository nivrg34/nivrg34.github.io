import { ImageProcessor } from "@/components/image-processor";
import { ToolPage } from "@/components/tool-page";
import { getToolBySlug, getToolMetadata } from "@/lib/tools";

const tool = getToolBySlug("background-remover");

export const metadata = getToolMetadata(tool);

export default function BackgroundRemoverPage() {
  return (
    <ToolPage
      category={tool.category}
      description={tool.description}
      faqs={[
        {
          question: "Are my photos uploaded?",
          answer:
            "No. The selected image is processed in your browser and is not sent to Google. The tool asks for consent before running because MediaPipe sends usage and performance metrics to Google.",
        },
        {
          question: "Can I use a replacement background?",
          answer:
            "Choose a transparent background, a preset or custom color, or upload your own image. PNG preserves transparency; JPEG requires an opaque background.",
        },
        {
          question: "What images work best?",
          answer:
            "The on-device model is designed to segment people, so it works best on portraits with the person clearly separated from the background. Review the edges before using the result.",
        },
      ]}
      howTo={[
        "Choose the image whose background you want to remove.",
        "Select transparency, a color, or your own replacement background.",
        "Review the preview, choose an output format, and download the result.",
      ]}
      title={tool.name}
      toolArea={<ImageProcessor mode="background" />}
    />
  );
}
