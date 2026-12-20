import type { WorkerRequest, WorkerResponse } from '../types'

export async function analyzeLog(request: WorkerRequest): Promise<WorkerResponse> {
  const worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<WorkerResponse>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
        if (data.id === request.id) resolve(data)
        else reject(new Error('Unexpected worker response ID'))
      }
      worker.onerror = event => reject(new Error(event.message || 'Worker failed'))
      worker.onmessageerror = () => reject(new Error('Invalid worker response'))
      worker.postMessage(request)
    })
  } finally {
    worker.terminate()
  }
}
