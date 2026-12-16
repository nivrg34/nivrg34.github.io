import { ImageProcessor } from "@/components/image-processor";
import { ToolPage } from "@/components/tool-page";
import { getToolBySlug, getToolMetadata } from "@/lib/tools";

const tool = getToolBySlug("passport-photo-cropper");

export const metadata = getToolMetadata(tool);

export default function PassportPhotoCropperPage() {
  return (
    <ToolPage
      category={tool.category}
      description={tool.description}
      faqs={[
        {
          question: "Which photo sizes are available?",
          answer:
            "Choose Nepal or international passport size (35 x 45 mm), US or Canada (2 x 2 inches), China visa (33 x 48 mm), or Brazil passport (50 x 70 mm). Pixel dimensions assume 300 pixels per inch for printing. Requirements vary, so confirm the exact specifications with the issuing authority.",
        },
        {
          question: "How can I adjust the crop?",
          answer:
            "The tool detects faces locally and selects the largest one for auto-fit. Choose another detected face if needed, then use the horizontal and vertical sliders, zoom, and rotation to adjust the crop. Face detection locates faces but does not identify people or validate official photo requirements.",
        },
        {
          question: "Can I change or remove the background?",
          answer:
            "Choose a transparent, preset-color, custom-color, or uploaded-image background. Use PNG to preserve transparency; JPEG needs a solid color or replacement image. Background removal runs on your device.",
        },
        {
          question: "Why does portrait AI ask for consent?",
          answer:
            "MediaPipe processes your photo on your device but sends usage and performance metrics to Google. The tool asks for your consent before it runs; the photo itself is not sent.",
        },
      ]}
      howTo={[
        "Choose a photo and select the passport or visa size you need.",
        "Review the detected face and background, then adjust the crop or replacement background.",
        "Confirm the output dimensions and download the PNG or JPEG.",
      ]}
      title={tool.name}
      toolArea={<ImageProcessor mode="passport" />}
    />
  );
}
