import { analyze } from '../analyzer'
import type { WorkerRequest } from '../types'
import { handleRequest } from './index'

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  self.postMessage(await handleRequest(data, analyze))
}
