export type Author = {
  createdAt?: string | null
  id: number
  name: string
  imageUrl?: string
  books: Book[]
  links: Link[]
  series: Series[]
  aliases: AuthorAlias[]
}

export type Book = {
  createdAt?: string | null
  effectiveTags: Tag[]
  remind: boolean
  refreshMetadata: boolean
  id: number
  title: string
  blurb?: string
  releaseDate?: string
  pageCount?: number
  imageUrl?: string
  series: Series[]
  tags: Tag[]
  authors: Author[]
  links: Link[]
  readLogs: ReadLog[]
  ownedStatuses: OwnedStatus[]
  meta: BookSeriesPivot
}

export type Link = {
  id: number
  name: string
  url: string
}

export type Series = {
  tags: Tag[]
  watchFrom?: string
  amazonAsin?: string
  autoAdd: boolean
  id: number
  name: string
  status: 'Ongoing' | 'Finished' | 'Abandoned'
  books: Book[]
  authors: Author[]
  meta: BookSeriesPivot
}

export type Tag = {
  createdAt?: string | null
  id: number
  name: string
  books: Book[]
  parentTags: Tag[]
  childTags: Tag[]
}

export type ReadLog = {
  id: number
  bookId: number
  startDate?: string
  finishDate?: string
}

export type OwnedStatus = {
  id: number
  bookId: number
  method: 'Paperback' | 'Hardcover' | 'Audible' | 'Kindle' | 'Kindle Unlimited'
}

type AuthorAlias = {
  id: number
  name: string
}

type BookSeriesPivot = {
  pivot_order?: number
}

export interface SeriesSummary {
  createdAt?: string | null
  id: number
  name: string
  status: string
  readStatus: 'Unread' | 'Started' | 'Read'
  pendingCount: number
  watched: boolean
  count: number
  pages: number
  cover?: string
  first?: string
  last?: string
}
