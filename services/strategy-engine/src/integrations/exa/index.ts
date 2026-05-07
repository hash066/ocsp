// Starter integration code for Exa (Seed Discovery)
export class ExaDiscoveryIntegration {
  constructor(private apiKey: string) {}

  async searchFounders(domain: string, maxResults = 10) {
    // In production: const exa = new Exa(this.apiKey);
    // return exa.search(`Founders building in ${domain}`, { numResults: maxResults });
    return [
      { id: '1', url: 'https://linkedin.com/in/founder-example', title: 'AI Startup Founder' }
    ];
  }

  async searchOpportunities(keyword: string) {
    // In production: fetch hackathons or jobs via Exa semantic search
    return [
      { url: 'https://devpost.com/hackathon/example', title: 'AI Developer Hackathon' }
    ];
  }
}
