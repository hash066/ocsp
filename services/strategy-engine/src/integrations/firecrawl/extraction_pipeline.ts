import { vectorStore } from '../../retrieval/vector_store';

export class ExtractionPipeline {
  async validateAndScoreExtraction(rawData: any, sourceUrl: string) {
    let confidence = 1.0;
    const validatedFields: string[] = [];
    const missingFields: string[] = [];
    
    // Simple heuristic validation
    if (rawData.name) validatedFields.push('name');
    else { missingFields.push('name'); confidence -= 0.3; }
    
    if (rawData.skills && rawData.skills.length > 0) validatedFields.push('skills');
    else { missingFields.push('skills'); confidence -= 0.4; }

    // 2. Semantic Dedupe check
    const duplicates = await vectorStore.searchSimilarProfiles(rawData);
    if (duplicates.length > 0) {
       console.log(`[Dedupe] Extracted profile semantically matches existing profile ID ${duplicates[0].userId}`);
       confidence -= 0.1; // Or merge logic
    }

    return {
      confidence: Math.max(0, confidence),
      source: sourceUrl,
      method: "firecrawl",
      validatedFields,
      missingFields,
      malformed: confidence < 0.5
    };
  }
}
