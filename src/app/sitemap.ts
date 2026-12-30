import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n/locales";
import { hrefFor, pageSlugs, postHref, suiteHref, type PageKey } from "@/lib/i18n/routes";
import { getSuiteSlugs } from "@/lib/content/rooms";
import { getPosts } from "@/lib/content/blog";

// New articles arrive through the blog API, so the list is rebuilt every hour rather than only at deploy time.
export const revalidate = 3600;

const BASE = "https://www.villaelk.com";
const LEGAL_PAGES: PageKey[] = ["legal", "privacy"];

/**
 * Every page in every language, each one declaring the other three, so search
 * engines serve the right language rather than picking one and translating it.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const alternates = (path: (locale: (typeof locales)[number]) => string) =>
    Object.fromEntries(locales.map((locale) => [locale, `${BASE}${path(locale)}`]));

  const home = locales.map((locale) => ({
    url: `${BASE}/${locale}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: locale === "fr" ? 1 : 0.8,
    alternates: { languages: alternates((l) => `/${l}`) },
  }));

  const pages = (Object.keys(pageSlugs) as PageKey[]).flatMap((page) =>
    locales.map((locale) => ({
      url: `${BASE}${hrefFor(page, locale)}`,
      lastModified: new Date(),
      changeFrequency: LEGAL_PAGES.includes(page) ? ("yearly" as const) : ("monthly" as const),
      priority: LEGAL_PAGES.includes(page) ? 0.2 : locale === "fr" ? 0.9 : 0.7,
      alternates: { languages: alternates((l) => hrefFor(page, l)) },
    })),
  );

  const suites = (await getSuiteSlugs()).flatMap((suite) =>
    locales.map((locale) => ({
      url: `${BASE}${suiteHref(suite, locale)}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: locale === "fr" ? 0.8 : 0.6,
      alternates: { languages: alternates((l) => suiteHref(suite, l)) },
    })),
  );

  const posts = (await getPosts()).flatMap((post) =>
    locales.map((locale) => ({
      url: `${BASE}${postHref(post.slug, locale)}`,
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: locale === "fr" ? 0.7 : 0.5,
      alternates: { languages: alternates((l) => postHref(post.slug, l)) },
    })),
  );

  return [...home, ...pages, ...suites, ...posts];
}
