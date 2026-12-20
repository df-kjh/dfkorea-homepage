import { defineNitroPlugin } from 'nitropack/runtime'
import { applyVideoRange } from '../utils/video-range'

export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('beforeResponse', applyVideoRange)
})
