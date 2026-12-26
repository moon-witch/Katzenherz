import { ChatStorage, Recorder, forget, ticket, type Ticket } from './chatStorage'
import type { Saved } from './chatRecord'

export class ConversationJobs {
  private active?: AbortController
  begin() {
    this.cancel()
    this.active = new AbortController()
    return this.active.signal
  }
  current(signal: AbortSignal) {
    return this.active?.signal === signal && !signal.aborted
  }
  cancel() {
    this.active?.abort()
    this.active = undefined
  }
}

export class ConversationJournal {
  writer?: Recorder
  starter?: Recorder
  constructor(
    private storage: ChatStorage,
    private status: (value: string) => void,
  ) {}
  begin(ref: Ticket = ticket()) {
    const journal = new Recorder(this.storage, ref, (status) => {
      if (journal === this.writer || journal === this.starter) this.status(status)
    })
    return journal
  }
  async flush() {
    const checks = await Promise.all([this.writer?.flush(), this.starter?.flush()])
    return !checks.includes(false)
  }
  list() {
    return this.storage.list()
  }
  async restore(id: string) {
    if (!(await this.flush())) return
    return this.storage.read(id)
  }
  activate(item?: Saved) {
    void this.writer?.flush()
    this.writer = item ? this.begin({ id: item.id, revision: item.revision }) : this.starter
    this.starter = undefined
  }
  async remove(chat: Ticket) {
    const latest = await this.storage.read(chat.id)
    if (latest.revision !== chat.revision) throw Error('Gespräch wurde geändert.')
    await this.storage.remove(chat)
    for (const file of Object.values(latest.state.files)) void forget(file).catch(() => {})
  }
  async abandon(work: boolean) {
    const key = work ? 'writer' : 'starter'
    const session = this[key]
    await session?.abandon()
    if (this[key] === session) this[key] = undefined
  }
  leave(mode: string, shown: boolean) {
    void this.flush()
    const active =
      mode === 'work'
        ? this.writer
        : mode === 'history' || mode === 'queue'
          ? undefined
          : this.starter
    try {
      if (shown && active) sessionStorage.setItem(hint, active.ref.id)
      else sessionStorage.removeItem(hint)
    } catch {
      /* Browser storage is optional. */
    }
  }
  reload() {
    try {
      const latest = sessionStorage.getItem(hint)
      sessionStorage.removeItem(hint)
      if (
        (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type ===
        'reload'
      )
        return latest
    } catch {
      /* Browser storage is optional. */
    }
  }
}
const hint = 'kh-chat-resume'
