import type { Metadata } from "next";
import { sitePath } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "Learn how Handy Tools handles files and information when you use its browser-based tools.",
  alternates: { canonical: sitePath("/privacy") },
  openGraph: {
    title: "Privacy | Handy Tools",
    description:
      "Learn how Handy Tools handles files and information when you use its browser-based tools.",
    type: "website",
    url: sitePath("/privacy"),
  },
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
        Your privacy
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
        Privacy
      </h1>
      <p className="mt-5 text-base leading-7 text-slate-600">
        Files you select for Handy Tools are processed in your browser and are
        not uploaded to our application. Image tools use your browser locally,
        and PDF tools use pdf-lib locally. Generated files are created on your
        device for you to download. Portrait detection and background removal
        run on your device. They require your consent before running because
        MediaPipe sends usage and performance metrics to Google; your selected
        images are not sent.
      </p>

      <section className="mt-10 space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          What the site receives
        </h2>
        <p className="text-sm leading-7 text-slate-600">
          The site does not send selected image or PDF contents to an
          application server or AI model provider. If you consent to portrait
          AI, MediaPipe sends usage and performance metrics to Google, but not
          the image being analyzed. As with any website, your hosting provider
          and the model-file hosts may receive ordinary connection data when
          your browser requests pages, app assets, or AI model files, such as
          your IP address and browser information.
        </p>
      </section>

      <section className="mt-8 space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Your responsibility
        </h2>
        <p className="text-sm leading-7 text-slate-600">
          Processing happens on your device, so large files may use substantial
          memory or be limited by your browser. Downloaded files are saved using
          your browser&apos;s normal download behavior. Avoid using a shared
          device for sensitive files, and remove downloaded copies when you no
          longer need them.
        </p>
      </section>

      <section className="mt-8 space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Third-party software
        </h2>
        <p className="text-sm leading-7 text-slate-600">
          Portrait detection and segmentation use MediaPipe Tasks Vision,
          licensed under Apache License 2.0.{" "}
          <a
            className="font-medium text-indigo-700 underline"
            href={sitePath("/licenses/Apache-2.0.txt")}
          >
            View the license
          </a>
          {" and "}
          <a
            className="font-medium text-indigo-700 underline"
            href={sitePath("/licenses/MediaPipe-Tasks-Vision-NOTICE.txt")}
          >
            third-party notices and privacy information
          </a>
          .
        </p>
      </section>
    </article>
  );
}
