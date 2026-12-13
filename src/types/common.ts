export interface ILinks {
  first: string
  last: string
  prev?: string
  next?: string
}

export type PaginationPage = number | "gap";