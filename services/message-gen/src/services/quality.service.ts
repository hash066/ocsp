import type { Variant } from "@oscp/types";

export class QualityService {
  processDrafts(variants: Variant[]): Variant[] {
    return variants.map((variant) => {
      let content = variant.content;

      content = content.replace(/—/g, "-");
      content = content.replace(
        /\b(delve|tapestry|pivotal|leverage|unlock|navigate|testament|underscore|supercharge|seamless)\b/gi,
        "",
      );

      if (content.length > 300) {
        content = `${content.substring(0, 297)}...`;
      }

      let score = 1.0;
      if (content.length > 250) score -= 0.1;

      return {
        ...variant,
        content,
        humanLikenessScore: score,
      };
    });
  }
}
