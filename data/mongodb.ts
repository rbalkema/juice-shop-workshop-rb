/*
 * Lightweight in-repo replacement for MarsDB to avoid unpatched security issues.
 * This provides simple in-memory collections used by the app for testing/demo purposes.
 * For production, replace with a hardened datastore.
 */

type RecordType = { id: number, [key: string]: any }

class InMemoryCollection {
  private items: RecordType[] = []
  private readonly name: string
  constructor (name: string) {
    this.name = name
  }

  insert (doc: any) {
    const id = this.items.length + 1
    const record = Object.assign({ id }, doc)
    this.items.push(record)
    return Promise.resolve(record)
  }

  find (query?: any) {
    if (!query) return Promise.resolve(this.items.slice())
    // naive filter: support { field: value } equality matches
    const results = this.items.filter(item => Object.keys(query).every(k => item[k] === query[k]))
    return Promise.resolve(results)
  }

  remove (query: any) {
    const before = this.items.length
    this.items = this.items.filter(item => !Object.keys(query).every(k => item[k] === query[k]))
    return Promise.resolve(before - this.items.length)
  }
}

const reviews = new InMemoryCollection('posts')
const orders = new InMemoryCollection('orders')

const db = { reviews, orders }

module.exports = db
