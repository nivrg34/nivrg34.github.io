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
            "Use the horizontal and vertical sliders to position the crop, zoom from 100% to 300%, and rotate left or right. Use Reset crop to restore the centered framing. The tool does not perform face detection or validate official photo requirements.",
        },
      ]}
      howTo={[
        "Choose a photo and select the passport or visa size you need.",
        "Adjust crop position, zoom, and rotation; the preview updates automatically.",
        "Confirm the output dimensions and download the JPEG.",
      ]}
      title={tool.name}
      toolArea={<ImageProcessor mode="passport" />}
    />
  );
}
