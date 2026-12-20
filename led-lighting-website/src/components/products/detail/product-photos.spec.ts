import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Product } from '@/types'
import catalog from './__fixtures__/catalog.json'
import { resolveProductDetail } from './content'
import { productPhotos } from './product-photos'

const products = catalog.map(({ product }) => product as Product)
const moldbar = products.find((p) => p.modelName === 'DF-MOL-40')!

describe('company archive photos', () => {
  it('keeps only reviewed records and makes their original photos zoomable', () => {
    const reviewed = products.filter((p) => productPhotos(p).length)
    expect(reviewed).toHaveLength(17)
    expect(reviewed.flatMap(productPhotos)).toHaveLength(20)
    for (const product of reviewed) {
      const detail = resolveProductDetail(product)
      const original = resolveProductDetail({
        ...product,
        detailContent: { version: 1, structureImages: [] },
      })
      expect(detail.gallery.slice(0, original.gallery.length)).toEqual(original.gallery)
      for (const photo of productPhotos(product)) {
        expect(existsSync('public' + photo.url)).toBe(true)
        expect(detail.structureImages).toContainEqual(photo)
        expect(detail.gallery.some(({ url }) => url === photo.url)).toBe(true)
      }
    }
  })
  it('honors explicit edits and skips reused IDs and duplicate model names', () => {
    expect(productPhotos({ ...moldbar, id: 'other' })).toEqual([])
    expect(productPhotos({ ...moldbar, modelName: 'other' })).toEqual([])
    const detail = resolveProductDetail({
      ...moldbar,
      detailContent: { version: 1, structureImages: [] },
    })
    expect(detail.structureImages).toEqual([])
    expect(detail.gallery.some(({ url }) => url.includes('/photos/'))).toBe(false)
  })
})
