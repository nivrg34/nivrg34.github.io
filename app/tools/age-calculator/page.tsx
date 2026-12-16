import { AgeCalculator } from "@/components/age-calculator";
import { ToolPage } from "@/components/tool-page";
import { getToolBySlug, getToolMetadata } from "@/lib/tools";

const tool = getToolBySlug("age-calculator");

export const metadata = getToolMetadata(tool);

export default function AgeCalculatorPage() {
  return (
    <ToolPage
      category={tool.category}
      description={tool.description}
      faqs={[
        {
          question: "How is age calculated?",
          answer:
            "The result is the elapsed calendar time between the date of birth and the selected calculation date.",
        },
        {
          question: "How is a February 29 birthday handled?",
          answer:
            "In non-leap years, the calendar anniversary is treated as February 28.",
        },
      ]}
      howTo={[
        "Choose the date of birth.",
        "Choose a calculation date or select Today to use the current date.",
        "The age updates automatically when either date changes.",
      ]}
      title={tool.name}
      toolArea={<AgeCalculator />}
    />
  );
}
