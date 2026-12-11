import { PAPER_SECTIONS, SITE } from "@/consts"
import { getCollection, type CollectionEntry } from "astro:content"
import { formatAuthors, isSubpost } from "@/lib/utils"

export const pageTitle = (title: string) => `${title} | ${SITE.title}`

type ThoughtSection = CollectionEntry<"thoughts">["data"]["section"]

/**
 * Non-draft top-level thoughts (no subposts), newest first. Pass a section to
 * get only that list.
 */
export async function getPosts(
  section?: ThoughtSection,
): Promise<CollectionEntry<"thoughts">[]> {
  const posts = await getCollection(
    "thoughts",
    ({ data }) => !data.draft && (!section || data.section === section),
  )
  return posts
    .filter((post) => !isSubpost(post.id))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export async function getSubposts(): Promise<
  Map<string, CollectionEntry<"thoughts">[]>
> {
  const posts = await getCollection(
    "thoughts",
    ({ id, data }) => !data.draft && id.split("/").length === 2,
  )
  posts.sort(
    (a, b) =>
      (a.data.order ?? Infinity) - (b.data.order ?? Infinity) ||
      a.data.date.getTime() - b.data.date.getTime(),
  )
  return Map.groupBy(posts, (post) => post.id.split("/")[0])
}

type PaperSection = CollectionEntry<"papers">["data"]["section"]

/**
 * Non-draft papers, most recently added first. Pass a section to get only
 * that list; the matchmaking list instead puts read papers before ones still
 * to be read, and within each group orders by publication year, newest first,
 * then most recently added first.
 */
export async function getPapers(
  section?: PaperSection,
): Promise<CollectionEntry<"papers">[]> {
  const papers = await getCollection(
    "papers",
    ({ data }) => !data.draft && (!section || data.section === section),
  )
  const byAdded = (
    a: CollectionEntry<"papers">,
    b: CollectionEntry<"papers">,
  ) => b.data.date.getTime() - a.data.date.getTime()
  if (section === "matchmaking") {
    return papers.sort(
      (a, b) =>
        Number(a.data.tbr ?? false) - Number(b.data.tbr ?? false) ||
        b.data.year - a.data.year ||
        byAdded(a, b),
    )
  }
  return papers.sort(byAdded)
}

/**
 * Search-result description for a paper. Papers still to be read have no real
 * summary yet ("Read Later"), so their description is built from the citation.
 */
export function paperDescription(paper: CollectionEntry<"papers">): string {
  const { title, authors, year, venue, section, summary, tbr } = paper.data
  if (!tbr) return summary
  const published =
    venue && !venue.includes(String(year))
      ? `${venue}, ${year}`
      : (venue ?? year)
  return `${title}, by ${formatAuthors(authors)} (${published}). Listed in ${PAPER_SECTIONS[section].label} on ${SITE.title}.`
}

/** Tag → number of papers carrying it, sorted by count then name. */
export async function getPaperTags(
  section?: PaperSection,
): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  for (const paper of await getPapers(section)) {
    for (const tag of new Set(paper.data.tags ?? [])) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  return new Map(
    [...counts].sort(([a, na], [b, nb]) => nb - na || a.localeCompare(b)),
  )
}

export type Tagged = {
  posts: CollectionEntry<"thoughts">[]
  papers: CollectionEntry<"papers">[]
}

/**
 * Every tag used by a post (including its subposts) or a paper, mapped to the
 * entries that carry it. Sorted by total count, then alphabetically.
 */
export async function getTags(): Promise<Map<string, Tagged>> {
  const posts = await getPosts()
  const series = await getSubposts()
  const papers = await getPapers()
  const tags = new Map<string, Tagged>()
  const bucket = (tag: string) => {
    let entry = tags.get(tag)
    if (!entry) {
      entry = { posts: [], papers: [] }
      tags.set(tag, entry)
    }
    return entry
  }
  for (const post of posts) {
    const chain = [post, ...(series.get(post.id) ?? [])]
    for (const tag of new Set(
      chain.flatMap((entry) => entry.data.tags ?? []),
    )) {
      bucket(tag).posts.push(post)
    }
  }
  for (const paper of papers) {
    for (const tag of new Set(paper.data.tags ?? [])) {
      bucket(tag).papers.push(paper)
    }
  }
  const size = ({ posts, papers }: Tagged) => posts.length + papers.length
  return new Map(
    [...tags].sort(
      ([a, ta], [b, tb]) => size(tb) - size(ta) || a.localeCompare(b),
    ),
  )
}
