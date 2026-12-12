import HttpClient from "./HttpClient";

class BlogService {
  private client: HttpClient;

  constructor() {
    this.client = new HttpClient();
  }

  async getBlogs(page: number = 1, limit: number = 10, category?: string, type?: string) {
    const params: any = { page, limit };
    if (category) params.category = category;
    if (type) params.type = type;
    return this.client.get("/blogs", params);
  }

  async getBlogBySlug(slug: string) {
    return this.client.get(`/blogs/${slug}`);
  }

  async listTitles(page: number = 1, limit: number = 10) {
    return this.client.get("/blogs/list-titles", { page, limit });
  }

  async getCategories(type: string = "blog") {
    return this.client.get("/blog-categories/active", { type });
  }

  async getAllCategories(type: string = "blog") {
    return this.client.get("/blog-categories", { type, limit: 100 });
  }
}

export const blogService = new BlogService();
