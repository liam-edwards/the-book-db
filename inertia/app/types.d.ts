export type Author = {
  id: number
  name: string
  imageUrl?: string
  books: Book[]
  links: Link[]
  series: Series[]
  aliases: AuthorAlias[]
}

export type Book = {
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
  id: number
  name: string
  status: 'Ongoing' | 'Finished' | 'Abandoned'
  books: Book[]
  authors: Author[]
  meta: BookSeriesPivot
}

export type Tag = {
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
