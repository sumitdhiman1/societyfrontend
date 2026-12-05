import HttpClient from './HttpClient';

const httpClient = new HttpClient();

export interface PortfolioItem {
  _id: string;
  title: string;
  slug: string;
  description: string;
  location?: string;
  image?: string;
  website?: string;
  websiteServices?: string;
  relatedImages?: string[];
  isPublished?: boolean;
  createdAt?: string;
}

export const portfolioService = {
  async getPortfolios(page = 1, limit = 12, search?: string) {
    return httpClient.get('/portfolios', {
      page,
      limit,
      ...(search ? { search } : {}),
    });
  },

  async getPortfolioBySlug(idOrSlug: string) {
    return httpClient.get(`/portfolios/${encodeURIComponent(idOrSlug)}`);
  },
};
