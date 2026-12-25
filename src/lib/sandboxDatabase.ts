import SandboxWorker from '@/workers/sandbox.worker?worker';
import type { SandboxReply, SandboxRequest } from '@/workers/sandbox.worker';
import type { SandboxRun, SandboxTable } from './sandboxRunner';

/** 利用者が止めた、または作り直したために、待っていた処理が終わったことを表す。 */
export class SandboxStopped extends Error {}

/** SQL実行環境のデータベース。同時に頼める処理は1つ。止める手段はWorkerごと捨てることなので、止めた後は start で作り直す。 */
export class SandboxDatabase {
  private worker: Worker | null = null;
  private rejectPending: ((reason: Error) => void) | null = null;

  /** 前のデータベースを捨て、表を最初の状態にした新しいデータベースを作る。 */
  start(setupSql: string): Promise<SandboxTable[]> {
    this.stop();
    this.worker = new SandboxWorker();
    return this.request<SandboxTable[]>({ type: 'start', setupSql });
  }

  run(sql: string): Promise<SandboxRun> {
    return this.request<SandboxRun>({ type: 'run', sql });
  }

  stop(): void {
    this.worker?.terminate();
    this.worker = null;
    this.rejectPending?.(new SandboxStopped());
    this.rejectPending = null;
  }

  private request<T extends SandboxRun | SandboxTable[]>(message: SandboxRequest): Promise<T> {
    const { worker } = this;
    if (!worker) return Promise.reject(new SandboxStopped());
    return new Promise<T>((resolve, reject) => {
      this.rejectPending = reject;
      worker.onmessage = ({ data }: MessageEvent<SandboxReply>) => {
        this.rejectPending = null;
        if (data.ok) resolve(data.value as T);
        else reject(new Error(data.message));
      };
      worker.onerror = (event) => {
        this.rejectPending = null;
        reject(new Error(event.message || 'データベースを読み込めませんでした。'));
      };
      worker.postMessage(message);
    });
  }
}
