import { categoryRecords, popCultureContent } from '../data/encyclopedia';
import { quoteTable } from '../scripts/quote-replies.mjs';

export const GET = () => Response.json(quoteTable(categoryRecords('pop-culture').flatMap((r) => popCultureContent(r).frontmatter.quotes)));
