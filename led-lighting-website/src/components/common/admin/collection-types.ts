export interface CollectionRow {
  id: string
  title: string
  subtitle: string
  image?: string
  category: string
  meta: string
  value: string
  flag?: string
}

export interface CollectionResult {
  rows: CollectionRow[]
  total: number
  totalPages: number
  categories?: string[]
}
